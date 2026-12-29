// The rendered-world rule (D50, D52; docs/protective-blocks.md).
//
// For a blocked person, IRL renders a world in which the member who
// blocked them does not exist. This module is the one place that rule is
// decided. Handlers ask it three things and never read the blocks table:
//
//   blocks.worldFor(viewerId)   → what this viewer must not be shown
//   blocks.adjustEvents(...)    → event rows with counts to match
//   blocks.visibleRows(...)     → rows with the hidden members removed
//
// Two kinds of absence, one filter:
//   - members who blocked the viewer (always), except on an event the
//     viewer organizes where the member chose to be seen (the
//     blocked-organizer case);
//   - members the viewer blocked in PEACE mode (the viewer's own choice).
//
// Reads are strongly consistent, so a block holds from the next request.
// Nothing here catches errors: a failed read fails the request rather
// than showing someone who should be hidden.
//
// Storage: one table, two mirrored rows per block, written together:
//   { userId: blocker, sk: 'blocks#<blocked>',    blockId, name, mode }
//   { userId: blocked, sk: 'blockedBy#<blocker>' }
// The second row carries ids only.

import { QueryCommand, DeleteCommand, GetCommand } from '@aws-sdk/lib-dynamodb';

export const BLOCKS_PREFIX = 'blocks#';
export const BLOCKED_BY_PREFIX = 'blockedBy#';
export const BLOCK_MODES = new Set(['awareness', 'peace']);

const EMPTY_WORLD = Object.freeze({
  active: false,
  blocked: new Map(),
  blockedBy: new Map(),
  pair: new Set(),
  hides: () => false,
  hidesEvent: () => false,
});

function buildWorld(rows) {
  const blocked = new Map(); // userId → { blockId, name, mode, seenAt }
  const blockedBy = new Map(); // userId → { seenAt }
  for (const row of rows) {
    const seenAt = new Set(row.seenAt ?? []);
    if (row.sk.startsWith(BLOCKS_PREFIX)) {
      blocked.set(row.sk.slice(BLOCKS_PREFIX.length), {
        blockId: row.blockId, name: row.name, mode: row.mode, createdAt: row.createdAt, seenAt,
      });
    } else if (row.sk.startsWith(BLOCKED_BY_PREFIX)) {
      blockedBy.set(row.sk.slice(BLOCKED_BY_PREFIX.length), { seenAt });
    }
  }
  if (blocked.size === 0 && blockedBy.size === 0) return EMPTY_WORLD;
  return {
    active: true,
    blocked,
    blockedBy,
    pair: new Set([...blocked.keys(), ...blockedBy.keys()]),
    // Is this member absent from the viewer's world, on this event?
    hides(otherUserId, eventId) {
      const by = blockedBy.get(otherUserId);
      if (by && !by.seenAt.has(eventId)) return true;
      return blocked.get(otherUserId)?.mode === 'peace';
    },
    // An event organized by someone who blocked the viewer would give
    // away exactly where and when to find them, so it is absent too.
    hidesEvent(eventRow) {
      return blockedBy.has(eventRow?.organizerId);
    },
  };
}

export function createBlocks({
  client, blocksTable, interactionsTable, suggestionVotesTable, pollVotesTable,
}) {
  async function partition(TableName, userId, extra = {}) {
    const items = [];
    let lastKey;
    do {
      const out = await client.send(new QueryCommand({
        TableName,
        KeyConditionExpression: 'userId = :u',
        ExpressionAttributeValues: { ':u': userId },
        ...extra,
        ...(lastKey ? { ExclusiveStartKey: lastKey } : {}),
      }));
      items.push(...(out.Items ?? []));
      lastKey = out.LastEvaluatedKey;
    } while (lastKey);
    return items;
  }

  // rows of `table` for each member, as [[userId, rows], …]
  function partitionsOf(table, userIds) {
    return Promise.all([...userIds].map(async (id) => [id, await partition(table, id)]));
  }

  async function worldFor(viewerId) {
    return buildWorld(await partition(blocksTable, viewerId, { ConsistentRead: true }));
  }

  // Where each person on the other side of a block is going.
  async function presenceOf(world) {
    if (!world.active) return new Map();
    return new Map(await partitionsOf(interactionsTable, world.pair));
  }

  // Event rows with hidden members taken out of the counts. `presence`
  // may be passed in when the caller already loaded it.
  async function adjustEvents(world, eventRows, presence) {
    if (!world.active) return eventRows;
    const minus = new Map(); // eventId → { interested, confirmed }
    for (const [userId, rows] of presence ?? await presenceOf(world)) {
      for (const { eventId, level } of rows) {
        if (!world.hides(userId, eventId)) continue;
        const m = minus.get(eventId) ?? { interested: 0, confirmed: 0 };
        if (level in m) m[level] += 1;
        minus.set(eventId, m);
      }
    }
    return eventRows.map((row) => {
      const m = minus.get(row.eventId);
      if (!m) return row;
      return {
        ...row,
        interestCount: Math.max(0, (row.interestCount ?? 0) - m.interested),
        confirmedCount: Math.max(0, (row.confirmedCount ?? 0) - m.confirmed),
      };
    });
  }

  async function adjustEvent(world, eventRow) {
    return (await adjustEvents(world, [eventRow]))[0];
  }

  // Rows that name a member (interactions, suggestions), hidden ones gone.
  function visibleRows(world, rows, eventId, userIdOf = (r) => r.userId) {
    if (!world.active) return rows;
    return rows.filter((r) => !world.hides(userIdOf(r), eventId));
  }

  async function hiddenVotes(world, table, eventId) {
    const hidden = [...world.pair].filter((id) => world.hides(id, eventId));
    return (await partitionsOf(table, hidden)).flatMap(([, rows]) => rows);
  }

  async function adjustSuggestions(world, suggestions, eventId) {
    if (!world.active) return suggestions;
    const votes = await hiddenVotes(world, suggestionVotesTable, eventId);
    return visibleRows(world, suggestions, eventId, (s) => s.byUserId).map((s) => {
      const mine = votes.filter((v) => v.suggestionId === s.suggestionId);
      if (mine.length === 0) return s;
      const count = (vote) => mine.filter((v) => v.vote === vote).length;
      return {
        ...s,
        supportCount: Math.max(0, (s.supportCount ?? 0) - count('support')),
        objectCount: Math.max(0, (s.objectCount ?? 0) - count('object')),
      };
    });
  }

  async function adjustPolls(world, polls, eventId) {
    if (!world.active) return polls;
    const votes = await hiddenVotes(world, pollVotesTable, eventId);
    return polls.map((p) => {
      const mine = votes.filter((v) => v.pollId === p.pollId);
      if (mine.length === 0) return p;
      const tallies = { ...p.tallies };
      for (const { optionId } of mine) {
        tallies[optionId] = Math.max(0, (tallies[optionId] ?? 0) - 1);
      }
      return { ...p, tallies, totalVotes: Math.max(0, (p.totalVotes ?? 0) - mine.length) };
    });
  }

  // Account deletion: remove the member's own partition (their list, and
  // the rows saying who blocked them). The id-only mirror rows they
  // created under other people STAY, because their first name can still
  // stand on past rosters and must not reappear to someone they blocked.
  async function purgeMember(userId) {
    for (const row of await partition(blocksTable, userId, { ConsistentRead: true })) {
      await client.send(new DeleteCommand({
        TableName: blocksTable, Key: { userId, sk: row.sk },
      }));
    }
  }

  return {
    enabled: true,
    worldFor,
    presenceOf,
    adjustEvents,
    adjustEvent,
    visibleRows,
    adjustSuggestions,
    adjustPolls,
    purgeMember,
  };
}

// Where blocking is not switched on (production, until advocate review):
// nobody is hidden and nothing is read.
export const NO_BLOCKS = Object.freeze({
  enabled: false,
  worldFor: async () => EMPTY_WORLD,
  presenceOf: async () => new Map(),
  adjustEvents: async (_world, rows) => rows,
  adjustEvent: async (_world, row) => row,
  visibleRows: (_world, rows) => rows,
  adjustSuggestions: async (_world, rows) => rows,
  adjustPolls: async (_world, rows) => rows,
  purgeMember: async () => {},
});

// Wraps every /events/:eventId route: an event that does not exist in
// the caller's world answers exactly as an event that does not exist.
export function createEventGuard({ client, blocks, eventsTable }) {
  return (handler) => async (httpEvent) => {
    const viewerId = httpEvent?.requestContext?.authorizer?.jwt?.claims?.sub;
    const eventId = httpEvent?.pathParams?.eventId;
    if (blocks.enabled && viewerId && eventId) {
      const world = await blocks.worldFor(viewerId);
      if (world.blockedBy.size > 0) {
        const out = await client.send(new GetCommand({
          TableName: eventsTable, Key: { eventId },
        }));
        if (world.hidesEvent(out.Item)) {
          return {
            statusCode: 404,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'event not found' }),
          };
        }
      }
    }
    return handler(httpEvent);
  };
}
