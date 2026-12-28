/**
 * Scenes with steps. The picture stays in view while the text scrolls past at its normal speed.
 * The step that rests nearest is the one that counts, in both directions. It is worked out from the scroll position alone.
 * A step may tell a machine what to do: <li data-cue='{"motor":{"apart":1}}'>.
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { resting } from '../lib/moment';
import { direct, type ActorName, type Direction } from '../stage/score';
import { phone } from './tokens';

type Cues = Partial<Record<ActorName, Direction>>;
const tell = (text: string | undefined, by?: Element) => { for (const [who, direction] of Object.entries(JSON.parse(text || '{}') as Cues) as [ActorName, Direction][]) direct(who, direction, by); };

/** Phones: the words sit under the picture. They fade as they rise toward it, so they never cross a character. */
const small = matchMedia(phone);
function fade(steps: HTMLElement[], hold: Element | null | undefined) {
  const marks = hold ? [...hold.children] : [], start = hold?.getBoundingClientRect().top ?? 0, feet = Math.max(0, ...marks.map((m) => m.getBoundingClientRect().bottom)) - start;
  for (const step of steps) {
    if (!small.matches || !marks.length) { step.style.removeProperty('--rise'); continue; }
    const box = step.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) continue;
    const top = step.firstElementChild!.getBoundingClientRect().top, rest = top - box.bottom + innerHeight, line = start + Math.min(feet - innerHeight * 0.02, rest - innerHeight * 0.08);
    step.style.setProperty('--rise', String(Math.min(1, Math.max(0, (top - line) / (innerHeight * 0.07))).toFixed(3)));
  }
}

export function scenes() {
  document.querySelectorAll<HTMLElement>('[data-steps]').forEach((list) => {
    const steps = [...list.children] as HTMLElement[], hold = list.closest('.shot')?.querySelector('[data-hold]');
    let active = -1;
    const find = () => {
      let i = 0, best = Infinity;
      steps.forEach((step, k) => { const d = Math.abs(resting(step)); if (d < best) { best = d; i = k; } });
      if (i !== active) { active = i; steps.forEach((step, k) => step.toggleAttribute('data-active', k === i)); tell(steps[i]?.dataset.cue, list); }
      fade(steps, hold);
    };
    ScrollTrigger.create({ trigger: list, start: 'top bottom', end: 'bottom top', onUpdate: find, onRefresh: find, onToggle: find });
    find();
  });

  // What a machine is told outside a scene, when its section comes into view.
  document.querySelectorAll<HTMLElement>('[data-cue-once]').forEach((el) => { ScrollTrigger.create({ trigger: el, start: 'top 62%', once: true, onEnter: () => tell(el.dataset.cueOnce) }); });
}
