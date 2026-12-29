/**
 * The cloth on Zyren: her coat, her overcoat and the cape are one garment, and her lab coat is the same one in white. All of it hangs on the chains below.
 * Seven chains go around the hem, from her right hip around her back to her left corner. The eighth carries the narrow panel in front of her right leg.
 * Each chain has three joints under a fixed one at the waist. They are pulled along by her body, so they swing with every step, turn and arm, and then settle.
 * The shader in figure.ts moves the points between the joints. Everything is measured in metres.
 */
import { Matrix4, Vector3 } from 'three';
import { clamp } from '../shared/motion';
import type { V3 } from './look';

/** Chains around the cape, and the one of the panel after them. Joints that move, for each chain. */
export const AROUND = 7, CHAINS = AROUND + 1, JOINTS = 3;
/** Height of the fixed joints. */
export const WAIST = 0.76;

/** How far a joint opens with the coat, how much it rises then, how far an elbow takes it along, how far it may ever go, and how fast and how long it swings. */
const OPEN = [0.03, 0.1, 0.19], RISE = [0, 0.02, 0.065], ELBOW = [0.5, 0.36, 0.22], MOST = [0.065, 0.14, 0.23], FAST = [14, 10, 7.6], CALM = [0.36, 0.3, 0.26];

export interface Pull {
  /** 0 to 1: how far the coat is thrown open. */ flare: number;
  /** 0 to 1: moving air. */ wind: number;
  time: number;
  /** Both elbows, seen from the chest. */ elbows: readonly [Vector3, Vector3];
}
const v = new Vector3(), q = new Vector3(), d = new Vector3(), back = new Matrix4();

export class Cloth {
  /** Where each joint is, measured from where it hangs at rest. Seen from the chest. */
  readonly bones = Array.from({ length: CHAINS * JOINTS }, () => new Vector3());
  private readonly at = this.bones.map(() => new Vector3());
  private readonly speed = this.bones.map(() => new Vector3());
  /** For each chain: which way is out, how long it is against a full one, and the length of each link. */
  private readonly ways: { x: number; z: number; full: number; long: number[] }[];

  constructor(/** The fixed joint and the three others, at rest. */ private readonly rest: readonly (readonly V3[])[]) {
    this.ways = rest.map((c) => { const [x, , z] = c[JOINTS]!, l = Math.hypot(x, z) || 1, long = c.slice(1).map((p, j) => Math.hypot(p[0] - c[j]![0], p[1] - c[j]![1], p[2] - c[j]![2])); return { x: x / l, z: z / l, full: clamp(long.reduce((a, b) => a + b) / 0.5), long }; });
  }

  /** Where a joint would come to rest now. Seen from the chest. */
  private goal(c: number, j: number, { flare, wind, time, elbows }: Pull, out: Vector3) {
    const [x, y, z] = this.rest[c]![j + 1]!, w = this.ways[c]!, share = (j + 1) / JOINTS;
    let push = 0;
    for (const e of elbows) { const l = Math.hypot(e.x, e.z) || 1, near = Math.max(0, (e.x * w.x + e.z * w.z) / l) ** 4; push += clamp(l - 0.19, -0.03, 0.16) * near * ELBOW[j]!; }
    const air = Math.sin(time * 1.5 + c * 1.15 - j * 0.9) * (0.004 + 0.016 * wind) * share, side = Math.sin(time * 1.1 + c * 0.7 - j * 0.6) * (0.003 + 0.01 * wind) * share, off = (OPEN[j]! * flare * (c < AROUND ? 1 : 0.5) + push + air) * w.full;
    return out.set(x + w.x * off - w.z * side * w.full, y + RISE[j]! * Math.max(0, flare) * w.full, z + w.z * off + w.x * side * w.full);
  }
  /** Keeps a joint outside her legs and close enough to its place. Seen from the chest. */
  private limit(c: number, j: number, p: Vector3) {
    const r = this.rest[c]![j + 1]!, low = clamp((0.62 - p.y) / 0.6), ex = 0.15 + (p.x < 0 ? 0.2 : 0.13) * low, ez = 0.1 + 0.08 * low, inside = Math.hypot(p.x / ex, p.z / ez), least = Math.min(1, Math.hypot(r[0] / ex, r[2] / ez) * 0.97);
    if (inside < least) { const k = least / Math.max(inside, 0.01); p.x *= k; p.z *= k; }
    d.set(p.x - r[0], p.y - r[1], p.z - r[2]);
    // The short edge at her right hip stays behind the panel.
    const full = this.ways[c]!.full, most = MOST[j]! * (full < 0.35 ? 0.06 : 0.25 + 0.75 * full), l = d.length();
    if (l > most) { d.multiplyScalar(most / l); p.set(r[0] + d.x, r[1] + d.y, r[2] + d.z); }
    p.y = Math.max(p.y, 0.03);
  }

  /** The cloth as it hangs when nothing moves, for pictures. The swinging one is not touched. */
  hang(pull: Pull) { for (let c = 0; c < CHAINS; c++) for (let j = 0; j < JOINTS; j++) { const r = this.rest[c]![j + 1]!; this.goal(c, j, pull, v); this.limit(c, j, v); this.bones[c * JOINTS + j]!.set(v.x - r[0], v.y - r[1], v.z - r[2]); } }

  /** Moves everything on by `dt` seconds. `chest` says where the chest is. `jump`: she is somewhere else than a moment ago, so nothing is dragged along. */
  swing(dt: number, chest: Matrix4, pull: Pull, jump: boolean) {
    back.copy(chest).invert();
    const steps = jump ? 0 : Math.max(1, Math.ceil(dt / 0.0112)), h = dt / Math.max(1, steps);
    for (let c = 0; c < CHAINS; c++) {
      const { long } = this.ways[c]!, chain = this.rest[c]!;
      for (let j = 0; j < JOINTS; j++) {
        const i = c * JOINTS + j, p = this.at[i]!, s = this.speed[i]!;
        this.goal(c, j, pull, q).applyMatrix4(chest);
        if (jump) { p.copy(q); s.set(0, 0, 0); }
        for (let n = 0; n < steps; n++) {
          // Pulled back to its place, and held by the air.
          s.addScaledVector(v.subVectors(q, p), FAST[j]! ** 2 * h).multiplyScalar(Math.max(0, 1 - 2 * CALM[j]! * FAST[j]! * h));
          p.addScaledVector(s, h);
        }
        // A link is never longer or shorter than it is.
        const above = j ? v.copy(this.at[i - 1]!) : v.set(...chain[0]!).applyMatrix4(chest);
        d.subVectors(p, above);
        p.addScaledVector(d, (long[j]! / Math.max(0.001, d.length()) - 1) * 0.6);
        q.copy(p).applyMatrix4(back);
        this.limit(c, j, q);
        const r = chain[j + 1]!;
        this.bones[i]!.set(q.x - r[0], q.y - r[1], q.z - r[2]);
        // What her legs stop, stays stopped.
        q.applyMatrix4(chest);
        if (q.distanceToSquared(p) > 1e-6) { p.copy(q); s.multiplyScalar(0.8); }
      }
    }
    // Neighbours are sewn together: none of them goes its way alone.
    for (let j = 0; j < JOINTS; j++) for (let c = 1; c < AROUND - 1; c++) { const b = this.bones, i = c * JOINTS + j; b[i]!.multiplyScalar(0.7).addScaledVector(b[i - JOINTS]!, 0.15).addScaledVector(b[i + JOINTS]!, 0.15); }
  }
}
