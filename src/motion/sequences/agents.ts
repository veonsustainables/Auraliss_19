/** The Agents page: two circles of light, one who goes close, one who steps back, the hand-off, and what they work with. */
import { beats } from '../../lib/beats';
import { cue, direct, type Direction } from '../../stage/score';
import { alive, all, atEnd, captions, lend, mix, onPhone, part, scrub, settle, soft, steps, trace } from './kit';

export function duo(el: HTMLElement) {
  const words = captions(el), [a, z] = all(el, '.spot');
  atEnd(() => { a!.style.removeProperty('--on'); z!.style.removeProperty('--on'); });
  let told = -1;
  lend(el, ['ayam', 'zyren'], () => { told = -1; });
  scrub(el, (p) => {
    words(p < 0.22 ? 0 : 1);
    // The lights go up one after the other, each a moment before somebody steps into it.
    a!.style.setProperty('--on', mix(0.3, 1, soft(part(p, 0.06, 0.24))).toFixed(3));
    z!.style.setProperty('--on', mix(0.3, 1, soft(part(p, 0.14, 0.34))).toFixed(3));
    const now = p < 0.62 ? 0 : 1;
    if (now !== told) { const forward = now > told && told >= 0; told = now; direct('ayam', { look: now ? 'cursor' : 'other' }, el); direct('zyren', { look: now ? 'cursor' : 'other', open: now ? 0.7 : 0 }, el); if (forward) { cue('ayam', 'spin'); cue('zyren', 'flare'); } }
  });
}

export function near(el: HTMLElement) {
  const owner = el.closest('.shot')!, line = el.querySelector<SVGPathElement>('[data-line]')!, odd = el.querySelector<SVGPathElement>('[data-odd]')!, ring = el.querySelector<HTMLElement>('.ring')!, n = onPhone() ? 160 : 260;
  let close = 0, wrong = 0, met = false;
  atEnd(() => { const d = beats(1, 0); line.setAttribute('d', d.line); odd.setAttribute('d', d.odd); [line, odd, ring].forEach((x) => { x.style.cssText = ''; }); });
  lend(owner, ['ayam'], () => { met = false; });
  steps(el, (f) => {
    close = soft(part(f, 0.35, 1.5));
    wrong = soft(part(f, 1.5, 1.85));
    direct('ayam', { zoom: mix(0.72, 1.42, close), look: '.beats', yaw: mix(-24, 2, close), pose: f > 0.6 && f < 1.5 ? 'read' : 'stand' }, owner);
    odd.style.opacity = wrong.toFixed(3);
    const r = settle(part(f, 1.5, 1.9));
    ring.style.opacity = Math.min(1, r * 1.4).toFixed(3);
    ring.style.transform = `scale(${mix(2.6, 1, r).toFixed(3)})`;
    if (f > 1.72 !== met) { met = !met; if (met) cue('ayam', 'surprised'); }
  });
  alive(owner, (t) => { const d = beats(close, t, n); line.setAttribute('d', d.line); if (wrong > 0.01) odd.setAttribute('d', d.odd); });
}

export function far(el: HTMLElement) {
  const owner = el.closest('.shot')!, small = onPhone();
  let done = false;
  atEnd(() => { el.style.removeProperty('--lit'); el.style.removeProperty('--way'); });
  lend(owner, ['zyren'], () => { done = false; });
  steps(el, (f) => {
    const back = soft(part(f, 0.35, 1.35));
    direct('zyren', { zoom: mix(small ? 1.9 : 2.1, 1, back), yaw: mix(-18, 0, back), look: f < 0.6 ? 'cursor' : 'ahead', pose: f > 0.9 && f < 1.6 ? 'check' : undefined, open: f > 1.75 ? 0.8 : 0 }, owner);
    el.style.setProperty('--lit', mix(0, 1.25, part(f, 0.5, 1.4)).toFixed(3));
    el.style.setProperty('--way', part(f, 1.38, 1.9).toFixed(3));
    if (f > 1.9 !== done) { done = !done; if (done) cue('zyren', 'nod'); }
  });
}

export function handoff(el: HTMLElement) {
  const q = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!, hold = q('.seq__hold'), machine = q('.machine'), taker = q('.taker'), giver = q('.giver'), baton = q('.baton'), orb = q('.orb'), tags = all(el, '.tag b'), trail = q<SVGPathElement>('[data-trail]'), wave = q<SVGPathElement>('[data-wave]'), ring = q('.call'), verdict = q('[data-verdict]'), rest = wave.getAttribute('d')!, words = captions(el), small = onPhone();
  let p = 0, scene = -1, wide = tags.map((t) => t.offsetWidth);
  atEnd(() => { [baton, orb, ring, verdict, trail, ...tags].forEach((n) => { n.style.cssText = ''; }); trail.removeAttribute('d'); wave.setAttribute('d', rest); delete verdict.dataset.open; });
  lend(el, ['ayam', 'zyren'], () => { scene = -1; });
  document.fonts?.ready.then(() => { wide = tags.map((t) => t.offsetWidth); });
  /** The four places the signal comes to: the sensor, above Ayam, Zyren's hand, and the card. */
  const places = () => {
    const o = hold.getBoundingClientRect(), at = (n: HTMLElement, x: number, y: number) => { const r = n.getBoundingClientRect(); return { x: r.left - o.left + r.width * x, y: r.top - o.top + r.height * y }; };
    const m = machine.getBoundingClientRect();
    return [{ x: m.left - o.left + m.width * 0.34, y: m.bottom - o.top - m.width * 0.43 }, at(taker, 0.5, -0.24), small ? at(giver, 0.16, -0.1) : at(giver, -0.2, 0.26), at(verdict, small ? 0.5 : 0.2, small ? 0.8 : 0.7)];
  };
  scrub(el, (v) => {
    p = v;
    const s = places(), sensor = s[0]!, born = settle(part(p, 0.1, 0.17));
    s[0] = { x: sensor.x, y: sensor.y - born * (small ? 34 : 74) };
    const legs = [part(p, 0.17, 0.3), part(p, 0.42, 0.57), part(p, 0.63, 0.7)], i = p < 0.36 ? 0 : p < 0.6 ? 1 : 2, a = s[i]!, b = s[i + 1]!, k = soft(legs[i]!), lift = [0.5, small ? 0.75 : 0.42, 0.25][i]! * Math.abs(b.x - a.x);
    // Thrown, not carried: a curve through the air, with a trail of light behind it.
    const mid = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - lift }, on = (t: number) => ({ x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * mid.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * mid.y + t * t * b.y }), here = on(k), c = { x: mix(a.x, mid.x, k), y: mix(a.y, mid.y, k) };
    const gone = soft(part(p, 0.68, 0.73));
    baton.style.transform = `translate(${here.x.toFixed(1)}px, ${here.y.toFixed(1)}px)`;
    baton.style.opacity = (Math.min(1, born * 1.5) * (1 - gone)).toFixed(3);
    orb.style.transform = `scale(${(born * mix(1, 1.7, gone)).toFixed(3)}) rotate(${(Math.sin(k * Math.PI) * (i === 1 ? 14 : 9)).toFixed(1)}deg)`;
    trail.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${here.x.toFixed(1)} ${here.y.toFixed(1)}`);
    trail.style.opacity = (Math.min(1, k * 5) * (1 - soft(part(p, [0.32, 0.6, 0.7][i]!, [0.36, 0.64, 0.74][i]!)))).toFixed(3);
    const known = soft(part(p, 0.36, 0.41));
    // Near the edge of a phone the label stays on the screen.
    tags.forEach((t, j) => { const half = wide[j]! / 2 + 4; t.style.transform = `translateX(${(Math.min(hold.clientWidth - half, Math.max(half, here.x)) - here.x).toFixed(1)}px)`; });
    tags[0]!.style.opacity = (soft(part(p, 0.13, 0.17)) * (1 - known)).toFixed(3);
    tags[1]!.style.opacity = (known * (1 - soft(part(p, 0.6, 0.64)))).toFixed(3);
    ring.style.transform = `translate(${sensor.x.toFixed(1)}px, ${sensor.y.toFixed(1)}px)`;
    ring.style.opacity = (soft(part(p, 0.02, 0.08)) * (1 - soft(part(p, 0.2, 0.28)))).toFixed(3);
    const open = settle(part(p, 0.68, 0.79));
    verdict.style.opacity = Math.min(1, open * 1.5).toFixed(3);
    verdict.style.transform = open >= 1 ? '' : `scale(${mix(0.3, 1, open).toFixed(3)}, ${mix(0.08, 1, part(open, 0.35, 1)).toFixed(3)})`;
    verdict.toggleAttribute('data-open', p < 0.92);
    const now = p < 0.17 ? 0 : p < 0.4 ? 1 : p < 0.6 ? 2 : p < 0.84 ? 3 : 4;
    if (now !== scene) {
      const forward = now > scene && scene >= 0;
      scene = now;
      words(now);
      direct('ayam', ([{ look: '#hand-machine', yaw: -30, pose: 'stand' }, { look: '.baton', yaw: -8, pose: 'read' }, { look: '.baton', yaw: 26, pose: 'point' }, { look: 'other', yaw: 32, pose: 'stand' }, { look: 'cursor', yaw: 14, pose: 'stand' }] as Direction[])[now]!, el);
      direct('zyren', ([{ look: 'other', yaw: -22, open: 0 }, { look: 'other', yaw: -26, open: 0 }, { look: '.baton', yaw: -30, open: 0.5 }, { look: '.verdict', yaw: 16, open: 0.6, pose: 'point' }, { look: 'cursor', yaw: 0, open: 0.3, pose: undefined }] as Direction[])[now]!, el);
      if (forward) { if (now === 2) cue('ayam', 'spin'); if (now === 3) { cue('ayam', 'hop'); cue('zyren', 'nod'); } if (now === 4) { cue('ayam', 'happy'); cue('zyren', 'pleased'); } }
    }
  });
  alive(el, (t) => { if (p < 0.1 || p > 0.74) return; let d = ''; for (let i = 0; i <= 28; i++) { const x = i / 28, y = 12 + Math.sin(x * 21 - t * 9) * 8 * Math.sin(Math.PI * x) * (0.5 + 0.5 * Math.sin(x * 7 + t * 3)); d += `${i ? 'L' : 'M'}${(2 + x * 56).toFixed(1)} ${y.toFixed(1)}`; } wave.setAttribute('d', d); });
}

export function reach(el: HTMLElement) {
  const rows = all(el, '.names li'), threads = all<SVGPathElement>(el, '[data-thread]').map((line) => ({ line, i: Number(line.dataset.thread) })), n = rows.length, small = onPhone();
  let lit = -1;
  atEnd(() => { rows.forEach((r) => { r.dataset.lit = ''; r.style.opacity = ''; }); threads.forEach(({ line }) => trace(line, 1)); });
  lend(el, ['ayam', 'zyren'], () => { lit = -1; });
  scrub(el, (p) => {
    const k = part(p, 0.04, 0.9) * n;
    rows.forEach((r, i) => { r.style.opacity = mix(0.28, 1, soft(part(k, i, i + 0.5))).toFixed(3); r.toggleAttribute('data-lit', k > i + 0.2); });
    if (!small) threads.forEach(({ line, i }) => trace(line, soft(part(k, i, i + 0.95))));
    const now = Math.min(n - 1, Math.floor(k));
    if (now !== lit) { lit = now; const look = `.names li:nth-child(${now + 1})`; direct('ayam', { look }, el); direct('zyren', { look }, el); if (k >= n - 0.5) { cue('ayam', 'happy'); cue('zyren', 'nod'); } }
  });
}
