// The red bag landing page's behavior. Enhancements only: without this
// file every word is on the page and every link works (index.html says
// how the plain layout comes back if it cannot load).

import * as store from '../js/store.js';
import { pickActiveTagline } from '../js/taglines.js';
import { createStory, WAITS } from './story.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = (id) => document.getElementById(id);

// Runs fn once, when enough of an element is first on screen.
function whenSeen(element, share, fn) {
  if (typeof IntersectionObserver !== 'function') return;
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    fn();
  }, { threshold: share });
  observer.observe(element);
}

// Sign-up and sign-in start from a clean slate: any persona left active
// in this browser is cleared first.
for (const link of document.querySelectorAll('[data-auth]')) {
  link.addEventListener('click', () => store.clearActiveUser());
}

// A different tagline each visit (taglines.js).
const tagline = pickActiveTagline();
byId('taglineText').textContent = tagline.text;
byId('taglineBy').textContent = tagline.attribution ?? '';

// The phone's bottom notice reserves exactly its own height.
const bar = document.querySelector('.lp-notice-bar');
const fit = () => document.documentElement.style.setProperty('--lp-notice-h', `${bar.offsetHeight}px`);
fit();
window.addEventListener('resize', fit);
document.fonts?.ready.then(fit);

// ── The story ──

const scene = byId('story');
const toggle = byId('storyToggle');
const beats = [...scene.querySelectorAll('.rb-beat')].map((plain, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = plain.className;
  if (WAITS[i]) button.style.setProperty('--wait', `${WAITS[i]}ms`);
  button.append(...plain.childNodes);
  plain.replaceWith(button);
  return button;
});

const story = createStory({
  still,
  onChange({ step, playing, label }) {
    scene.dataset.step = step;
    scene.querySelector('.rb-bag').classList.toggle('is-on', step === 1);
    toggle.dataset.label = label;
    beats.forEach((beat, i) => {
      beat.classList.toggle('is-done', i < step || (i === step && !playing));
      beat.classList.toggle('is-running', i === step && playing);
      beat.setAttribute('aria-pressed', String(i === step));
    });
  },
});

// It plays by itself once, when it is on screen and its first photograph
// has arrived, unless the visitor got to it first.
let touched = still;
const byHand = (fn) => () => { touched = true; fn(); };
beats.forEach((beat, i) => beat.addEventListener('click', byHand(() => story.go(i))));
toggle.addEventListener('click', byHand(() => story.toggle()));
byId('storyConfirm').addEventListener('click', byHand(() => {
  story.play(1);
  toggle.focus({ preventScroll: true }); // the button just pressed is gone
}));
story.go(still ? 2 : 0);
if (!still) {
  whenSeen(scene.querySelector('.rb-stage'), 0.4, async () => {
    await scene.querySelector('.rb-bag img').decode().catch(() => {});
    if (!touched) story.play(0);
  });
}

// ── The week ──

const week = document.querySelector('.rb-week');
const days = [...week.querySelectorAll('.rb-day')];
const details = days.map((day) => day.querySelector('.rb-detail'));
const choosers = [...document.querySelectorAll('.rb-chip, .rb-tab')];
byId('weekOpen').append(...details);

function open(day) {
  days.forEach((d) => d.classList.toggle('is-on', d.dataset.day === day));
  details.forEach((d) => { d.hidden = d.dataset.day !== day; });
  choosers.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.day === day)));
}
open(days.find((d) => d.classList.contains('is-on')).dataset.day);
for (const chooser of choosers) {
  chooser.addEventListener('click', () => {
    open(chooser.dataset.day);
    // Someone is looking through the week: fetch the days still hidden.
    for (const img of week.querySelectorAll('img')) img.loading = 'eager';
  });
}

// ── What we leave out ──

const phone = byId('phone');
const swap = byId('phoneSwap');
let taking = null;
const setOut = (out) => {
  phone.classList.toggle('is-out', out);
  swap.classList.toggle('is-in', !out);
};
swap.addEventListener('click', () => {
  clearTimeout(taking);
  setOut(!phone.classList.contains('is-out'));
});
if (!still) {
  whenSeen(phone, 0.35, () => {
    setOut(false);
    taking = setTimeout(() => setOut(true), 1500);
  });
}
for (const pair of document.querySelectorAll('.rb-pairs [data-gap]')) {
  const gap = phone.querySelector(`[data-gap="${pair.dataset.gap}"]`);
  pair.addEventListener('mouseenter', () => gap.classList.add('is-hot'));
  pair.addEventListener('mouseleave', () => gap.classList.remove('is-hot'));
}

// ── The ferry ──

const map = byId('map');
if (!still) whenSeen(map, 0.4, () => map.classList.add('is-sailing'));
