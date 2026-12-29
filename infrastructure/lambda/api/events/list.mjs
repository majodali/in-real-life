// Route handler for GET /events.
//
// Returns every event state row, sorted by startTime ascending. No locality
// filter yet — locality-aware visibility lands in a follow-up slice along
// with a proper GSI. Paginated Scan is acceptable at the current scale
// (sub-thousand events per locality).

import { ScanCommand, QueryCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { computeEffectiveState } from '../lib/lifecycle-state.mjs';
import { eventsOverlap } from './overlap.mjs';
import { isFull } from './event-fields.mjs';
import { COMMUNITY, localityForPostalCode } from '../lib/localities.mjs';
import { NO_BLOCKS } from '../safety/rendered-world.mjs';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

function reply(statusCode, body) {
  return {
    statusCode,
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  };
}

export function createListEventsHandler({
  client, eventsTable, interactionsTable, usersTable, getOffset, recommender,
  blocks = NO_BLOCKS,
}) {
  return async function handler(event) {
    const claims = event?.requestContext?.authorizer?.jwt?.claims;
    if (!claims || !claims.sub) return reply(401, { error: 'unauthorized' });

    let items = [];
    let ExclusiveStartKey;
    do {
      const out = await client.send(new ScanCommand({
        TableName: eventsTable,
        ...(ExclusiveStartKey ? { ExclusiveStartKey } : {}),
      }));
      items.push(...(out.Items ?? []));
      ExclusiveStartKey = out.LastEvaluatedKey;
    } while (ExclusiveStartKey);

    // The rendered-world rule (D52): counts, the full flag, conflicts and
    // ranking below all work from the rows this member may see.
    const world = await blocks.worldFor(claims.sub);
    const presence = await blocks.presenceOf(world);
    items = await blocks.adjustEvents(world, items.filter((e) => !world.hidesEvent(e)), presence);

    // Pull the caller's interactions in one query (partitioned by userId).
    // Lets us merge per-event myLevel + myDebrief without an N+1 lookup.
    const levelByEvent = new Map();
    const debriefByEvent = new Map();
    if (interactionsTable) {
      let lastKey;
      do {
        const out = await client.send(new QueryCommand({
          TableName: interactionsTable,
          KeyConditionExpression: 'userId = :u',
          ExpressionAttributeValues: { ':u': claims.sub },
          ...(lastKey ? { ExclusiveStartKey: lastKey } : {}),
        }));
        for (const row of out.Items ?? []) {
          levelByEvent.set(row.eventId, row.level);
          if (row.debrief) debriefByEvent.set(row.eventId, row.debrief);
        }
        lastKey = out.LastEvaluatedKey;
      } while (lastKey);
    }

    items.sort((a, b) => {
      const av = a.startTime ?? '';
      const bv = b.startTime ?? '';
      return av < bv ? -1 : av > bv ? 1 : 0;
    });

    // Compute the effective lifecycle state using the simulated clock.
    // Stored states are the human-controlled ones; "in-progress" and "over"
    // are time-derived so we don't need a scheduled job to flip them.
    const offset = getOffset ? (await getOffset()).offsetMs : 0;
    const nowIso = new Date(Date.now() + offset).toISOString();

    const events = items.map((e) => {
      const effectiveState = computeEffectiveState(e, nowIso);
      return {
        ...e,
        myLevel: levelByEvent.get(e.eventId) ?? null,
        myDebrief: debriefByEvent.get(e.eventId) ?? null,
        effectiveState,
        // Capacity read: only meaningful while joining is possible, and
        // informational-only for external events (D53) — never flagged.
        ...(isFull(e) && e.source !== 'external'
          && (effectiveState === 'proposed' || effectiveState === 'planned')
          ? { full: true } : {}),
      };
    });

    for (const e of events) annotateForBlocker(e, world, presence);

    // Double-confirmation conflicts, computed at read time so edits that
    // create (or dissolve) an overlap after the fact are always caught.
    // Interest overlaps are deliberately not flagged — browsing options is
    // fine — and nothing is ever auto-cancelled; the member decides.
    const myLive = events.filter((e) => e.myLevel === 'confirmed'
      && e.effectiveState !== 'cancelled' && e.effectiveState !== 'over');
    for (const e of myLive) {
      const overlapping = myLive
        .filter((other) => other.eventId !== e.eventId && eventsOverlap(e, other))
        .map((other) => other.eventId);
      if (overlapping.length) e.conflictsWith = overlapping;
    }

    // The caller's home locality (D62): verified postal → register id;
    // absent or unresolvable → the community home. Feeds the travel
    // de-weight and lets the client label bands without guessing.
    let homeLocalityId = COMMUNITY.homeLocalityId;
    if (usersTable) {
      try {
        const me = await client.send(new GetCommand({
          TableName: usersTable, Key: { userId: claims.sub },
        }));
        homeLocalityId = localityForPostalCode(me.Item?.postalCode)
          ?? COMMUNITY.homeLocalityId;
      } catch { /* home default stands — the feed never dies for this */ }
    }

    // Feed ranking v1 (docs/matching-spec.md): an ordered eventId list —
    // never scores; ordering is the only thing that leaves the server.
    // The feed must not die because ranking did: degrade to empty.
    let recommendations = [];
    if (recommender) {
      try {
        recommendations = await recommender.recommend({
          userId: claims.sub, events, nowIso, homeLocalityId, world, presence,
        });
      } catch (err) {
        console.log(JSON.stringify({
          level: 'error', msg: 'recommender failed', error: err?.message,
        }));
      }
    }

    return reply(200, {
      events, count: events.length, simulatedTime: nowIso, recommendations,
      homeLocalityId,
    });
  };
}

// What a member who blocked someone sees on their own feed (D52), and
// nobody else ever does:
//   organizedByBlocked — before they commit to that person's event
//   seenByOrganizer    — they chose to be visible to that organizer here
//   blockedGoing       — the itinerary alert: names of people they
//                        blocked who are confirmed on an event they are
//                        ALREADY confirmed to. Never in peace mode, and
//                        never on any other event.
function annotateForBlocker(e, world, presence) {
  if (world.blocked.size === 0) return;
  const organizer = world.blocked.get(e.organizerId);
  if (organizer) {
    e.organizedByBlocked = true;
    if (organizer.seenAt.has(e.eventId)) e.seenByOrganizer = true;
    if (organizer.mode === 'peace') e.organizerName = null;
  }
  if (e.myLevel !== 'confirmed' || e.effectiveState === 'cancelled' || e.effectiveState === 'over') return;
  const going = [...world.blocked]
    .filter(([id, block]) => block.mode === 'awareness'
      && !world.hides(id, e.eventId)
      && presence.get(id)?.some((r) => r.eventId === e.eventId && r.level === 'confirmed'))
    .map(([, block]) => block.name);
  if (going.length) e.blockedGoing = going;
}

// Re-exported for backward compatibility; the canonical definition now lives
// in lib/lifecycle-state.mjs so every reader shares one rule.
export { computeEffectiveState } from '../lib/lifecycle-state.mjs';
