// Protective blocks: the decisions behind the screens
// (docs/protective-blocks.md). The DOM is in block-sheet.js; the spec is
// block-handlers.test.mjs.

import { text } from '../copy.js';

// Everyone on this event a member could block: the roster without
// themselves, and the organizer unless that is them. The organizer is
// listed once even when they are on the roster too, because the roster
// can't say which entry is theirs.
export function peopleToBlock({ event, roster, iAmOrganizer }) {
  const people = [...(roster?.confirmed ?? []), ...(roster?.interested ?? [])]
    .filter((p) => !p.me)
    .map((p) => ({ ref: p.ref, name: p.name, label: p.name }));
  if (!iAmOrganizer && event.organizerName && !event.organizedByBlocked) {
    people.unshift({
      organizer: true,
      name: event.organizerName,
      label: text('block.pick.organizer', { name: event.organizerName }),
    });
  }
  return people;
}

// The one note an event page shows a member about their own blocks.
// Null when there is nothing to say, which is nearly always.
export function blockNoteKey(event) {
  if (event.organizedByBlocked) {
    if (event.seenByOrganizer && event.myLevel === 'confirmed') return 'block.note.organizerSeen';
    return event.myLevel === 'confirmed' ? 'block.note.organizerHidden' : 'block.note.organizer';
  }
  if (event.blockedGoing?.length > 1) return 'block.note.goingMany';
  return event.blockedGoing?.length ? 'block.note.going' : null;
}

export function blockBadgeKey(event) {
  if (event.blockedGoing?.length) return 'block.card.going';
  return event.organizedByBlocked ? 'block.card.organizer' : null;
}

// Confirming at a blocked organizer's event puts the member on that
// organizer's list, so it needs an informed yes first (D52).
export function needsOrganizerChoice(event, desired) {
  return desired === 'confirmed' && event.organizedByBlocked === true && !event.seenByOrganizer;
}

// Resolves true when the block is in force. A failure says so in words:
// a member must never believe in a block that did not save.
export async function handleBlock({ person, eventId, mode, commands, showToast }) {
  try {
    await commands.blockPerson({
      eventId, ref: person.ref, organizer: person.organizer, mode,
    });
    showToast(text('block.confirm.done', { name: person.name }));
    return true;
  } catch {
    return false;
  }
}

export async function handleModeChange({ block, mode, commands, showToast }) {
  try {
    await commands.setBlockMode({ blockId: block.blockId, mode });
    showToast(text('block.list.modeSaved'));
    return true;
  } catch {
    showToast(text('block.list.failed'));
    return false;
  }
}

export async function handleLift({ block, commands, showToast }) {
  try {
    await commands.liftBlock({ blockId: block.blockId });
    showToast(text('block.list.lifted', { name: block.name }));
    return true;
  } catch {
    showToast(text('block.list.failed'));
    return false;
  }
}
