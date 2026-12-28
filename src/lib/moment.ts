/**
 * How far a character's moment has come. It is worked out from where things are on the screen and from nothing else,
 * so the stage and the page always agree, and a jump, a reload or scrolling back give the same answer as scrolling slowly.
 *
 * A moment begins when the character's place comes into view. It is finished when its section stands in the middle of the screen.
 */
import { phone } from '../motion/tokens';

/** The shared floor line, as a share of the window height. It is `--floor` in src/styles/tokens.css. */
export const FLOOR = 0.87;
/** Nobody stands on the first screen of a page. */
const FIRST = 0.05;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** A walk with a soft start and a soft end, and an even pace between them. 0 to 1. */
export const glide = (v: number, e = 0.22) => { const t = clamp(v); return (t < e ? (t * t) / (2 * e) : t > 1 - e ? 1 - e - (1 - t) ** 2 / (2 * e) : t - e / 2) / (1 - e); };

/** From 0 to 1, while `left` (pixels still to scroll) goes from `from` to `to`. */
const share = (left: number, from: number, to: number) => clamp((from - left) / Math.max(1, from - to));

/** The words beside a picture that holds still. Each of them has its own part of the performance. */
export const stepsOf = (mark: Element) => [...(mark.closest('.shot')?.querySelectorAll<HTMLElement>('[data-steps] > *') ?? [])];

/** How many pixels are still to be scrolled until a step rests: in the middle of the window, or on phones at its lower edge, under the picture. */
export const resting = (step: Element, small = matchMedia(phone).matches) => { const s = step.getBoundingClientRect(); return small ? s.bottom - innerHeight : s.top + s.height / 2 - innerHeight / 2; };

/** 0 to 1. For a picture with steps beside it: 0 to the number of steps, and a whole number whenever a step rests. */
export function howFar(mark: Element): number {
  const H = innerHeight, small = matchMedia(phone).matches, y = scrollY, most = document.documentElement.scrollHeight - H;
  // `data-room` is a part of a section that fills the window by itself.
  const room = mark.closest('[data-room], section') ?? mark, hold = mark.closest('[data-hold], .seq__hold'), box = room.getBoundingClientRect(), r = mark.getBoundingClientRect();
  /** Where the mark would be if nothing held still. */
  const top = hold ? (hold.parentElement ?? room).getBoundingClientRect().top + r.top - hold.getBoundingClientRect().top : r.top, enters = top - H, begin = y - H * FIRST, end = (left: number) => Math.max(0, left - (most - y));
  const steps = hold ? stepsOf(mark) : [];
  if (steps.length > 1) {
    let before = 0, sum = 0;
    steps.forEach((step, i) => {
      const left = resting(step, small);
      sum += share(left, i ? left - before : Math.min(left - enters, left + begin), end(left));
      before = left;
    });
    return sum;
  }
  // On a phone a character stands below the words, on a floor of its own. It is ready when that floor is where it belongs.
  const left = small && !hold && !mark.closest('[data-room]') ? r.bottom - H * FLOOR : box.top + box.height / 2 - H / 2;
  return share(left, Math.min(left - enters, left + begin), end(left));
}
