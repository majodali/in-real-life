// Route handlers for a member's own blocks (docs/protective-blocks.md):
//   GET    /me/blocks            — the member's list
//   POST   /me/blocks            — block a person met on an event
//   PUT    /me/blocks/:blockId   — switch awareness / peace
//   DELETE /me/blocks/:blockId   — lift it
//
// The person is named by an event and their opaque roster ref, or as the
// event's organizer; a user id never crosses the API. No reason is asked
// for. None of these routes sits behind the agreement gate: a pending
// terms change must never stand between a member and a block (D50: the
// protective effect is never gated).

import { GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { attendeeRef, rosterKeyFor } from '../events/attendees.mjs';
import { BLOCK_MODES } from './rendered-world.mjs';

const ATTEMPTS = 4;

function reply(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

// Append one block event to the member's aggregate. The aggregate's seq
// moves with any profile change, so a lost race is retried here rather
// than handed to someone who is trying to protect themselves.
export function createBlockWriter({ runner, client, usersTable }) {
  return async function write({ userId, commandId, eventType, data, result }) {
    const aggregateId = `user#${userId}`;
    for (let attempt = 1; ; attempt++) {
      const { Item: user } = await client.send(new GetCommand({
        TableName: usersTable, Key: { userId }, ConsistentRead: true,
      }));
      if (!user) return null;
      try {
        return await runner.runCommand({
          commandId,
          aggregateId,
          actorId: aggregateId,
          events: [{
            eventType, version: 1, seq: user.seq + 1, data: { userId, ...data },
          }],
          result,
        });
      } catch (err) {
        if (err?.name !== 'TransactionCanceledException' || attempt === ATTEMPTS) throw err;
      }
    }
  };
}

const blockView = ({ blockId, name, mode, createdAt }) => ({ blockId, name, mode, createdAt });

export function createBlockHandlers({
  client, blocks, write, makeId, keyStore, eventsTable, interactionsTable,
}) {
  function open(handler) {
    return async (httpEvent) => {
      const userId = httpEvent?.requestContext?.authorizer?.jwt?.claims?.sub;
      if (!userId) return reply(401, { error: 'unauthorized' });
      let body;
      try {
        body = JSON.parse(httpEvent.body || '{}');
      } catch {
        return reply(400, { error: 'invalid json body' });
      }
      if (httpEvent.requestContext.http?.method !== 'GET' && !body.commandId) {
        return reply(400, { error: 'commandId required' });
      }
      const world = await blocks.worldFor(userId);
      try {
        return await handler({ userId, body, world, blockId: httpEvent.pathParams?.blockId });
      } catch (err) {
        if (err?.name === 'TransactionCanceledException') {
          return reply(409, { error: 'concurrent update, retry' });
        }
        throw err;
      }
    };
  }

  // { userId, name } of the person meant, or null.
  async function resolvePerson(world, { eventId, ref, organizer }) {
    const { Item: eventRow } = await client.send(new GetCommand({
      TableName: eventsTable, Key: { eventId },
    }));
    if (!eventRow || world.hidesEvent(eventRow)) return null;
    if (organizer === true) {
      return { userId: eventRow.organizerId, name: eventRow.organizerName };
    }
    const rows = [];
    let lastKey;
    do {
      const out = await client.send(new QueryCommand({
        TableName: interactionsTable,
        IndexName: 'event-user-index',
        KeyConditionExpression: 'eventId = :e',
        ExpressionAttributeValues: { ':e': eventId },
        ...(lastKey ? { ExclusiveStartKey: lastKey } : {}),
      }));
      rows.push(...(out.Items ?? []));
      lastKey = out.LastEvaluatedKey;
    } while (lastKey);
    const rosterKey = await rosterKeyFor(keyStore, eventId);
    const row = blocks.visibleRows(world, rows, eventId)
      .find((r) => attendeeRef(r.userId, rosterKey) === ref);
    return row ? { userId: row.userId, name: row.userName } : null;
  }

  const byId = (world, blockId) => [...world.blocked]
    .find(([, b]) => b.blockId === blockId);

  const list = open(async ({ world }) => reply(200, {
    blocks: [...world.blocked.values()].map(blockView)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
  }));

  const record = open(async ({ userId, body, world }) => {
    const { eventId, ref, organizer, mode = 'awareness', commandId } = body;
    if (typeof eventId !== 'string' || !eventId
      || (organizer !== true && typeof ref !== 'string')) {
      return reply(400, { error: 'eventId and a person (ref, or organizer) required' });
    }
    if (!BLOCK_MODES.has(mode)) return reply(400, { error: 'mode must be awareness or peace' });

    const person = await resolvePerson(world, { eventId, ref, organizer });
    if (!person?.userId) return reply(404, { error: 'person not found' });
    if (person.userId === userId) return reply(400, { error: 'you cannot block yourself' });

    const existing = world.blocked.get(person.userId);
    if (existing) return reply(200, blockView(existing));

    const blockId = makeId();
    const out = await write({
      userId,
      commandId,
      eventType: 'UserBlockRecorded',
      data: {
        blockId, blockedUserId: person.userId, blockedName: person.name || 'someone', mode,
      },
      // The commands table is cleartext: the cached result names nobody.
      result: { blockId, mode },
    });
    if (!out) return reply(404, { error: 'user not registered' });
    return reply(out.cached ? 200 : 201, { ...out.result, name: person.name || 'someone' });
  });

  const setMode = open(async ({ userId, body, world, blockId }) => {
    if (!BLOCK_MODES.has(body.mode)) return reply(400, { error: 'mode must be awareness or peace' });
    const found = byId(world, blockId);
    if (!found) return reply(404, { error: 'block not found' });
    const [blockedUserId, block] = found;
    if (block.mode === body.mode) return reply(200, blockView(block));
    await write({
      userId,
      commandId: body.commandId,
      eventType: 'UserBlockModeChanged',
      data: { blockId, blockedUserId, mode: body.mode },
      result: { blockId, mode: body.mode },
    });
    return reply(200, blockView({ ...block, mode: body.mode }));
  });

  // Lifting one that is already gone succeeds: a retry must converge.
  const lift = open(async ({ userId, body, world, blockId }) => {
    const found = byId(world, blockId);
    if (found) {
      await write({
        userId,
        commandId: body.commandId,
        eventType: 'UserBlockLifted',
        data: { blockId, blockedUserId: found[0] },
        result: { blockId, lifted: true },
      });
    }
    return reply(200, { blockId, lifted: true });
  });

  return { list, record, setMode, lift };
}
