/**
 * How far a character's moment has come. It is worked out from where things are on the screen and from nothing else,
 * so the stage and the page always agree, and a jump, a reload or scrolling back give the same answer as scrolling slowly.
 *
 * One rule for every place: the character scrolls in with its section, standing in the first pose. Once it is fully on the screen the section holds still,
 * for one screen of scrolling. The action begins with the hold and reaches its last pose when the hold ends. Then the page moves on.
 *
 * `data-pin` marks what holds still. Its parent is the track it holds in: as high as itself and one screen more.
 */
import { phone } from '../motion/tokens';

/** The shared floor line, as a share of the window height. It is `--floor` in src/styles/tokens.css. */
export const FLOOR = 0.87;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** A walk with a soft start and a soft end, and an even pace between them. 0 to 1. */
export const glide = (v: number, e = 0.22) => { const t = clamp(v); return (t < e ? (t * t) / (2 * e) : t > 1 - e ? 1 - e - (1 - t) ** 2 / (2 * e) : t - e / 2) / (1 - e); };

/** The height at which each pin holds still, in pixels from the top of the window. Whole screens hold at 0. */
const rest = new WeakMap<Element, number>();
export const restOf = (pin: Element) => rest.get(pin) ?? 0;
/** Finds that height for sections higher than the window: it is where the feet of the characters are on the floor line. */
export function placeHolds() {
  for (const pin of document.querySelectorAll<HTMLElement>('.holds > [data-pin]:not([data-pin="screen"])')) {
    // The room of the hold is one screen (100svh). It stays the same when the bars of a phone browser come and go.
    const box = pin.getBoundingClientRect(), screen = pin.parentElement!.getBoundingClientRect().height - box.height, feet = Math.max(...[...pin.querySelectorAll('.figure')].map((f) => f.getBoundingClientRect().bottom - box.top)), top = Math.round(screen * FLOOR - feet);
    if (!Number.isFinite(top) || screen < 1 || rest.get(pin) === top) continue;
    rest.set(pin, top);
    pin.style.setProperty('--hold-top', `${top}px`);
  }
}

/** 0 until the hold begins, 1 when it ends. */
export function howFar(mark: Element): number {
  const pin = mark.closest('[data-pin]');
  if (!pin) return 0;
  const track = pin.parentElement!.getBoundingClientRect(), room = track.height - pin.getBoundingClientRect().height;
  return clamp((restOf(pin) - track.top) / Math.max(1, room));
}

/** How many pixels are still to be scrolled until a step beside a picture rests: in the middle of the window, or on phones at its lower edge, under the picture. */
export const resting = (step: Element, small = matchMedia(phone).matches) => { const s = step.getBoundingClientRect(); return small ? s.bottom - innerHeight : s.top + s.height / 2 - innerHeight / 2; };
