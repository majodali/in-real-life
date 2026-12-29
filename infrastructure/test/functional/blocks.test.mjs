// Protective blocks end to end (D50, D52; docs/protective-blocks.md).
//
// Bea blocks Max. The heart of the suite is the walk: every read a
// member can make, made as Max, must not contain Bea. The list of reads
// comes from the route table itself, so a new GET route fails the suite
// until someone decides whether it is walked or exempt.

import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DeleteCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { loadTestConfig } from '../helpers/config.mjs';
import { createTestUser, deleteTestUser } from '../helpers/auth.mjs';
import { ddb, purgeEventAggregate, purgeUserAggregate } from '../helpers/cleanup.mjs';
import { isoFromNow, HOUR } from '../helpers/time.mjs';

let config;
let olga; // organizer, neither side of the block
let bea; // blocks Max
let max; // is blocked
let eventIds;

before(async () => { config = await loadTestConfig(); });

async function call(user, method, path, body) {
  const res = await fetch(`${config.apiUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.idToken}` },
    ...(method === 'GET' ? {} : { body: JSON.stringify({ commandId: randomUUID(), ...body }) }),
  });
  const raw = await res.text();
  return { status: res.status, raw, body: raw ? JSON.parse(raw) : null };
}

async function ok(...args) {
  const out = await call(...args);
  assert.ok(out.status === 200 || out.status === 201, `${args[1]} ${args[2]}: ${out.status} ${out.raw}`);
  return out.body;
}

async function member(name) {
  const user = await createTestUser({
    userPoolId: config.userPoolId,
    userPoolClientId: config.userPoolClientId,
    email: `${name}-${randomUUID()}@example.test`,
  });
  user.name = name;
  await ok(user, 'POST', '/me/register', { agreementVersion: 'v1' });
  return user;
}

beforeEach(async () => {
  eventIds = [];
  olga = await member('olga');
  bea = await member('bea');
  max = await member('max');
});

afterEach(async () => {
  const people = [olga, bea, max].filter(Boolean);
  for (const eventId of eventIds) {
    await purgeEventAggregate({
      eventId, userIds: people.map((u) => u.sub), tables: config.tables,
    }).catch(() => {});
  }
  for (const u of people) {
    await deletePartition(config.tables.blocks, u.sub, 'sk').catch(() => {});
    await deletePartition(config.tables.suggestionVotes, u.sub, 'suggestionId').catch(() => {});
    await deletePartition(config.tables.pollVotes, u.sub, 'pollId').catch(() => {});
    await purgeUserAggregate({ userId: u.sub, tables: config.tables }).catch(() => {});
    await deleteTestUser({ userPoolId: config.userPoolId, email: u.email }).catch(() => {});
  }
  olga = null; bea = null; max = null;
});

async function deletePartition(TableName, userId, sk) {
  const out = await ddb.send(new QueryCommand({
    TableName, KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': userId },
  }));
  for (const row of out.Items ?? []) {
    await ddb.send(new DeleteCommand({ TableName, Key: { userId, [sk]: row[sk] } }));
  }
}

async function propose(user, extra = {}) {
  const { eventId } = await ok(user, 'POST', '/events', {
    title: 'Blocks walk',
    startTime: isoFromNow(24 * HOUR),
    endTime: isoFromNow(26 * HOUR),
    location: 'Blackbird Bakery',
    organizerName: user.name,
    ...extra,
  });
  eventIds.push(eventId);
  return eventId;
}

const join = (user, eventId, level = 'confirmed', extra = {}) =>
  call(user, 'PUT', `/events/${eventId}/interaction`, { level, ...extra });

const roster = (user, eventId) => ok(user, 'GET', `/events/${eventId}/attendees`);
const names = (r) => r.confirmed.concat(r.interested).map((p) => p.name).join(' ');
const inList = async (user, eventId) => (await ok(user, 'GET', '/events'))
  .events.find((e) => e.eventId === eventId);

async function block(user, eventId, namePrefix, mode) {
  const r = await roster(user, eventId);
  const person = r.confirmed.concat(r.interested).find((p) => p.name.startsWith(namePrefix));
  assert.ok(person, `${namePrefix} is on the roster`);
  return ok(user, 'POST', '/me/blocks', { eventId, ref: person.ref, ...(mode ? { mode } : {}) });
}

test('blocks: the walk — no read made as the blocked person contains the blocker', async () => {
  const eventId = await propose(olga);
  const beasEvent = await propose(bea, { title: 'Hosted by the blocker' });
  const sameTime = await propose(olga);
  await join(bea, eventId);
  await join(max, beasEvent); // committed before the block, and at the same time
  await join(max, eventId);
  const { suggestionId } = await ok(bea, 'POST', `/events/${eventId}/suggestions`, { text: 'Start later?' });
  const theirs = await ok(olga, 'POST', `/events/${eventId}/suggestions`, { text: 'Bring cake' });
  await ok(bea, 'PUT', `/events/${eventId}/suggestions/${theirs.suggestionId}/vote`, { vote: 'support' });
  const { pollId } = await ok(olga, 'POST', `/events/${eventId}/polls`, {
    question: 'Which table?', options: ['Window', 'Door'],
  });
  const { polls } = await ok(bea, 'GET', `/events/${eventId}/polls`);
  await ok(bea, 'PUT', `/events/${eventId}/polls/${pollId}/vote`, { optionId: polls[0].options[0].id });

  // Without the block Max does see her: the walk below proves something.
  assert.match(names(await roster(max, eventId)), /bea/);

  await block(bea, eventId, 'max');

  const source = readFileSync(new URL('../../lambda/api/index.mjs', import.meta.url), 'utf-8');
  const reads = [...source.matchAll(/router\.add\('GET', '([^']+)'/g)].map((m) => m[1])
    .filter((path) => !path.startsWith('/admin/') && path !== '/locality/check');
  assert.ok(reads.length >= 10, 'read the route table');
  for (const pattern of reads) {
    for (const id of pattern.includes(':eventId') ? [eventId, beasEvent] : [null]) {
      const { status, raw } = await call(max, 'GET', pattern.replace(':eventId', id));
      const where = `GET ${pattern}`;
      assert.ok(!/:\w/.test(pattern.replace(':eventId', '')), `${where}: teach the walk this parameter`);
      if (id === beasEvent) assert.equal(status, 404, `${where} on the blocker's event`);
      assert.ok(status < 500, `${where}: ${status}`);
      assert.ok(!raw.includes(bea.sub), `${where} carries the blocker's id`);
      assert.ok(!raw.includes(bea.email.split('@')[0]), `${where} carries the blocker's name`);
      assert.ok(!raw.includes(beasEvent), `${where} carries the blocker's event`);
      assert.ok(!raw.includes(suggestionId), `${where} carries the blocker's suggestion`);
    }
  }

  // The numbers tell the same story as the names.
  assert.equal((await inList(max, eventId)).confirmedCount, 1);
  assert.equal((await roster(max, eventId)).confirmed.length, 1);
  assert.equal((await inList(olga, eventId)).confirmedCount, 2, 'nobody else is affected');
  const [suggestion] = (await ok(max, 'GET', `/events/${eventId}/suggestions`)).suggestions;
  assert.equal(suggestion.supportCount, 0);
  const [poll] = (await ok(max, 'GET', `/events/${eventId}/polls`)).polls;
  assert.equal(poll.totalVotes, 0);

  // And he cannot act on her event, or find it through a time clash.
  assert.equal((await join(max, beasEvent)).status, 404);
  const clash = await join(max, sameTime);
  assert.equal(clash.status, 201);
  assert.deepEqual(clash.body.conflicts.map((c) => c.eventId), [eventId], 'her event is not named');
  assert.equal((await call(max, 'POST', '/me/blocks', { eventId: beasEvent, organizer: true })).status, 404);
});

test('blocks: "full" never gives the blocker away', async () => {
  // Three places, all taken: the organizer's own, Olga's and Bea's.
  const eventId = await propose(olga, { maxAttendance: 3, minimumAttendance: 3 });
  const other = await propose(olga);
  await join(max, other);
  await join(bea, other);
  await block(bea, other, 'max');
  await join(bea, eventId);
  await join(olga, eventId);
  const seen = await inList(max, eventId);
  assert.equal(seen.confirmedCount, 1);
  assert.equal(seen.full, undefined);
  assert.equal((await join(max, eventId)).status, 201, 'the counts he sees are the counts he is held to');
});

test('blocks: the blocker keeps an ordinary view, an itinerary alert, and a private list', async () => {
  const eventId = await propose(olga);
  await join(max, eventId);
  const { blockId, name } = await block(bea, eventId, 'max');
  assert.match(name, /^max/);

  // Not going: no alert, only what any member sees.
  assert.equal((await inList(bea, eventId)).blockedGoing, undefined);
  assert.match(names(await roster(bea, eventId)), /max/);
  assert.ok(!(await ok(bea, 'GET', '/events')).recommendations.includes(eventId), 'never placed together');

  await join(bea, eventId);
  assert.deepEqual((await inList(bea, eventId)).blockedGoing, [name]);
  assert.equal((await inList(max, eventId)).blockedGoing, undefined);

  // Peace: gone from her screen as well, alert included.
  await ok(bea, 'PUT', `/me/blocks/${blockId}`, { mode: 'peace' });
  assert.doesNotMatch(names(await roster(bea, eventId)), /max/);
  assert.equal((await inList(bea, eventId)).blockedGoing, undefined);
  assert.equal((await inList(bea, eventId)).confirmedCount, 1);

  // Lifting restores both views; lifting again is harmless.
  await ok(bea, 'DELETE', `/me/blocks/${blockId}`);
  await ok(bea, 'DELETE', `/me/blocks/${blockId}`);
  assert.deepEqual((await ok(bea, 'GET', '/me/blocks')).blocks, []);
  assert.match(names(await roster(max, eventId)), /bea/);
});

test('blocks: a blocked organizer sees the blocker only after an informed yes, on that event only', async () => {
  const his = await propose(max);
  const hisOther = await propose(max, {
    startTime: isoFromNow(48 * HOUR), endTime: isoFromNow(50 * HOUR),
  });
  const { blockId } = await ok(bea, 'POST', '/me/blocks', { eventId: his, organizer: true });
  assert.ok(blockId);
  assert.equal((await inList(bea, his)).organizedByBlocked, true);

  // Interest stays invisible to him.
  await join(bea, his, 'interested');
  await join(bea, hisOther, 'interested');
  assert.equal(names(await roster(max, his)), '');
  assert.equal((await inList(max, his)).interestCount, 0);

  const asked = await join(bea, his);
  assert.equal(asked.status, 409);
  assert.match(asked.body.error, /organized by someone you blocked/);
  assert.equal((await join(bea, his, 'confirmed', { seenByOrganizer: true })).status, 201);
  assert.match(names(await roster(max, his)), /bea/);
  assert.equal((await inList(bea, his)).seenByOrganizer, true);
  assert.equal(names(await roster(max, hisOther)), '', 'the other event still shields her');

  // Cancelling reports the numbers he was shown, not the real ones.
  const cancelled = await ok(max, 'PUT', `/events/${hisOther}/cancel`, {});
  assert.deepEqual(cancelled.affected, { interested: 0, confirmed: 0 });
});

test('blocks: the log holds no readable trace of who was blocked', async () => {
  const eventId = await propose(olga);
  await join(max, eventId);
  const { name } = await block(bea, eventId, 'max');
  const out = await ddb.send(new QueryCommand({
    TableName: config.tables.eventsLog,
    KeyConditionExpression: 'aggregateId = :a',
    ExpressionAttributeValues: { ':a': `user#${bea.sub}` },
    ConsistentRead: true,
  }));
  const recorded = out.Items.find((e) => e.eventType === 'UserBlockRecorded');
  assert.ok(recorded);
  assert.ok(!JSON.stringify(recorded).includes(max.sub));
  assert.ok(!JSON.stringify(recorded).includes(name));
});

test('blocks: the shield outlives the blocker\'s account', async () => {
  const eventId = await propose(olga);
  await join(bea, eventId);
  await join(max, eventId);
  await block(bea, eventId, 'max');
  await ok(bea, 'DELETE', '/me');
  assert.doesNotMatch(names(await roster(max, eventId)), /bea/);
});
