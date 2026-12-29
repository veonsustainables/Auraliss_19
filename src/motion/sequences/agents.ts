/** The Agents page: two circles of light, one who goes close, one who steps back, the hand-off, and what they work with. The characters themselves are in src/data/moments.ts. */
import { all, atEnd, captions, mix, onPhone, part, scrub, settle, soft, together, trace } from './kit';

export function duo(el: HTMLElement) {
  const [a, z] = all(el, '.spot');
  atEnd(() => { a!.style.removeProperty('--on'); z!.style.removeProperty('--on'); });
  together(el.querySelector('.figure--ayam')!, (p) => {
    // The lights go up one after the other, while somebody steps into them.
    a!.style.setProperty('--on', mix(0.45, 1, soft(part(p, 0, 0.3))).toFixed(3));
    z!.style.setProperty('--on', mix(0.45, 1, soft(part(p, 0.12, 0.45))).toFixed(3));
  });
}

export function near(el: HTMLElement) {
  const lights = all<SVGCircleElement>(el, '[data-light]').map((c) => ({ c, x: 50 - Number(c.getAttribute('cx')), y: 50 - Number(c.getAttribute('cy')), far: Number(c.dataset.light) })), odd = el.querySelector<SVGGElement>('[data-odd]')!, ring = odd.querySelector<SVGCircleElement>('.ring')!, dot = odd.querySelector<SVGCircleElement>('.light')!, ox = 50 - Number(dot.getAttribute('cx')), oy = 50 - Number(dot.getAttribute('cy'));
  atEnd(() => { [...lights.map((l) => l.c), odd, ring, dot].forEach((n) => { n.style.cssText = ''; }); });
  together(el.querySelector('.figure')!, (whole) => {
    // First they part, then the wrong one is found.
    const p = whole * 2;
    // From far away one glow. They part as he comes nearer, and the last ones find their places when he stands before them.
    const place = (x: number, y: number, k: number) => `translate(${(x * (1 - k) * 0.82).toFixed(2)}px, ${(y * (1 - k) * 0.82).toFixed(2)}px)`;
    for (const l of lights) { const k = soft(part(p, 0.12 + l.far * 0.2, 0.75 + l.far * 0.25)); l.c.style.transform = `${place(l.x, l.y, k)} scale(${mix(0.55, 1, k).toFixed(3)})`; l.c.style.opacity = mix(0.45, 1, k).toFixed(3); }
    odd.style.transform = place(ox, oy, soft(part(p, 0.2, 0.9)));
    const found = settle(part(p, 1.25, 1.75));
    dot.style.fill = found > 0.3 ? '' : 'var(--turquoise)';
    ring.style.opacity = Math.min(1, found * 1.4).toFixed(3);
    ring.style.transform = `scale(${mix(2.8, 1, found).toFixed(3)})`;
  });
}

export function far(el: HTMLElement) {
  atEnd(() => { el.style.removeProperty('--lit'); el.style.removeProperty('--way'); });
  together(el.querySelector('.figure')!, (p) => {
    el.style.setProperty('--lit', mix(0, 1.25, part(p, 0.08, 0.5)).toFixed(3));
    el.style.setProperty('--way', part(p, 0.56, 0.96).toFixed(3));
  });
}

/** What there is to do leaves Ayam as points of light. Each one arrives beside Zyren as a task card, and she ticks it off. */
export function handoff(el: HTMLElement) {
  const hold = el.querySelector<HTMLElement>('.seq__hold')!, sender = el.querySelector<HTMLElement>('.sender')!, cards = all(el, '.tasks li'), lights = all(el, '.light'), ticks = cards.map((c) => ({ box: c.querySelector<SVGElement>('.tick')!, line: c.querySelector<SVGPathElement>('path')! })), words = captions(el), last = cards.length - 1, small = onPhone();
  /** Where each card's tick stands. Measured while the cards lie flat, because they unfold from there. */
  let places: { x: number; y: number }[] = [];
  const measure = () => { places = cards.map((c, i) => ({ x: c.offsetLeft + c.parentElement!.offsetLeft + ticks[i]!.box.getBoundingClientRect().width / 2 + parseFloat(getComputedStyle(c).paddingLeft), y: c.offsetTop + c.parentElement!.offsetTop + c.offsetHeight / 2 })); };
  measure();
  atEnd(() => { cards.forEach((c, i) => { c.style.cssText = ''; c.dataset.done = ''; ticks[i]!.line.style.cssText = ''; }); lights.forEach((l) => { l.style.cssText = ''; }); });
  together(sender, (p) => {
    if (!places[0]?.y) measure();
    words(p < 0.26 ? 0 : p < 0.48 ? 1 : p < 0.66 ? 2 : p < 0.9 ? 3 : 4);
    const a = { x: sender.offsetLeft + sender.offsetWidth * (small ? 0.5 : 0.72), y: sender.offsetTop + sender.offsetHeight * (small ? 0.12 : 0.42) };
    cards.forEach((card, i) => {
      const go = part(p, 0.47 + i * 0.055, 0.61 + i * 0.055), k = soft(go), b = places[i]!, mid = { x: mix(a.x, b.x, 0.35), y: Math.min(a.y, b.y) - hold.clientHeight * 0.07 };
      const x = (1 - k) ** 2 * a.x + 2 * k * (1 - k) * mid.x + k * k * b.x, y = (1 - k) ** 2 * a.y + 2 * k * (1 - k) * mid.y + k * k * b.y, open = settle(part(p, 0.6 + i * 0.055, 0.69 + i * 0.055));
      const light = lights[i]!;
      light.style.opacity = (Math.min(1, go * 8) * (1 - open)).toFixed(3);
      light.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${mix(1, 1.9, open).toFixed(3)})`;
      // The point unfolds into the card it stands for.
      card.style.opacity = Math.min(1, open * 1.6).toFixed(3);
      card.style.transform = open >= 1 ? '' : `scale(${mix(0.12, 1, open).toFixed(3)}, ${mix(0.5, 1, open).toFixed(3)})`;
      const done = i === last ? part(p, 0.93, 0.99) : part(p, 0.74 + i * 0.055, 0.8 + i * 0.055);
      card.toggleAttribute('data-done', done > 0);
      ticks[i]!.line.style.strokeDashoffset = (1.05 * (1 - soft(done))).toFixed(3);
    });
  });
}

export function reach(el: HTMLElement) {
  const rows = all(el, '.names li'), threads = all<SVGPathElement>(el, '[data-thread]').map((line) => ({ line, i: Number(line.dataset.thread) })), n = rows.length, small = onPhone();
  atEnd(() => { rows.forEach((r) => { r.dataset.lit = ''; r.style.opacity = ''; }); threads.forEach(({ line }) => trace(line, 1)); });
  scrub(el, (p) => {
    const k = part(p, 0, 0.9) * n;
    rows.forEach((r, i) => { r.style.opacity = mix(0.45, 1, soft(part(k, i, i + 0.5))).toFixed(3); r.toggleAttribute('data-lit', k > i + 0.2); });
    if (!small) threads.forEach(({ line, i }) => trace(line, soft(part(k, i, i + 0.95))));
  }, { from: 'top 60%', to: 'bottom 120%' });
}
