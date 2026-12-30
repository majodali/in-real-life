// The opening story's sequence, with no page attached: three pictures
// shown one after another, once, that a visitor can pause, resume,
// replay or step through. landing.js draws whatever it reports.

const LAST = 2;

// How long the first two pictures stay up. The third stays for good.
export const WAITS = [3000, 4000];

/**
 * @param {object} options
 * @param {(state: { step: number, playing: boolean, label: string }) => void} options.onChange
 * @param {boolean} options.still  reduced motion: nothing plays, so the
 *   toggle steps through the pictures instead
 */
export function createStory({
  onChange, still = false,
  schedule = (fn, ms) => setTimeout(fn, ms), cancel = (id) => clearTimeout(id),
}) {
  let step = still ? LAST : 0;
  let playing = false;
  let timer = null;

  const label = () => {
    if (playing) return 'pause';
    if (step === LAST) return 'again';
    return still ? 'next' : 'play';
  };
  const show = (nextStep, nextPlaying) => {
    cancel(timer);
    step = nextStep;
    playing = nextPlaying;
    if (playing) timer = schedule(() => show(step + 1, step + 1 < LAST), WAITS[step]);
    onChange({ step, playing, label: label() });
  };

  return {
    /** Shows one picture and stops there. */
    go: (to) => show(to, false),
    /** Plays from a picture to the end; with reduced motion, only shows it. */
    play: (from = 0) => show(from, !still && from < LAST),
    /** The one control: pause, resume, replay, or the next picture. */
    toggle() {
      if (playing) show(step, false);
      else if (step === LAST) this.play(0);
      else if (still) this.go(step + 1);
      else this.play(step);
    },
  };
}
