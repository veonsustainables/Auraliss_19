/**
 * Tells Ayam and Zyren how to feel. The heading you are reading decides (src/data/cast.ts), and two things of yours come on top:
 * they notice when you race down the page, and after half a minute without a sign of you he falls asleep.
 */
import gsap from 'gsap';
import { kinds, moodOf } from '../data/cast';
import { cue, direct } from '../stage/score';

const SLEEP = 30, /** Screens per second. */ RUSH = 5.5;

export function company(page: string) {
  const marks = [...document.querySelectorAll<HTMLElement>('[data-mood]')], stop = new AbortController(), on = { signal: stop.signal, passive: true };
  let frames = 0;
  let now: HTMLElement | null | undefined, wore = false, quiet = 0, asleep = false, last = scrollY, speed = 0, rested = 0;

  const show = () => {
    const mood = moodOf(page, now?.dataset.mood ?? 'top');
    // Sunglasses come out once per page. The second time they stay in the pocket.
    const outfit = mood.outfit === 'sunglasses' && wore ? 'none' : mood.outfit;
    direct('ayam', { face: mood.ayam, outfit });
    direct('zyren', { face: mood.zyren, outfit });
    if (mood.first?.ayam) cue('ayam', mood.first.ayam);
    if (mood.first?.zyren) cue('zyren', mood.first.zyren);
  };
  const wake = () => {
    quiet = 0;
    if (!asleep) return;
    asleep = false;
    direct('ayam', { sit: 0 });
    show();
    cue('ayam', 'blink');
  };
  for (const kind of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) addEventListener(kind, wake, on);

  const tick = (_t: number, ms: number) => {
    const dt = Math.min(0.1, ms / 1000), H = innerHeight, moved = scrollY - last;
    // Words that take turns in one place change a moment after the scroll, so there is a look now and then too.
    if (moved || now === undefined || ++frames % 12 === 0) {
      last = scrollY;
      let next: HTMLElement | null = null;
      for (const el of marks) { if (el.closest('.captions > :not([data-active])')) continue; const r = el.getBoundingClientRect(); if (r.height && r.top < H * 0.62) next = el; }
      if (next !== now) {
        if (now && moodOf(page, now.dataset.mood!).outfit === 'sunglasses') wore = true;
        now = next;
        show();
      }
    }
    // A jump by a link or a key is not a race.
    speed += ((Math.abs(moved) < H * 0.9 ? Math.abs(moved) / H / dt : 0) - speed) * Math.min(1, dt * 7);
    rested -= dt;
    if (speed > RUSH && rested < 0) { rested = 3.5; cue('ayam', kinds.rush.ayam); cue('zyren', kinds.rush.zyren); }
    quiet += dt;
    if (quiet > SLEEP && !asleep) { asleep = true; direct('ayam', { face: kinds.idle.ayam, sit: 0.8, outfit: 'none' }); direct('zyren', { face: kinds.idle.zyren, outfit: 'none' }); }
  };
  gsap.ticker.add(tick);
  return () => { stop.abort(); gsap.ticker.remove(tick); };
}
