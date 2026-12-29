// Specifications for the rendered-world rule (D50, D52).
//
// The cast: Bea blocked Max. Max is the person who must not see Bea.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBlocks, createEventGuard, NO_BLOCKS } from './rendered-world.mjs';

// A client that serves partitions from { table: { userId: rows } }.
function fakeClient(tables, eventRow) {
  return {
    sent: [],
    async send(cmd) {
      this.sent.push(cmd.input);
      if (cmd.constructor.name === 'GetCommand') return { Item: eventRow };
      if (cmd.constructor.name === 'DeleteCommand') return {};
      const { TableName, ExpressionAttributeValues } = cmd.input;
      return { Items: tables[TableName]?.[ExpressionAttributeValues[':u']] ?? [] };
    },
  };
}

function setup({ mode = 'awareness', seenAt, ...rest } = {}) {
  const client = fakeClient({
    blocks: {
      bea: [{ userId: 'bea', sk: 'blocks#max', blockId: 'b1', name: 'Max', mode, seenAt }],
      max: [{ userId: 'max', sk: 'blockedBy#bea', seenAt }],
    },
    ...rest,
  });
  const blocks = createBlocks({
    client,
    blocksTable: 'blocks',
    interactionsTable: 'interactions',
    suggestionVotesTable: 'sugVotes',
    pollVotesTable: 'pollVotes',
  });
  return { client, blocks };
}

const rows = [{ userId: 'bea' }, { userId: 'max' }, { userId: 'zoe' }];
const ids = (list) => list.map((r) => r.userId);

test('the blocked person never sees the blocker; everyone else is unaffected', async () => {
  const { blocks } = setup();
  assert.deepEqual(ids(blocks.visibleRows(await blocks.worldFor('max'), rows, 'e1')), ['max', 'zoe']);
  assert.deepEqual(ids(blocks.visibleRows(await blocks.worldFor('zoe'), rows, 'e1')), ['bea', 'max', 'zoe']);
});

test('awareness mode keeps the blocked person in the blocker\'s view; peace mode removes them', async () => {
  const aware = setup().blocks;
  assert.deepEqual(ids(aware.visibleRows(await aware.worldFor('bea'), rows, 'e1')), ['bea', 'max', 'zoe']);
  const peace = setup({ mode: 'peace' }).blocks;
  assert.deepEqual(ids(peace.visibleRows(await peace.worldFor('bea'), rows, 'e1')), ['bea', 'zoe']);
});

test('the block list is read strongly consistent: a block holds from the next request', async () => {
  const { client, blocks } = setup();
  await blocks.worldFor('max');
  assert.equal(client.sent[0].ConsistentRead, true);
});

test('counts match the list, per event and per level', async () => {
  const { blocks } = setup({
    interactions: {
      bea: [{ eventId: 'e1', level: 'confirmed' }, { eventId: 'e2', level: 'interested' }],
    },
  });
  const out = await blocks.adjustEvents(await blocks.worldFor('max'), [
    { eventId: 'e1', confirmedCount: 5, interestCount: 2 },
    { eventId: 'e2', confirmedCount: 1, interestCount: 1 },
    { eventId: 'e3', confirmedCount: 3, interestCount: 0 },
  ]);
  assert.deepEqual(out.map((e) => [e.confirmedCount, e.interestCount]), [[4, 2], [1, 0], [3, 0]]);
});

test('the informed choice shows the blocker on that one event only', async () => {
  const { blocks } = setup({ seenAt: new Set(['e1']) });
  const world = await blocks.worldFor('max');
  assert.equal(world.hides('bea', 'e1'), false);
  assert.equal(world.hides('bea', 'e2'), true);
});

test('an event the blocker organizes is absent for the blocked person, present for the blocker', async () => {
  const { blocks } = setup();
  assert.equal((await blocks.worldFor('max')).hidesEvent({ organizerId: 'bea' }), true);
  assert.equal((await blocks.worldFor('bea')).hidesEvent({ organizerId: 'max' }), false);
});

test('suggestions by the blocker disappear, and their votes come off the counts', async () => {
  const { blocks } = setup({ sugVotes: { bea: [{ suggestionId: 's2', vote: 'support' }] } });
  const out = await blocks.adjustSuggestions(await blocks.worldFor('max'), [
    { suggestionId: 's1', byUserId: 'bea' },
    { suggestionId: 's2', byUserId: 'zoe', supportCount: 3, objectCount: 1 },
  ], 'e1');
  assert.deepEqual(out, [{ suggestionId: 's2', byUserId: 'zoe', supportCount: 2, objectCount: 1 }]);
});

test('poll tallies and totals lose the blocker\'s vote together', async () => {
  const { blocks } = setup({ pollVotes: { bea: [{ pollId: 'p1', optionId: 'a' }] } });
  const [poll] = await blocks.adjustPolls(await blocks.worldFor('max'), [
    { pollId: 'p1', tallies: { a: 2, b: 1 }, totalVotes: 3 },
  ], 'e1');
  assert.deepEqual(poll, { pollId: 'p1', tallies: { a: 1, b: 1 }, totalVotes: 2 });
});

test('a failed read fails the request; it never shows someone who should be hidden', async () => {
  const blocks = createBlocks({
    client: { send: async () => { throw new Error('throttled'); } }, blocksTable: 'blocks',
  });
  await assert.rejects(blocks.worldFor('max'), /throttled/);
});

test('the guard answers 404 for an absent event exactly as for a missing one', async () => {
  const client = fakeClient(
    { blocks: { max: [{ sk: 'blockedBy#bea' }] } },
    { eventId: 'e1', organizerId: 'bea' },
  );
  const blocks = createBlocks({ client, blocksTable: 'blocks' });
  const guarded = createEventGuard({ client, blocks, eventsTable: 'events' })(
    async () => ({ statusCode: 200 }),
  );
  const as = (sub) => guarded({
    pathParams: { eventId: 'e1' }, requestContext: { authorizer: { jwt: { claims: { sub } } } },
  });
  const hidden = await as('max');
  assert.equal(hidden.statusCode, 404);
  assert.equal(hidden.body, JSON.stringify({ error: 'event not found' }));
  assert.equal((await as('zoe')).statusCode, 200);
});

test('deleting an account clears its own rows and leaves the shields it raised', async () => {
  const { client, blocks } = setup();
  await blocks.purgeMember('bea');
  const deleted = client.sent.filter((i) => i.Key).map((i) => i.Key);
  assert.deepEqual(deleted, [{ userId: 'bea', sk: 'blocks#max' }]);
});

test('switched off, nothing is read and nothing changes', async () => {
  const world = await NO_BLOCKS.worldFor('max');
  assert.deepEqual(NO_BLOCKS.visibleRows(world, rows, 'e1'), rows);
  assert.equal(world.hides('bea', 'e1'), false);
  assert.equal(world.hidesEvent({ organizerId: 'bea' }), false);
});
