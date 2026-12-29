// Specifications for the member's side of a block
// (docs/protective-blocks.md).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  peopleToBlock, blockNoteKey, blockBadgeKey, needsOrganizerChoice, handleBlock, handleLift,
} from './block-handlers.js';

const roster = {
  confirmed: [{ ref: 'r1', name: 'Bea', me: true }, { ref: 'r2', name: 'Max' }],
  interested: [{ ref: 'r3', name: 'Zoe' }],
};

test('anyone on the event can be blocked, the organizer included, but not yourself', () => {
  const people = peopleToBlock({ event: { organizerName: 'Olga' }, roster, iAmOrganizer: false });
  assert.deepEqual(people.map((p) => [p.name, p.ref ?? 'organizer']), [
    ['Olga', 'organizer'], ['Max', 'r2'], ['Zoe', 'r3'],
  ]);
});

test('an organizer is not offered themselves, nor someone already blocked', () => {
  const names = (event, iAmOrganizer) => peopleToBlock({ event, roster: {}, iAmOrganizer }).map((p) => p.name);
  assert.deepEqual(names({ organizerName: 'Bea' }, true), []);
  assert.deepEqual(names({ organizerName: 'Max', organizedByBlocked: true }, false), []);
});

test('the note on an event says exactly who can see whom', () => {
  assert.equal(blockNoteKey({}), null);
  assert.equal(blockNoteKey({ blockedGoing: ['Max'] }), 'block.note.going');
  assert.equal(blockNoteKey({ blockedGoing: ['Max', 'Zoe'] }), 'block.note.goingMany');
  assert.equal(blockNoteKey({ organizedByBlocked: true }), 'block.note.organizer');
  // Confirmed before blocking the organizer: still hidden from them.
  assert.equal(blockNoteKey({ organizedByBlocked: true, myLevel: 'confirmed' }), 'block.note.organizerHidden');
  assert.equal(
    blockNoteKey({ organizedByBlocked: true, myLevel: 'confirmed', seenByOrganizer: true }),
    'block.note.organizerSeen',
  );
  assert.equal(blockBadgeKey({ blockedGoing: ['Max'] }), 'block.card.going');
  assert.equal(blockBadgeKey({}), null);
});

test('only confirming at a blocked organizer\'s event asks, and only once', () => {
  const event = { organizedByBlocked: true };
  assert.equal(needsOrganizerChoice(event, 'confirmed'), true);
  assert.equal(needsOrganizerChoice(event, 'interested'), false);
  assert.equal(needsOrganizerChoice({ ...event, seenByOrganizer: true }, 'confirmed'), false);
  assert.equal(needsOrganizerChoice({}, 'confirmed'), false);
});

test('a block that did not save never reads as done', async () => {
  const toasts = [];
  const args = { person: { ref: 'r2', name: 'Max' }, eventId: 'e1', mode: 'awareness', showToast: (m) => toasts.push(m) };
  assert.equal(await handleBlock({ ...args, commands: { blockPerson: async () => { throw new Error('offline'); } } }), false);
  assert.deepEqual(toasts, []);
  assert.equal(await handleBlock({ ...args, commands: { blockPerson: async () => ({}) } }), true);
  assert.match(toasts[0], /Max/);
});

test('a failed unblock says nothing changed', async () => {
  const toasts = [];
  const done = await handleLift({
    block: { blockId: 'b1', name: 'Max' },
    commands: { liftBlock: async () => { throw new Error('offline'); } },
    showToast: (m) => toasts.push(m),
  });
  assert.equal(done, false);
  assert.match(toasts[0], /Nothing has changed/);
});
