/** Nimolink, Eidos, Guardian and Auraflow. The things themselves are on the stage. What the scroll asks of them is here. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { joined, strand } from '../../lib/fan';
import { plot, type Signal } from '../../lib/live';
import { cue, direct, seen, type Direction } from '../../stage/score';
import { alive, all, along, atEnd, captions, lend, mix, onPhone, part, scrub, settle, show, soft, steps, trace } from './kit';

/** A sheet of light passes over a thing once, in its own time. */
function sweep(who: 'motor' | 'goods' | 'veil', seconds = 2.2, delay = 0) {
  const s = { v: 0 };
  gsap.killTweensOf(s);
  gsap.to(s, { v: 1, duration: seconds, delay, ease: 'power1.inOut', onStart: () => direct(who, { scan: 0 }), onUpdate: () => direct(who, { scan: s.v }), onComplete: () => direct(who, { scan: undefined }) });
}

/* ---------- Nimolink ---------- */

export function clamp(el: HTMLElement) {
  const machine = el.querySelector<HTMLElement>('.machine')!, rows = all(el, '.waves li').map((li) => { const line = li.querySelector<SVGPathElement>('path')!; return { li, line, kind: line.dataset.signal as Signal, span: Number(line.dataset.span), rest: line.getAttribute('d')!, k: 0 }; }), small = onPhone();
  const owner = el.closest('.shot')!;
  let held = false, clock = 0, talking = false;
  atEnd(() => { machine.style.transform = ''; rows.forEach((r) => { r.li.style.cssText = ''; r.line.setAttribute('d', r.rest); }); });
  sweep('motor', 2.4, 0.6);
  lend(owner, ['ayam'], () => { talking = false; });
  steps(el, (f) => {
    // The camera goes slowly around the motor while the sensor comes down.
    const up = soft(part(f, 1.12, 1.5));
    direct('motor', { yaw: mix(mix(-66, -26, soft(part(f, 0, 0.95))), -34, up), clamp: part(f, 0.3, 0.92), tilt: 1 });
    machine.style.transform = `translateY(${(-up * (small ? 15 : 30)).toFixed(2)}svh) scale(${mix(1, small ? 0.62 : 0.68, up).toFixed(3)})`;
    const now = f > 0.93, talk = f > 1.3;
    if (now !== held) { held = now; if (now) { sweep('motor', 1.1); cue('ayam', 'nod'); } }
    if (talk !== talking) { talking = talk; direct('ayam', talk ? { pose: 'read', look: 'ahead', yaw: -20 } : { pose: 'stand', look: '#nimolink', yaw: -34 }, owner); }
    rows.forEach((r, i) => { r.k = soft(part(f, 1.3 + i * 0.16, 1.66 + i * 0.16)); r.li.style.opacity = r.k.toFixed(3); r.li.style.transform = `translateY(${((1 - r.k) * 5).toFixed(2)}svh)`; });
  });
  alive(el.closest('.shot')!, (_t, dt) => { clock += dt; for (const r of rows) if (r.k > 0.01) r.line.setAttribute('d', plot(r.kind, clock * 1.1, { n: (r.kind === 'vibration' ? 260 : 110) * (small ? 0.6 : 1), span: r.span, grow: 0.9 * r.k })); });
}

export function spectrum(el: HTMLElement) {
  const sum = el.querySelector<SVGPathElement>('[data-sum]')!, strands = all<SVGPathElement>(el, '[data-strand]'), pane = el.querySelector<HTMLElement>('.pane')!, odd = el.querySelector<HTMLElement>('.odd-name')!, rest = [sum, ...strands].map((l) => l.getAttribute('d')!), small = onPhone();
  let p = 0, t = 0, told = false;
  atEnd(() => { [sum, ...strands].forEach((l, i) => { l.setAttribute('d', rest[i]!); l.style.cssText = ''; }); pane.style.cssText = ''; odd.style.cssText = ''; });
  const draw = () => {
    const come = soft(part(p, 0.02, 0.24)), open = soft(part(p, 0.32, 0.72)), n = small ? 130 : 260;
    sum.setAttribute('d', joined(t, 1, n));
    sum.style.clipPath = `inset(-20% ${(100 - come * 100).toFixed(1)}% -20% 0)`;
    // They leave the pane as one line and part while they run to the right.
    strands.forEach((s, i) => { s.setAttribute('d', strand(i, t, open, small ? 110 : 200)); s.style.clipPath = `inset(-30% ${(100 - 100 * soft(part(p, 0.24, 0.5))).toFixed(1)}% -30% 0)`; s.style.opacity = i === 4 ? '1' : mix(1, 0.5, soft(part(p, 0.74, 0.9))).toFixed(2); });
  };
  scrub(el, (v) => {
    p = v;
    const k = settle(part(p, 0.12, 0.3)), found = soft(part(p, 0.76, 0.88));
    pane.style.opacity = k.toFixed(3);
    pane.style.transform = `skewY(-6deg) scaleY(${mix(0.2, 1, k).toFixed(3)})`;
    show(odd, found, 10);
    if (found > 0.5 !== told) { told = !told; if (told) cue('ayam', 'surprised'); }
    draw();
  });
  alive(el, (_t, dt) => { t += dt; draw(); });
}

/* ---------- Eidos ---------- */

export function detect(el: HTMLElement) {
  const scene = el.querySelector<HTMLElement>('.scene')!, boxes = all(el, '.boxes li'), finder = el.querySelector<HTMLElement>('.finder')!, count = el.querySelector<HTMLElement>('[data-count]')!, counter = count.parentElement!, words = captions(el), rest = boxes.map((b) => b.style.cssText), n = boxes.length, small = onPhone(), pad = small ? 4 : 10;
  let p = 0, found = -1;
  atEnd(() => { boxes.forEach((b, i) => { b.style.cssText = rest[i]!; b.dataset.on = ''; }); finder.style.cssText = ''; counter.style.opacity = ''; count.textContent = String(n); });
  sweep('goods', 2.8, 0.5);
  /** From the first thing to the last, with a stop at each. The first and the last part belong to the words. */
  const place = () => {
    const home = scene.getBoundingClientRect(), k = part(p, 0.16, 0.8) * n, i = Math.min(n - 1, Math.floor(k)), f = k >= n ? 1 : k - i;
    // The stage says where the things are on the screen. That is only true while the scene is on it, not after a jump to the end of the page.
    if (!seen[i] || home.bottom <= 0 || home.top >= innerHeight) return;
    const wide = { x: home.left + home.width * 0.05, y: home.top + home.height * 0.42, w: home.width * 0.72, h: home.height * 0.5 }, roomy = (b: typeof wide) => ({ x: b.x - b.w * 0.22 - pad * 2, y: b.y - b.h * 0.2 - pad * 2, w: b.w * 1.44 + pad * 4, h: b.h * 1.4 + pad * 4 });
    const from = i ? roomy(seen[i - 1]!) : wide, to = roomy(seen[i]!), go = soft(part(f, 0, 0.6)), m = (a: number, b: number) => mix(a, b, go);
    // At the end the frame opens to the whole scene and lets go.
    const out = soft(part(p, 0.8, 0.88)), set = (s: HTMLElement, x: number, y: number, w: number, h: number) => { s.style.transform = `translate(${(x - home.left).toFixed(1)}px, ${(y - home.top).toFixed(1)}px)`; s.style.width = `${w.toFixed(1)}px`; s.style.height = `${h.toFixed(1)}px`; };
    const x = m(from.x, to.x), y = m(from.y, to.y), w = m(from.w, to.w), h = m(from.h, to.h);
    set(finder, mix(x, wide.x, out), mix(y, wide.y, out), mix(w, wide.w, out), mix(h, wide.h, out));
    finder.style.opacity = (soft(part(p, 0.12, 0.18)) * (1 - out)).toFixed(3);
    boxes.forEach((b, j) => {
      const on = j < i || (j === i && f > 0.6) || k >= n, s = seen[j]!;
      b.toggleAttribute('data-on', on);
      if (!on) return;
      // It closes from the frame down to the thing, a little too far, and rests.
      const c = j < i ? 1 : settle(part(f, 0.6, 1)), g = (1 - c) * 0.24 * s.w + pad, q = (1 - c) * 0.24 * s.h + pad;
      set(b, s.x - g, s.y - q, s.w + g * 2, s.h + q * 2);
      b.style.opacity = Math.min(1, c * 1.6).toFixed(2);
    });
    const now = Math.min(n, i + (f > 0.6 ? 1 : 0)) * (p > 0.15 ? 1 : 0);
    if (now !== found) { if (now > found && found >= 0) { if (now === n) cue('zyren', 'proud'); else if (now % 3 === 1) cue('zyren', 'nod'); } found = now; count.textContent = String(now); direct('goods', { step: now }); }
  };
  boxes.forEach((b) => { b.style.left = '0'; b.style.top = '0'; });
  scrub(el, (v) => {
    p = v;
    words(p < 0.13 ? 0 : p < 0.82 ? 1 : 2);
    counter.style.opacity = soft(part(p, 0.13, 0.18)).toFixed(3);
    direct('goods', { yaw: mix(-13, 11, soft(p)) });
    place();
  });
  // The camera around them never stands quite still, so the boxes follow each frame.
  alive(el, place);
}

export function edges(el: HTMLElement) {
  const strokes = all<SVGGElement>(el, '[data-stroke]').map((g) => ({ g, d: Object.fromEntries(Object.entries(g.dataset).map(([k, v]) => [k, Number(v)])) as Record<'x' | 'y' | 'a' | 'dx' | 'dy' | 'da' | 'wait', number>, rest: g.getAttribute('transform')! })), lock = el.querySelector<SVGRectElement>('.lock')!, name = el.querySelector<HTMLElement>('.name')!;
  let p = 0, t = 0;
  atEnd(() => { strokes.forEach((s) => { s.g.setAttribute('transform', s.rest); s.g.style.opacity = ''; }); lock.style.cssText = ''; name.style.cssText = ''; });
  const draw = () => {
    for (const { g, d } of strokes) {
      const k = soft(part(p, 0.08 + d.wait * 0.3, 0.42 + d.wait * 0.3)), loose = 1 - k, x = mix(d.dx + Math.sin(t * 0.5 + d.da) * 12, d.x, k), y = mix(d.dy + Math.cos(t * 0.4 + d.da) * 12, d.y, k);
      g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(d.a + loose * (d.da + Math.sin(t * 0.3 + d.x) * 20)).toFixed(1)})`);
      g.style.opacity = (mix(0.3, 1, k) * Math.min(1, 0.25 + p * 8)).toFixed(2);
    }
  };
  scrub(el, (v) => {
    p = v;
    draw();
    const k = settle(part(p, 0.76, 0.92));
    lock.style.opacity = Math.min(1, k * 1.5).toFixed(2);
    lock.style.transformOrigin = '300px 273px';
    lock.style.transform = k >= 1 ? '' : `scale(${mix(1.3, 1, k).toFixed(3)})`;
    show(name, soft(part(p, 0.86, 0.95)), 8);
  });
  alive(el, (_t, dt) => { t += dt; if (p < 0.75) draw(); });
}

/* ---------- Guardian ---------- */

export function cover(el: HTMLElement) {
  sweep('veil', 3, 0.8);
  let lit = false;
  steps(el, (f) => {
    direct('veil', { yaw: mix(-30, 75, soft(f)), light: mix(0.35, 1, soft(part(f, 0.5, 1))) });
    const now = f > 0.6;
    if (now !== lit) { lit = now; if (now) sweep('veil', 3); }
  });
}

/* ---------- Auraflow ---------- */

export function flow(el: HTMLElement) {
  const lines = all<SVGPathElement>(el, '.stream path'), bits = all<SVGRectElement>(el, '.bit'), twinTag = el.querySelector<HTMLElement>('.tag--twin')!, words = captions(el);
  const owner = el;
  let p = 0, said = -1;
  atEnd(() => { lines.forEach((l) => { trace(l, 1); l.style.opacity = ''; }); bits.forEach((b) => b.setAttribute('opacity', '0')); twinTag.style.cssText = ''; });
  sweep('motor', 2.4, 0.6);
  lend(el, ['ayam'], () => { said = -1; });
  scrub(el, (v) => {
    p = v;
    const built = soft(part(p, 0.2, 0.6));
    words(p < 0.13 ? 0 : p < 0.68 ? 1 : 2);
    lines.forEach((l, i) => { trace(l, soft(part(p, 0.12 + i * 0.025, 0.24 + i * 0.025))); l.style.opacity = p < 0.12 ? '0' : mix(0.85, 0.35, soft(part(p, 0.62, 0.72))).toFixed(2); });
    direct('twin', { scan: built, yaw: mix(-44, -24, soft(p)) });
    direct('motor', { yaw: mix(-44, -24, soft(p)) });
    twinTag.style.opacity = soft(part(p, 0.24, 0.36)).toFixed(2);
    // He follows the readings: first the machine, then the air above him, then the copy.
    const now = p < 0.2 ? 0 : p < 0.42 ? 1 : p < 0.68 ? 2 : 3;
    if (now !== said) { said = now; direct('ayam', [{ look: '#machine', yaw: -30, pose: 'stand' }, { look: '.stream', yaw: 0, pose: 'read' }, { look: '#twin', yaw: 34, pose: 'stand' }, { look: '#twin', yaw: 24, pose: 'read' }][now] as Direction, owner); if (now === 3) cue('ayam', 'nod'); }
  });
  // Readings never travel in step.
  alive(el, (t) => {
    const strong = part(p, 0.18, 0.24) * (1 - 0.55 * part(p, 0.62, 0.72));
    bits.forEach((b, i) => { const line = lines[i % 3]!, k = (t * (0.3 + (i % 3) * 0.05) + i / bits.length + Math.sin(i * 2.4) * 0.05) % 1; if (strong < 0.01) { b.setAttribute('opacity', '0'); return; } const at = along(line, k); b.setAttribute('transform', `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`); b.setAttribute('opacity', (strong * Math.min(1, k * 8, (1 - k) * 8)).toFixed(2)); });
  });
}

/* ---------- Ayam ---------- */

export function turntable(el: HTMLElement) {
  const wheel = el.querySelector<SVGGElement>('[data-wheel]')!;
  const owner = el.closest('.shot')!;
  let turn = 0;
  atEnd(() => { wheel.style.transform = ''; });
  lend(owner, ['ayam'], () => {});
  steps(el, (f) => {
    // One full turn from heading to heading. He faces you while you read, and his face changes behind his back.
    const i = Math.floor(f), k = part(f - i, 0.16, 0.84);
    turn = 360 * (i + soft(k));
    direct('ayam', { spin: turn, yaw: -12 }, owner);
  });
  alive(el.closest('.shot')!, () => { wheel.style.transform = `rotate(${turn.toFixed(1)}deg)`; });
}

/* ---------- Zyren ---------- */

export function walk(el: HTMLElement) {
  const world = el.querySelector<HTMLElement>('[data-world]')!, points = all(el, '.points li'), way = el.querySelector<SVGPathElement>('[data-way]')!, out = all<SVGPathElement>(el, '[data-branch]'), back = all<SVGPathElement>(el, '[data-back]'), options = all(el, '.options li'), at = points.map((li) => parseFloat(li.style.left) / 100), small = onPhone();
  let goal = -1;
  atEnd(() => { world.style.transform = ''; points.forEach((li) => { li.dataset.lit = ''; }); [way, ...out, ...back].forEach((l) => { trace(l, 1); l.style.opacity = ''; }); options.forEach((o) => { o.style.cssText = o.style.cssText.replace(/(opacity|transform|background|color)[^;]*;?/g, ''); }); });
  lend(el, ['zyren'], () => { goal = -1; });
  scrub(el, (p) => {
    const k = part(p, 0.05, 0.95) * 5, i = Math.min(4, Math.floor(k)), f = Math.min(1, k - i), x = mix(at[i]!, at[i + 1]!, soft(part(f, 0.12, 0.78)));
    trace(way, (x - at[0]!) / (at[5]! - at[0]!));
    if (small) world.style.transform = `translateX(${(-Math.min(world.offsetWidth - innerWidth + 24, Math.max(0, x * world.offsetWidth - innerWidth * 0.62))).toFixed(1)}px)`;
    points.forEach((li, n) => li.toggleAttribute('data-lit', k > n - 0.24));
    // From the third point three options open. Two of them fade before she has reached the next one.
    const fan = soft(part(k, 2, 2.5)), choose = soft(part(k, 2.62, 3));
    options.forEach((o, n) => {
      const mine = o.hasAttribute('data-chosen'), there = soft(part(k, 2.28 + n * 0.07, 2.52 + n * 0.07));
      trace(out[n]!, fan);
      trace(back[n]!, mine ? choose : 0);
      out[n]!.style.opacity = mine || k < 2.62 ? '' : mix(1, 0.25, choose).toFixed(2);
      o.style.opacity = (there * (mine ? 1 : mix(1, 0.35, choose))).toFixed(2);
      o.style.background = mine && choose < 0.5 ? 'rgb(0 0 0 / 0.75)' : '';
      o.style.color = mine && choose < 0.5 ? 'var(--white)' : '';
    });
    // She sets off a little after the light, and she never steps on the last point: that one is yours.
    const next = k > 4.45 ? 5 : Math.min(4, Math.floor(k + 0.62));
    if (next !== goal) {
      goal = next;
      direct('zyren', next === 5 ? { to: '#walk-4', look: 'cursor', open: 0.6, yaw: 20, pose: undefined } : { to: `#walk-${next}`, look: next === 2 ? '.options' : `#walk-${Math.min(5, next + 1)}`, open: next === 4 ? 0.6 : 0, yaw: 24, pose: next === 1 || next === 3 ? 'check' : undefined }, el);
      if (next === 5) cue('zyren', 'nod');
    }
  });
}

/* ---------- all six ---------- */

export function arrivals(el: HTMLElement) {
  const box = el.querySelector<HTMLElement>('.plates')!, cone = el.querySelector<HTMLElement>('.cone')!, words = captions(el), small = onPhone();
  const plates = all(box, 'li').map((li) => ({ li, lines: all<SVGPathElement>(li, '.trace'), beam: li.querySelector<HTMLElement>('.sweep')!, dx: 0, dy: 0 })), n = plates.length;
  /** What the two think of each one. The names are in src/data/expressions.ts. */
  const react: { ayam: string; zyren: string }[] = [{ ayam: 'hop', zyren: 'pleased' }, { ayam: 'happy', zyren: 'flare' }, { ayam: 'excited', zyren: 'nod' }, { ayam: 'surprised', zyren: 'pleased' }, { ayam: 'puzzled', zyren: 'thinking' }, { ayam: 'spin', zyren: 'proud' }];
  let front = -2, big = 1.5;
  const measure = () => {
    // Where each panel would stand if it were in the middle, a little higher than the row.
    const w = box.clientWidth, h = box.clientHeight;
    big = small ? 1.9 : Math.min(1.5, (innerHeight * 0.62) / plates[0]!.li.offsetHeight);
    for (const q of plates) { q.dx = w / 2 - (q.li.offsetLeft + q.li.offsetWidth / 2); q.dy = h / 2 - (q.li.offsetTop + q.li.offsetHeight / 2) - innerHeight * (small ? 0 : 0.02); }
  };
  measure();
  ScrollTrigger.addEventListener('refreshInit', measure);
  atEnd(() => { ScrollTrigger.removeEventListener('refreshInit', measure); plates.forEach((q) => { q.li.style.cssText = ''; q.li.dataset.lit = ''; delete q.li.dataset.front; q.beam.style.removeProperty('--sweep'); q.lines.forEach((l) => { l.style.strokeDashoffset = ''; }); }); cone.style.opacity = ''; });
  lend(el, ['ayam', 'zyren'], () => { front = -2; });
  scrub(el, (p) => {
    const k = part(p, 0.02, 0.9) * n;
    let now = -1, light = 0;
    plates.forEach((q, i) => {
      const t = k - i, come = settle(part(t, 0.02, 0.44)), go = i === n - 1 && k >= n ? 1 : soft(part(t, 0.68, 0.98)), lit = t > 0.36;
      // Out of the dark and turned away, then into the light, and then to its place, leaning a little toward the middle.
      const s = mix(mix(0.42, big, come), 1, go), side = small ? 0 : (i - (n - 1) / 2) / ((n - 1) / 2), turn = mix(mix(-82, 0, come), side * -13, go);
      q.li.style.visibility = t <= 0.02 ? 'hidden' : '';
      q.li.style.opacity = Math.min(1, come * 1.4).toFixed(3);
      q.li.style.zIndex = t > 0 && t < 1 ? '2' : '1';
      q.li.style.transform = go >= 1 && small ? '' : `translate3d(${(q.dx * (1 - go)).toFixed(1)}px, ${(q.dy * (1 - go)).toFixed(1)}px, ${((1 - come) * -500).toFixed(0)}px) rotateY(${turn.toFixed(2)}deg) scale(${s.toFixed(3)})`;
      q.li.toggleAttribute('data-lit', lit);
      q.li.toggleAttribute('data-front', lit && t < 0.8);
      q.beam.style.setProperty('--sweep', part(t, 0.38, 0.72).toFixed(3));
      q.lines.forEach((l, j) => { l.style.strokeDashoffset = (1 - soft(part(t, 0.26 + j * 0.035, 0.52 + j * 0.035))).toFixed(3); });
      if (lit && t < 1) now = i;
      if (t > 0 && t < 1) light = Math.max(light, soft(part(t, 0.2, 0.42)) * (1 - soft(part(t, 0.72, 0.95))));
    });
    cone.style.opacity = light.toFixed(3);
    words(k >= n - 0.02 ? 1 : 0);
    if (now !== front) {
      const forward = now > front && front > -2;
      front = now;
      const look = now >= 0 ? `.plates li:nth-child(${now + 1})` : 'cursor';
      direct('ayam', { look, yaw: 34 }, el);
      direct('zyren', { look, yaw: -30, open: now === 1 ? 0.6 : 0 }, el);
      if (now >= 0 && forward) { cue('ayam', react[now]!.ayam); cue('zyren', react[now]!.zyren); }
    }
  });
}
