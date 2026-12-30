// The red bag landing page's promises (U14, U15; docs/design-spec.md
// §8, §9): inside its weight, no layout shift from a photograph, every
// photograph from a known source and credited, readable without
// JavaScript, and still a test page.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

import { renderCopy } from '../../infrastructure/scripts/render-copy.mjs';
import { createStory, WAITS } from './story.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, '..');
const read = (path) => readFileSync(join(HERE, path), 'utf-8');
const page = renderCopy(read('index.html')).html;
const KB = 1024;

// Each <img> on the page: its attributes, and every file it may load.
const images = [...page.matchAll(/<img ([^>]*)>/g)].map(([, tag]) => {
  const attr = (name) => tag.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1];
  const files = [attr('src'), ...(attr('srcset') ?? '').split(',').map((s) => s.trim().split(/\s+/)[0])].filter(Boolean);
  return { tag, attr, files, name: attr('src').match(/^photos\/([a-z]+)-\d+\.webp$/)?.[1] };
});
const bytes = (file) => readFileSync(join(HERE, file)).length;
const heaviest = (image) => Math.max(...image.files.map(bytes));

// Width and height from a WebP file's own header (lossy VP8, which is
// what landing-photos.py writes).
function webpSize(file) {
  const b = readFileSync(join(HERE, file));
  assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 16), 'RIFFWEBPVP8 ', `${file} is not a lossy WebP`);
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

// The scripts the page loads, following their imports.
function scripts(from, seen = new Set()) {
  if (seen.has(from)) return seen;
  seen.add(from);
  for (const [, path] of readFileSync(from, 'utf-8').matchAll(/^(?:import|export)\b[^'"]*from '(\.[^']+)'/gm)) scripts(join(dirname(from), path), seen);
  return seen;
}
const code = () => {
  const files = new Set([...scripts(join(HERE, 'landing.js')), ...scripts(join(SRC, 'js', 'theme.js'))]);
  const texts = [page, read('landing.css'), read('../css/styles.css'), ...[...files].map((f) => readFileSync(f, 'utf-8'))];
  return texts.reduce((sum, text) => sum + gzipSync(text).length, 0);
};

test('the page stays inside its weight budget (design-spec §9)', () => {
  assert.equal(images.length, 11);
  const photos = images.reduce((sum, image) => sum + heaviest(image), 0);
  assert.ok(photos <= 700 * KB, `photographs weigh ${Math.round(photos / KB)} KB; the limit is 700`);
  assert.ok(code() <= 100 * KB, `markup, styles and script weigh ${Math.round(code() / KB)} KB compressed; the limit is 100`);
  const first = code() + images.filter((i) => !i.attr('loading')).reduce((sum, image) => sum + heaviest(image), 0);
  assert.ok(first <= 250 * KB, `the first screen weighs ${Math.round(first / KB)} KB; the limit is 250`);
});

test('every photograph states its true size, so nothing moves when it arrives', () => {
  for (const image of images) {
    const stated = [Number(image.attr('width')), Number(image.attr('height'))];
    assert.deepEqual(webpSize(image.attr('src')), stated, image.attr('src'));
    for (const file of image.files) {
      const [w, h] = webpSize(file);
      assert.ok(Math.abs(w / h - stated[0] / stated[1]) < 0.01, `${file} has another shape`);
    }
  }
});

test('only the two opening photographs load before they are needed', () => {
  assert.deepEqual(images.filter((i) => i.attr('loading') !== 'lazy').map((i) => i.name), ['bag', 'hello']);
});

test('every photograph has alt text, a recipe and a stated source (U15)', () => {
  const recipes = readFileSync(join(SRC, '..', 'infrastructure', 'scripts', 'landing-photos.py'), 'utf-8');
  const sources = read('images/README.md');
  for (const image of images) {
    assert.ok(image.attr('alt'), `${image.name} has no alt text`);
    assert.match(recipes, new RegExp(`^ {4}'${image.name}':`, 'm'), `${image.name} is not in landing-photos.py`);
    assert.ok(sources.includes(`| \`${image.name}\` |`), `${image.name} has no source in images/README.md`);
  }
  // No photograph ships that the page does not show.
  assert.deepEqual(readdirSync(join(HERE, 'photos')).sort(), images.flatMap((i) => i.files.map((f) => f.replace('photos/', ''))).sort());
  assert.match(page, /photographs are stock, so nobody here is a member/);
  assert.match(page, /Centre for Ageing Better/);
  assert.match(page, /<a href="https:\/\/affecttheverb\.com\/disabledandhere\/">Disabled And Here<\/a> \(<a href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/">CC BY 4\.0<\/a>, cropped and toned\)/);
  assert.match(page, /<a href="https:\/\/www\.openstreetmap\.org\/copyright">OpenStreetMap<\/a> contributors/);
});

test('it is still a test page: search engines are asked to skip it, and the live page does not link to it', () => {
  assert.match(page, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(readFileSync(join(SRC, 'index.html'), 'utf-8'), /landing-test/);
});

test('its links and files resolve from the folder it is in', () => {
  const paths = [...page.matchAll(/\s(?:href|src)="([^"#:]+)(?:#[^"]*)?"/g)].map((m) => m[1]);
  const missing = paths.filter((p) => p !== '../registers/index.html') // rendered at deploy
    .filter((p) => !existsSync(join(HERE, p)));
  assert.deepEqual(missing, []);
  const anchors = [...page.matchAll(/\shref="#([^"]+)"/g)].map((m) => m[1]);
  for (const id of anchors) assert.ok(page.includes(`id="${id}"`), `#${id} goes nowhere`);
});

test('without JavaScript the story rests on its last picture and all seven days are written out', () => {
  assert.match(page, /id="story" data-step="2"/);
  assert.equal([...page.matchAll(/<div class="rb-detail" data-day="[a-z]{3}">/g)].length, 7);
  assert.match(read('landing.css'), /html\.lp:not\(\.rb-js\) \.rb-script \{ display: none; \}/);
});

test('the styles are phone-first and hold motion back until it is allowed', () => {
  const css = read('landing.css');
  assert.doesNotMatch(css, /max-width: \d+px\)/, 'breakpoints are min-width only');
  const [still] = css.split('@media (prefers-reduced-motion: no-preference)');
  assert.doesNotMatch(still, /(?:transition|animation):/);
  assert.doesNotMatch(css, /infinite/, 'nothing loops');
});

// ── The story ──

function played(options = {}) {
  const seen = [];
  const timers = [];
  const story = createStory({
    onChange: ({ step, label }) => seen.push(`${step} ${label}`),
    schedule: (fn, ms) => timers.push({ fn, ms, live: true }) - 1,
    cancel: (id) => { if (timers[id]) timers[id].live = false; },
    ...options,
  });
  const tick = () => {
    const due = timers.filter((t) => t.live);
    assert.ok(due.length <= 1, 'never two timers at once');
    if (!due.length) return null;
    due[0].live = false;
    due[0].fn();
    return due[0].ms;
  };
  return { story, seen, tick };
}

test('the story plays its three pictures once and stops', () => {
  const { story, seen, tick } = played();
  story.play(0);
  assert.deepEqual([tick(), tick(), tick()], [...WAITS, null]);
  assert.deepEqual(seen, ['0 pause', '1 pause', '2 again']);
});

test('the story pauses, resumes where it was, and replays', () => {
  const { story, seen, tick } = played();
  story.play(0);
  tick();
  story.toggle();
  assert.equal(tick(), null, 'paused');
  story.toggle();
  tick();
  story.toggle();
  assert.deepEqual(seen, ['0 pause', '1 pause', '1 play', '1 pause', '2 again', '0 pause']);
});

test('choosing a picture stops the playing', () => {
  const { story, seen, tick } = played();
  story.play(0);
  story.go(1);
  assert.equal(tick(), null);
  assert.deepEqual(seen, ['0 pause', '1 play']);
});

test('with reduced motion nothing plays; the control steps through the pictures', () => {
  const { story, seen, tick } = played({ still: true });
  story.go(2);
  for (let i = 0; i < 3; i += 1) story.toggle();
  story.play(1);
  assert.equal(tick(), null);
  assert.deepEqual(seen, ['2 again', '0 next', '1 next', '2 again', '1 next']);
});
