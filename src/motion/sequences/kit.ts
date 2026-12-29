/**
 * Tools for the scroll sequences. Each sequence is one element with data-seq. The page shows the finished picture by itself;
 * the script takes it back to its beginning and lets the scroll bring it to its end. Without motion it is simply finished.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { howFar } from '../../lib/moment';
import { phone } from '../tokens';

export const part = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
/** Soft at both ends. */
export const soft = (v: number) => v * v * (3 - 2 * v);
/** Quick, then settling, like expo.out. */
export const settle = (v: number) => (v >= 1 ? 1 : 1 - 2 ** (-9 * v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const onPhone = () => matchMedia(phone).matches;
export const all = <T extends Element = HTMLElement>(el: ParentNode, selector: string) => [...el.querySelectorAll<T>(selector)];

const finals = new Set<() => void>();
/** Leaves every picture finished. Runs when the page goes away or motion is switched off. */
export function finish() { finals.forEach((f) => f()); finals.clear(); }
/** Something to undo when the page goes away. */
export const atEnd = (f: () => void) => { finals.add(f); };

/** The scroll position at which an edge of an element reaches a height of the window: 'top 84%', 'center 46%', 'bottom bottom'. */
function reaches(el: Element, when: string) {
  const [edge, height] = when.split(' ') as [string, string], share = (v: string) => (v === 'top' ? 0 : v === 'center' ? 0.5 : v === 'bottom' ? 1 : parseFloat(v) / 100), box = el.getBoundingClientRect();
  return box.top + scrollY + box.height * share(edge) - innerHeight * share(height);
}
/** The end of a movement. In a section that fits the window it is over by the time the section stands in the middle, on every window size. */
function over(el: Element, from: string, to: string) {
  const section = el.closest('section'), end = reaches(el, to);
  if (!section || section.offsetHeight > innerHeight * 1.25) return end;
  const box = section.getBoundingClientRect();
  return Math.min(end, Math.max(box.top + scrollY + box.height / 2 - innerHeight / 2, reaches(el, from) + innerHeight * 0.3));
}

interface Way { from?: string; to?: string; trigger?: Element }
/**
 * Calls `draw` with 0 to 1 while the element passes. It is tied to the scroll: when the page stops, it stops.
 * A picture that holds still (`.seq`) begins to move while it comes in, so that no part of its way is empty. At the top of a page it begins with the page.
 */
export function scrub(el: Element, draw: (p: number) => void, { from = el.matches('.seq:not(:first-child)') ? 'top 55%' : 'top top', to = 'bottom bottom', trigger = el }: Way = {}) {
  const state = { p: 0 };
  draw(0);
  gsap.to(state, { p: 1, ease: 'none', onUpdate: () => draw(state.p), scrollTrigger: { trigger, start: from, end: () => over(trigger, from, to), scrub: true, invalidateOnRefresh: true } });
  finals.add(() => draw(1));
}
/** Runs each frame while the element is on screen. Meanwhile it carries data-alive, so that animations in CSS rest with it. */
export function alive(el: Element, frame: (seconds: number, dt: number) => void) {
  let on = false;
  const tick = (t: number, ms: number) => frame(t, Math.min(0.05, ms / 1000)), set = (go: boolean) => { if (go === on) return; on = go; el.toggleAttribute('data-alive', go); if (go) gsap.ticker.add(tick); else gsap.ticker.remove(tick); };
  const watch = new IntersectionObserver((seen) => set(seen.at(-1)!.isIntersecting));
  watch.observe(el);
  finals.add(() => { watch.disconnect(); set(false); });
}
/** Calls `draw` with how far the moment of a character has come, so that the page and the stage always keep step: 0 until the section holds still, 1 at the end of the hold. */
export function together(mark: Element, draw: (p: number) => void) {
  const go = () => draw(howFar(mark)), trigger = mark.closest('[data-pin]')!.parentElement!;
  ScrollTrigger.create({ trigger, start: 'top bottom', end: 'bottom top', onUpdate: go, onRefresh: go, onToggle: go });
  go();
  finals.add(() => draw(1));
}
/** Words that take turns: `.captions` holds them, and the one with data-active is seen. */
export function captions(el: ParentNode) {
  const list = all(el, '.captions > *');
  let now = -1;
  const set = (i: number) => { if (i === now) return; now = i; list.forEach((c, k) => c.toggleAttribute('data-active', k === i)); };
  finals.add(() => set(0));
  return set;
}
/** For a picture beside scrolling words (`.shot`): calls `draw` with the number of the step, and what lies between two of them. */
export function steps(el: Element, draw: (f: number) => void) {
  const shot = el.closest<HTMLElement>('.shot')!, last = shot.querySelectorAll('[data-steps] > *').length - 1;
  scrub(shot, (p) => draw(p * last));
}
interface Course { w: number; h: number; long: number; at: { x: number; y: number; far: number }[] }
const courses = new WeakMap<SVGPathElement, Course>(), sizes = new WeakMap<SVGSVGElement, { frame: number; w: number; h: number }>();
/** Measuring makes the browser lay the page out, so each drawing is measured once a frame at most. */
function sizeOf(svg: SVGSVGElement) {
  const old = sizes.get(svg), frame = gsap.ticker.frame;
  if (old?.frame === frame) return old;
  const now = { frame, w: svg.clientWidth, h: svg.clientHeight };
  sizes.set(svg, now);
  return now;
}
/** The line as it is on the screen. A drawing can be stretched, so lengths are measured there and not in the file. */
function course(line: SVGPathElement): Course {
  const { w, h } = sizeOf(line.ownerSVGElement!), old = courses.get(line);
  if (old && old.w === w && old.h === h) return old;
  const m = line.getScreenCTM(), sx = m ? Math.hypot(m.a, m.b) : 1, sy = m ? Math.hypot(m.c, m.d) : 1, total = line.getTotalLength(), n = Math.min(900, Math.max(2, Math.ceil(total / 3))), at: Course['at'] = [];
  let far = 0;
  for (let i = 0; i <= n; i++) { const p = line.getPointAtLength((total * i) / n), q = at[i - 1]; if (q) far += Math.hypot((p.x - q.x) * sx, (p.y - q.y) * sy); at.push({ x: p.x, y: p.y, far }); }
  const now = { w, h, long: far, at };
  courses.set(line, now);
  return now;
}
/** The point a share of the way along the line, in the units of the drawing. */
export function along(line: SVGPathElement, k: number) {
  const c = course(line), far = k * c.long, i = Math.max(1, c.at.findIndex((q) => q.far >= far)), a = c.at[i - 1]!, b = c.at[i]!, t = b.far > a.far ? (far - a.far) / (b.far - a.far) : 0;
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) };
}
/** Draws a line to a share of its length. `long` is its length on the screen, for lines that keep changing. */
export function trace(line: SVGPathElement, k: number, long?: number) {
  const done = k >= 1, size = done || k <= 0.001 ? 1 : (long ?? course(line).long);
  line.style.strokeDasharray = done ? '' : `${(k * size).toFixed(1)} ${(size * 1.2 + 20).toFixed(1)}`;
  line.style.opacity = k <= 0.001 ? '0' : '';
}
export const show = (el: HTMLElement | SVGElement, k: number, rise = 14) => { el.style.opacity = k >= 1 ? '' : k.toFixed(3); el.style.transform = k >= 1 ? '' : `translateY(${((1 - k) * rise).toFixed(1)}px)`; };
