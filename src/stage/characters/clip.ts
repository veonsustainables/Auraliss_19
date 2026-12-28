/**
 * A clip: one performance of a character, recorded once and then shown at any moment of it.
 * The scroll says which moment that is. So the same place on the page always shows the same picture, forwards, backwards and after a jump.
 */
import { clamp } from '../shared/motion';

/** Moments recorded for each second. Between two of them the picture is blended. */
const RATE = 60;

/** Gives every value of a performance its place in a row of numbers. */
export function channels<const T extends readonly string[]>(...names: T) {
  return Object.fromEntries(names.map((n, i) => [n, i])) as Record<T[number], number>;
}

export class Clip {
  private readonly count: number;
  private constructor(readonly seconds: number, private readonly wide: number, private readonly data: Float32Array) { this.count = data.length / wide; }

  /** Plays the performance from beginning to end in equal steps and writes down every value. */
  static record(seconds: number, wide: number, step: (t: number, dt: number, out: Float32Array) => void) {
    const n = Math.ceil(seconds * RATE) + 1, data = new Float32Array(n * wide);
    for (let i = 0; i < n; i++) step(i / RATE, 1 / RATE, data.subarray(i * wide, (i + 1) * wide));
    return new Clip((n - 1) / RATE, wide, data);
  }

  /** Sets the time, like a mixer: every value as it was at that second. */
  setTime(seconds: number, out: Float32Array) {
    const f = clamp(seconds / this.seconds) * (this.count - 1), i = Math.min(this.count - 2, Math.floor(f)), k = f - i, a = i * this.wide, b = a + this.wide, d = this.data;
    for (let j = 0; j < this.wide; j++) out[j] = d[a + j]! + (d[b + j]! - d[a + j]!) * k;
  }
}
