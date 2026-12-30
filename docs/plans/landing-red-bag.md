# The red bag landing page, live

Status: draft

Outcome under development: the photo-led landing page (U14) replaces
Direction D at `src/index.html`, in production, inside its budget and
readable without JavaScript.

The direction is decided: U14, with the reasoning and the scorecard in
`design/landing-red-bag-2026-12.md`. This plan only orders the build.

## What exists today

- The design, drawn as a working page at every width from 390 to 1920.
  It uses preview-size photographs and its own inline styles.
- Direction D is live (U12) and stays live until chunk 3's gate.
- `src/css/styles.css` is 91,347 bytes raw, already past the ~90 KB
  ceiling in `design-spec.md` §9. The new page cannot simply add to it.

## Chunks

Proposed boundaries; the founder sets them (W-001). Each ends at a
gate.

### Chunk 1 — the photographs

- The founder downloads the originals. The list, with each photo's
  source and credit, is in the design note §4. The Centre for Ageing
  Better library asks for an email address so it can pass on a
  withdrawn consent, so a person has to do this.
- Re-check each source's terms on the day of download, and keep the
  date in the note.
- One committed, repeatable step turns originals into the shipped
  files: crop, grade, and two widths each in WebP. Originals stay out
  of the repo.
- A test holds the budget: total weight, first-screen weight, explicit
  dimensions, lazy loading below the fold, and a credit for every file.

Gate: the founder sees the final photographs in the design.

### Chunk 2 — the page

- Port the page into `src/index.html`. Every word moves into
  `src/copy/en-US/landing.js` (U13); no key goes unused.
- Colors come from the `--lp-*` tokens, so the page holds in all four
  registered themes, not only Morning Linen.
- The landing's styles leave `styles.css`, which brings that file back
  under its ceiling. `terms.html` keeps the components it shares.
- Without JavaScript the page shows the red bag photograph with its
  ring, the open day of the week, and the emptied phone. Nothing
  depends on the animation.
- The rotating tagline moves to the top of the example week.
- `sw.js` keeps photographs cache-first; a replaced photo needs a new
  file name.
- Every product claim is checked against the code again.
- The two "partly" lines of the scorecard are fixed: a skip link, and
  a shorter line length for the early-days notice on wide screens.

Gate: the founder reviews it on workshop, on a phone and a desktop.

### Chunk 3 — production

- Fix what the review finds, deploy, and verify on in-real.life.
- Close out: update U14, the Backlog entry and `repo-map.md`.

Gate: the founder's sign-off on the live page.

## Waiting on others

- Focus-group feedback on the example week. It changes copy, not
  structure, so it does not block chunk 2.
