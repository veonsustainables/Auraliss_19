/**
 * Scenes with steps. The picture stays in view while the text scrolls past at its normal speed.
 * The step that rests nearest is the one that counts, in both directions. It is worked out from the scroll position alone.
 * A step may tell a machine what to do: <li data-cue='{"motor":{"apart":1}}'>.
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { howFar, resting } from '../lib/moment';
import { direct, type ActorName, type Direction } from '../stage/score';
import { phone } from './tokens';

type Cues = Partial<Record<ActorName, Direction>>;
const tell = (text: string | undefined, by?: Element) => { for (const [who, direction] of Object.entries(JSON.parse(text || '{}') as Cues) as [ActorName, Direction][]) direct(who, direction, by); };

/** Phones: the words rest under the picture. They come up from below and are gone before they reach it, so they never cross a character. The scroll alone says how much of them is seen. */
const small = matchMedia(phone);
/** Where the pictures end on a phone, as a share of the window. */
const FOOT = 0.6;
function fade(steps: HTMLElement[]) {
  steps.forEach((step, i) => {
    if (!small.matches) { step.style.removeProperty('--rise'); return; }
    const H = innerHeight, left = resting(step, true) / H, clear = ((step.firstElementChild?.getBoundingClientRect().top ?? 0) / H - FOOT) / 0.05;
    // The last words leave together with their picture, so nothing has to hide them.
    const seen = left >= 0 ? 1 - (left - 0.1) / 0.2 : i === steps.length - 1 ? 1 : Math.max(1 + (left + 0.01) / 0.06, clear);
    step.style.setProperty('--rise', Math.min(1, Math.max(0, seen)).toFixed(3));
  });
}

/** Phones, with a character: the steps lie in one place and take turns while the picture holds still. `f` is the number of the step, and what lies between two of them. The next one comes a little before the middle. */
const EARLY = 0.08, turn = (steps: HTMLElement[], f: number) => steps.forEach((step, i) => step.style.setProperty('--rise', Math.min(1, Math.max(0, (0.5 - Math.abs(f + EARLY - i)) / 0.05)).toFixed(3)));

export function scenes() {
  document.querySelectorAll<HTMLElement>('[data-steps]').forEach((list) => {
    const steps = [...list.children] as HTMLElement[], shot = list.closest<HTMLElement>('.shot') ?? list, pin = shot.querySelector('[data-pin]');
    let active = -1;
    const find = () => {
      const f = pin && small.matches ? howFar(pin) * (steps.length - 1) : -1;
      let i = Math.min(steps.length - 1, Math.round(f + EARLY)), best = Infinity;
      if (f < 0) steps.forEach((step, k) => { const d = Math.abs(resting(step)); if (d < best) { best = d; i = k; } });
      if (i !== active) { active = i; steps.forEach((step, k) => step.toggleAttribute('data-active', k === i)); tell(steps[i]?.dataset.cue, list); }
      if (f < 0) fade(steps); else turn(steps, f);
    };
    ScrollTrigger.create({ trigger: shot, start: 'top bottom', end: 'bottom top', onUpdate: find, onRefresh: find, onToggle: find });
    find();
  });

  // What a machine is told outside a scene, when its section comes into view.
  document.querySelectorAll<HTMLElement>('[data-cue-once]').forEach((el) => { ScrollTrigger.create({ trigger: el, start: 'top 62%', once: true, onEnter: () => tell(el.dataset.cueOnce) }); });
}
