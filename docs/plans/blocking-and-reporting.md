# Blocking and reporting

Status: active

Outcome under development: a member can report a person or a meetup at
any time and reach a human, and can block someone so that the blocked
person never sees them on IRL again.

The design is decided: `protective-blocks.md` (D50, D52) for blocks,
D35 for due process on reports. This plan only orders the build.
Started 2026-12-29 at the founder's direction; needed before soft open.

## What exists today

- A conduct concern can be raised only inside the debrief: after the
  event is over, and only by a confirmed attendee
  (`lambda/api/events/debrief.mjs`). It reaches the console's Safety
  panel, where the one action is to acknowledge it.
- "Rather not cross paths" exists as a soft matching signal (D49). It
  hides nothing.
- The block exists as a prototype on workshop and test stacks
  (`protective-blocks.md` → Prototype). Production has none of it.

## Order

Founder, 2026-12-29: build a basic blocking prototype for review first.
Advocate review gates production, not the build (D52, revised).
Reporting (chunk 1) does not wait on either.

## Chunks

Proposed boundaries; the founder sets them (W-001).

### Chunk 1 — report at any time

- A report can be raised from an event page and from a person on a
  roster, before, during or after a meetup, by any signed-in member.
- Reports are their own event type, encrypted like the conduct note,
  and join the Safety panel's queue beside debrief concerns.
- The console records what was done and closes the report, with the
  admin as audited actor. Acknowledge alone is not an outcome.
- A new report reaches the operator without opening the console: the
  open-concerns count gets an alarm.
- A safety page members can always find: how to report, and what to do
  in an emergency (IRL is not an emergency service).

Gate: the founder files a report on workshop, is alerted, and closes it.

### Chunk 2 — the block, on every surface the API serves (prototype built)

- `UserBlockRecorded` / `UserBlockLifted`, PII-registered, never expiring.
- One shared filter applied wherever a member is named or counted: the
  roster and its counts, the event list's counts and full flag,
  suggestions, polls, the debrief people step, and matching (a hard
  exclusion; the pair's affinity goes to zero).
- Still to do: names on those surfaces come from the member's profile
  on the server, and no response carries another member's user id.
- A test walks every route as the blocked person and fails if the
  blocker appears, so a new route cannot forget the filter.

Gate: the founder drives two workshop personas, one blocking the other.

### Chunk 3 — the member's side of a block (basic version built)

- The naming fork, awareness or peace mode, the itinerary alert, the
  informed choice at a blocked organizer's event, and lifting a block.
- Built: everything above but the naming fork, offered from the event
  page and the profile.
- Offered from the roster, the debrief conduct door and the safety page,
  with the honest limits stated at capture.

Gate: advocate review of the working flow on workshop. Production waits
for this gate.

### Chunk 4 — patterns for human review

- Withdrawals after a blocked person joins never count against the
  member. Displacement, proximity and unusual blocking rates reach the
  Safety panel for care-first review. Nothing is automatic.

Gate: the founder reviews the panel on seeded scenarios.

## Needs from outside the build

- An advocate with domestic-violence or harassment-support experience
  (the agenda is `protective-blocks.md` → Open questions).
- Counsel on duty of care and evidence retention.
