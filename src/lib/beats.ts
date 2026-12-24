/** A pulse seen from far (`near` 0: many small beats) or from close (`near` 1: a few large ones). The beat in the middle is not like the others. */
export function beats(near: number, time: number, n = 260) {
  const count = 15 - near * 10, tall = 26 + near * 62;
  // One beat: a small wave, a spike and a dip. The odd one comes twice and too soon.
  const beat = (u: number, odd: boolean) => 0.14 * Math.exp(-(((u + 0.27) / 0.055) ** 2)) + Math.exp(-((u / 0.032) ** 2)) - 0.34 * Math.exp(-(((u - 0.07) / 0.035) ** 2)) + 0.2 * Math.exp(-(((u - 0.26) / 0.07) ** 2)) + (odd ? 0.62 * Math.exp(-(((u + 0.13) / 0.034) ** 2)) : 0);
  let line = '', odd = '';
  for (let i = 0; i <= n; i++) {
    const x = i / n, t = (x - 0.5) * count, k = Math.round(t), v = beat(t - k, k === 0) + 0.015 * Math.sin(x * 90 + time * 7) * (1 - near), p = `${(x * 1000).toFixed(1)} ${(128 - v * tall).toFixed(1)}`;
    line += (i ? 'L' : 'M') + p;
    if (k === 0 && Math.abs(t) < 0.44) odd += (odd ? 'L' : 'M') + p;
  }
  return { line, odd };
}
