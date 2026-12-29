// Protective blocks (docs/protective-blocks.md): blocking someone from
// an event page, and the member's own list on their profile. PROTOTYPE:
// this wording is on the advocate agenda and is not final.
//
// The sheet must stay honest about what a block can't do, ask for no
// reason, and never suggest the blocked person did something wrong.

export default {
  // The way in, under an event's roster.
  'block.open': "Someone here you'd rather not be seen by?",

  'block.pick.title': "Who don't you want to see you?",
  'block.pick.sub': "They won't be told. You don't have to say why.",
  'block.pick.organizer': '{name} (organizer)',
  'block.pick.nobody': "Nobody else is on this one, so there's no one to block here.",
  'block.pick.loadFailed': "Couldn't load who's here. Close this and try again.",

  'block.confirm.title': 'Block {name}?',
  'block.confirm.does': "On in·real·life, {name} will no longer see you: not on any list, not in any count, and not the meetups you organize. We won't suggest anything to you that they are going to or organizing.",
  'block.confirm.cannot': "We can't control the real world. {name} can still go to the same places, other people may mention you, and if you end up at the same meetup they may work out that they've been blocked.",
  'block.confirm.view': 'What should you see?',
  'block.confirm.button': 'Block {name}',
  'block.confirm.done': '{name} can no longer see you.',
  'block.confirm.failed': "That didn't save, so the block is not in place yet. Try again.",
  'block.confirm.danger': "If you're in danger now, call your local emergency number. in·real·life can't send help.",
  'block.cancel': 'Not now',
  'block.close': 'Close',

  'block.mode.awareness': 'Keep showing me when they are going',
  'block.mode.awareness.sub': "You see them on lists as before, and we warn you if they're going to something you're going to.",
  'block.mode.peace': 'Hide them from me too',
  'block.mode.peace.sub': "You won't see them at all, so you also won't know when they are going to something.",

  // What the member sees on events. {names} is one or more first names.
  'block.note.going': "{names} is going to this one too. They can't see that you are.",
  'block.note.goingMany': "{names} are going to this one too. They can't see that you are.",
  'block.note.organizer': "This is organized by someone you've blocked. They can't see you here unless you confirm.",
  'block.note.organizerHidden': "This is organized by someone you've blocked. They can't see that you're going, but they will if you meet there.",
  'block.note.organizerSeen': "This is organized by someone you've blocked. You chose to let them see that you're going to this one.",
  'block.card.going': "Someone you've blocked is going",
  'block.card.organizer': "Organized by someone you've blocked",
  'block.organizer.hiddenName': "Someone you've blocked",

  'block.choice.title': 'They will see you on this one',
  'block.choice.body': "This is organized by someone you've blocked. An organizer needs to know who is coming, so if you confirm, they will see your name on this meetup. Everywhere else you stay hidden from them.",
  'block.choice.confirm': 'Confirm anyway',

  // The profile list.
  'block.list.title': "People you've blocked",
  'block.list.sub': 'See the list, change what you see, or unblock',
  'block.list.empty': "You haven't blocked anyone.",
  'block.list.loadFailed': "Couldn't load this right now.",
  'block.list.lift': 'Unblock',
  'block.list.liftFor': 'Unblock {name}',
  'block.list.liftConfirm': '{name} will be able to see you again, on every list and meetup.',
  'block.list.liftYes': 'Yes, unblock {name}',
  'block.list.lifted': '{name} can see you again.',
  'block.list.modeSaved': 'Saved.',
  'block.list.failed': "That didn't save. Nothing has changed. Try again.",
};
