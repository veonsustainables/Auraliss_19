/** Ayam's white hard hat, built from a formula: a dome with a raised middle, a ridge over the top, four lugs and a brim with a rolled edge. */
import { BackSide, Color, DoubleSide, Group, Vector3, type Texture } from 'three';
import { dress, part, skin, vinyl } from './form';
import type { BodyLook, V3 } from './look';

const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const A = 0.885, B = 0.985, C = 0.95;
/** How far the shell is raised at a point of the plain dome. */
function raised(x: number, y: number, z: number) {
  const ax = Math.abs(x), front = Math.abs(z);
  // The middle panel is as wide as the ridges at the top and sweeps out to the sides above the brim.
  const line = (v: number) => 0.345 + 0.62 * Math.pow(Math.max(0, 1 - (v - 0.2) / 0.36), 3.2), slope = (line(y + 0.01) - line(y - 0.01)) / 0.02;
  let h = 0.024 * (1 - step(-0.026, 0.026, (ax - line(y)) / Math.sqrt(1 + slope * slope)));
  h += 0.058 * (1 - step(0.095, 0.128, ax)) * step(0.74, 0.84, y);
  // Lugs for the band, two in front, two behind and one at each side.
  const lug = (cx: number, half: number, low: number, high: number, v: number) => step(cx - half - 0.018, cx - half + 0.012, v) * (1 - step(cx + half - 0.012, cx + half + 0.018, v)) * step(low, low + 0.03, y) * (1 - step(high - 0.03, high, y));
  h += 0.035 * lug(0.665, 0.085, 0.02, 0.17, ax) * step(0.2, 0.3, front);
  h += 0.05 * lug(0, 0.12, -0.02, 0.1, z) * step(0.7, 0.8, ax);
  return h;
}

export function hardHat(look: BodyLook, env: Texture, small: boolean) {
  const hat = new Group(), way = new Vector3();
  const white = vinyl(look, env, { color: new Color('#dfe1e0'), roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.09, side: DoubleSide }, { edge: 0.1, warm: 0.2, own: 0.86, glow: 'glow += tint * (0.05 + 0.2 * max(0.0, -normal.y) + 0.4 * pow(1.0 - facing, 4.0));' });
  const dome = (u: number, v: number): V3 => {
    const turn = u * Math.PI * 2, up = (v * Math.PI) / 2, c = Math.cos(up);
    const x = Math.sin(turn) * c * A, y = Math.sin(up) * B, z = Math.cos(turn) * c * C, h = raised(x, y, z);
    way.set(x / (A * A), y / (B * B), z / (C * C)).normalize();
    return [x + way.x * h, y + way.y * h, z + way.z * h];
  };
  hat.add(part(skin(dome, small ? 160 : 300, small ? 48 : 96, true, 0.0035), white, true));
  // The brim: out, over the rolled edge, and back in underneath. A little longer at the front.
  const lip = 0.035, section: [number, number][] = [[-0.012, 0.085], [0.002, 0.045], [0.014, 0.018], [0.034, 0.002], [0.054, -0.008]];
  for (let i = 0; i <= 8; i++) { const a = Math.PI * 0.62 - (i / 8) * Math.PI * 1.45; section.push([0.066 + Math.cos(a) * lip, -0.03 + Math.sin(a) * lip * 1.25]); }
  section.push([0.05, -0.03], [0.0, -0.016], [-0.04, 0.0]);
  const n = section.length - 1;
  const brim = (u: number, v: number): V3 => {
    const turn = u * Math.PI * 2, i = Math.min(n - 1, Math.floor(v * n)), f = v * n - i, a = section[i]!, b = section[i + 1]!, out = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, front = Math.max(0, Math.cos(turn)), peak = 1 + 0.75 * front ** 2;
    const s = Math.sin(turn), c = Math.cos(turn);
    return [s * (A + out), y + 0.028 * front ** 3 * Math.max(0, out) * 6, c * (C + out * peak)];
  };
  hat.add(part(skin(brim, small ? 96 : 160, n * 2, true), white));
  // Dark inside.
  const inner = skin((u, v) => { const t = u * Math.PI * 2, up = (v * Math.PI) / 2, c = Math.cos(up); return [Math.sin(t) * c * A * 0.965, Math.sin(up) * B * 0.95 - 0.012, Math.cos(t) * c * C * 0.965]; }, 64, 16, true);
  hat.add(part(dress(inner, () => 0.6), vinyl(look, env, { color: new Color('#3b4145'), roughness: 0.7, side: BackSide }, { edge: 0, warm: 0 })));
  return hat;
}
