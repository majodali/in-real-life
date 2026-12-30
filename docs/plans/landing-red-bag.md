# The red bag landing page, live

Status: active

Outcome under development: the photo-led landing page (U14) replaces
Direction D at `src/index.html`, in production, inside its budget and
readable without JavaScript.

The direction is decided: U14, with the reasoning and the scorecard in
`design/landing-red-bag-2026-12.md`. This plan only orders the build.

## What exists today

- **The page, on trial** in `src/landing-test/` (founder, 2026-12-30).
  It ships with every deploy and is served at
  `/landing-test/index.html`. Nothing links to it, and it asks search
  engines to skip it.
- **Direction D is live** (U12) and stays live until chunk 3's gate.
- **Preview photographs** on nine of the eleven places. The two from
  Disabled And Here are final; the founder is downloading the rest.

## Chunks

Each ends at a gate. The founder's go-ahead on 2026-12-30 put the page
first and the photographs second, because the page can be reviewed with
previews and the originals drop in without touching it.

### Chunk 1 — the page, on trial *(built 2026-12-30)*

- The page is `index.html`, `landing.css`, `landing.js` and `story.js`
  in `src/landing-test/`. It borrows the public pages' header, notice
  bar, buttons and footer, and the `--lp-*` tokens, so it holds in all
  four themes.
- Its words are `src/copy/en-US/redbag.js`. Where a sentence is the live
  page's or the app's, it names their key instead of repeating it.
- `inject-config.mjs` fills it and leaves the originals behind; CDK's
  own upload skips both.
- Without JavaScript all seven days are written out, and the story
  rests on its last picture.
- `src/landing-test/landing.test.mjs` holds the budget, the image
  rules, the credits and the story's timing.
- Both "partly" lines of the design's scorecard are fixed: it has the
  skip link, and the notice stops near 68 characters.

Gate: the founder reviews it on a deployed stack, on a phone and a
desktop.

### Chunk 2 — the photographs

- The founder downloads nine originals into `src/landing-test/images/`.
  That folder's `README.md` lists them. The Centre for Ageing Better
  library asks for an email address so it can pass on a withdrawn
  consent, so a person has to do this.
- Re-check each source's terms on the day of download, and keep the
  date in the design note.
- `python3 infrastructure/scripts/landing-photos.py` turns originals
  into the files the page serves. The two opening photographs also get
  a 1400-pixel size for sharp screens, which the page then offers
  through `srcset`.
- Check each crop and ring against the full-size photograph.

Gate: the founder sees the final photographs on the page.

### Chunk 3 — it becomes the landing page

- Move the page to `src/index.html`, drop `noindex`, and register the
  service worker as the live page does.
- Retire Direction D: its keys leave `landing.js`, which the
  unused-key test enforces, and its styles leave `styles.css`. That
  file is 91,347 bytes, past the ~90 KB ceiling in `design-spec.md` §9,
  and this brings it back under. `terms.html` keeps what it shares.
- Fix what the reviews find, deploy, and verify on in-real.life.
- Close out: update U14, the Backlog entry and `repo-map.md`, and remove
  `src/landing-test/`.

Gate: the founder's sign-off on the live page.

## Waiting on others

- The founder's nine originals (chunk 2).
- Focus-group feedback on the example week. It changes copy, not
  structure, so it blocks nothing.
