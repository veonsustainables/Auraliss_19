/** Eight wires between two rows of terminals. `order` 0 is how it grew, 1 is how it should be. Used by the page and by the script. */
export const WIRES = 8;
const wrong = [5, 2, 7, 0, 6, 3, 1, 4];
export function wire(i: number, order: number, n = 56) {
  const loose = 1 - order, slot = (k: number) => ((k + 0.5) / WIRES) * 400, a = slot(i), b = slot(wrong[i]!) * loose + slot(i) * order;
  let d = '';
  for (let s = 0; s <= n; s++) {
    const u = s / n, away = Math.sin(Math.PI * u) ** 0.8 * loose, ease = u * u * (3 - 2 * u);
    // Around in a circle while it runs to the right: that gives real loops and never a sharp corner.
    const turn = u * 6.283 * (1.4 + (i % 3) * 0.45) + i * 1.7, size = 74 + (i % 4) * 22;
    const x = u * 1000 + away * size * Math.sin(turn), run = a + (b - a) * ease, y = run + away * ((200 - run) * 0.5 + size * 0.95 * Math.cos(turn) + 30 * Math.sin(u * 5 + i));
    d += `${s ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}
