/** Six simple waves and the line they make together. The page draws them once, the browser keeps them moving. Made up, not measured. */
export const FAN = [
  { size: 26, turns: 3.1, speed: 0.9 }, { size: 20, turns: 6.2, speed: 1.4 }, { size: 15, turns: 9.4, speed: 1.9 },
  { size: 11, turns: 13.5, speed: 2.4 }, { size: 19, turns: 27, speed: 4.6 }, { size: 8, turns: 19, speed: 3 },
];
const PANE = 0.413, TAU = Math.PI * 2, wave = (i: number, x: number, t: number) => { const f = FAN[i]!; return f.size * Math.sin(x * f.turns * TAU - t * f.speed); };
const path = (y: (x: number) => number, a: number, b: number, n: number) => { let d = ''; for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; d += `${i ? 'L' : 'M'}${(x * 1000).toFixed(1)} ${y(x).toFixed(1)}`; } return d; };
/** The whole tremble, left of the pane. `k` is how much of the last wave has joined in. */
export const joined = (t: number, k: number, n = 260) => path((x) => 200 + FAN.reduce((s, _, i) => s + wave(i, x, t) * (i === 4 ? k : 1), 0) * 0.85, 0, PANE, n);
/** One of the six, right of the pane. `open` from 0 to 1 lets them part. */
export const strand = (i: number, t: number, open: number, n = 220) => path((x) => { const far = Math.min(1, (x - PANE) / 0.26), s = far * far * (3 - 2 * far); return 200 + ((i - 2.5) * 62 * s + wave(i, x, t) * (0.85 + 0.1 * s)) * open + (1 - open) * wave(i, x, t) * 0.85; }, PANE, 1, i === 4 ? n * 1.6 : n);
