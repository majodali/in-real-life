# Workshop automation

Status: draft

Outcome under development: a facilitator prepares and drives a workshop
session from the console in a few clicks, and what the room proposes
can reach production.

Started 2026-12-29 at the founder's direction. Concurrent workshop
instances (naming, spawning, retiring, other localities) are the ops
repo's plan and are not repeated here.

## What exists today

Seeding 50 personas, adding catalog events one at a time, "open as" a
persona, and moving the clock (`lambda/api/workshop/`). Everything
between those steps is done by hand, tab by tab.

## Decisions proposed

- **Action sets are named scripts in the repo**, not composed in the
  console: reviewable, tested, and the same in every session.
- **They run in the API** as a workshop-only admin command beside
  `/admin/seed`, reusing its resumable batches. Production route tables
  never include it.

## Chunks

Proposed boundaries; the founder sets them (W-001).

### Chunk 1 — robot users v1

Two action sets, as buttons in the console's Workshop panel:

- **Finish this meetup**: move the clock past its end and submit the
  personas' debriefs.
- **Gather interest**: chosen personas show interest in, or confirm for,
  a chosen event, including one a person in the room just proposed.

Gate: the founder runs Session A's debrief beat without switching tabs.

### Chunk 2 — session setup in one click

A preset per session in `workshop-crib-sheets.md` (A, B and C): personas,
the right events, and a readiness check that covers the card's
mechanics list.

Gate: the founder prepares a fresh stack for Session A in one step.

### Chunk 3 — carry proposals to production

Export the events a room proposed, and re-create each on production
under its proposer's real account once they register (backlog, FB6).
Nothing else crosses: no personas, no debriefs, no models.

Gate: a meetup proposed on workshop appears on production.

### Chunk 4 — safety scenarios

Action sets that exercise blocking and reporting. `protective-blocks.md`
requires this coverage before blocking ships, so this chunk follows
`blocking-and-reporting.md` chunk 2.

Gate: the founder, and then the advocate, step through them.
