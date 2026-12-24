/**
 * What Ayam and Zyren put on: laboratory glasses, sunglasses and Ayam's lab coat. All built from formulas, like the hat.
 * Each piece has a presence of its own, so it gathers out of light by itself. Zyren's coat turns white in figure.ts.
 */
import { Color, DoubleSide, Group, ShaderMaterial, Vector3, type Texture } from 'three';
import { reach } from './gel';
import { part, sheet, skin, sweep, vinyl } from './form';
import { common, type BodyLook, type V3 } from './look';
import { rests } from '../shared/rest';

/** A piece with its own light. `on` goes from 0 to 1. */
export interface Piece { group: Group; look: BodyLook; glint: { value: number } }
const alone = (look: BodyLook): BodyLook => ({ ...look, uGather: { value: 0 } });
/** Shows a piece as far as it and its owner are there. */
export function wear(piece: Piece, on: number, here: number) {
  const k = Math.min(1, Math.max(0, on)) * here;
  piece.look.uGather.value = k;
  piece.group.visible = k > 0.02;
  return piece.group.visible;
}

/** Everything about a pair of glasses, in the units of the head that wears them. */
interface Frame {
  /** Middle of each lens, half its size, and how square it is (2 is round). */
  x: number; y: number; z: number; rx: number; ry: number; square: number;
  /** Outer corners higher, the lower half narrower, and how far each lens turns outward (radians). */
  lift?: number; narrow?: number; wrap: number;
  /** Half the thickness of the frame, across and along the view. */
  thick: [number, number];
  /** Where the arms end: to the side, height, and depth. */
  arm: V3;
  dark?: boolean;
}
export function glasses(look0: BodyLook, env: Texture, f: Frame, small: boolean): Piece {
  const look = alone(look0), group = new Group(), glint = { value: -1 }, n = small ? 40 : 72, ink = f.dark ? '#0b0b0d' : '#23272b';
  const frame = vinyl(look, env, { color: new Color(ink), roughness: f.dark ? 0.22 : 0.34, clearcoat: 1, clearcoatRoughness: 0.08, metalness: f.dark ? 0 : 0.35 }, { own: 0.75, edge: 0.7, warm: 0.4 });
  for (const side of [-1, 1]) {
    const lens = new Group(), rim = (a: number, grow = 0): V3 => {
      const c = Math.cos(a), s = Math.sin(a), e = 2 / f.square, y = Math.sign(s) * Math.abs(s) ** e * (f.ry + grow), x = Math.sign(c) * Math.abs(c) ** e * (f.rx + grow) * (1 - (f.narrow ?? 0) * Math.max(0, -y / f.ry));
      return [x * side, y + (0.5 + (0.5 * x) / f.rx) * Math.max(0, y / f.ry) * (f.lift ?? 0), -0.35 * (x * x) * Math.sin(f.wrap)];
    };
    const ring = Array.from({ length: 48 }, (_, i) => rim((i / 48) * Math.PI * 2));
    lens.add(part(sweep(ring, true, n, 10, () => f.thick, () => new Vector3(0, 0, 1)), frame));
    const glass = skin((u, v) => { const [x, y, z] = rim(u * Math.PI * 2 * side); return [x * v, y * v, z * v * v + f.thick[1] * 0.35 * (1 - v * v)]; }, n, 6, true);
    lens.add(part(glass, lensMaterial(look, glint, f, side)));
    lens.position.set(f.x * side, f.y, f.z);
    lens.rotation.y = f.wrap * side;
    group.add(lens);
    // The arm leaves the outer corner and disappears beside the head.
    const hinge = rim(0.42, f.thick[0] * 0.6), c = Math.cos(f.wrap * side), s = Math.sin(f.wrap * side), from: V3 = [f.x * side + hinge[0] * c + hinge[2] * s, f.y + hinge[1], f.z - hinge[0] * s + hinge[2] * c], to: V3 = [f.arm[0] * side, f.arm[1], f.arm[2]], mid: V3 = [Math.max(Math.abs(from[0]), f.arm[0]) * side * 1.03, from[1], from[2] * 0.62 + to[2] * 0.38];
    group.add(part(sweep([from, mid, to], false, 18, 8, () => [f.thick[0] * (f.dark ? 1.25 : 0.8), f.thick[1] * 0.7], () => new Vector3(0, 1, 0)), frame));
  }
  const inner = f.x - f.rx * Math.cos(f.wrap) - f.thick[0] * 0.2, front = f.z + f.rx * Math.sin(f.wrap), up = f.y + f.ry * (f.dark ? 0.42 : 0.22);
  group.add(part(sweep([[-inner, up, front], [-inner * 0.4, up + f.ry * 0.14, front + f.thick[1] * 0.9], [inner * 0.4, up + f.ry * 0.14, front + f.thick[1] * 0.9], [inner, up, front]], false, 14, 8, () => [f.thick[0] * (f.dark ? 1.2 : 0.8), f.thick[1] * 0.8], () => new Vector3(0, 0, 1)), frame));
  group.visible = false;
  return { group: rests(group), look, glint };
}

/** Clear glass shows only what it reflects. Dark glass hides the eyes. A streak of light can run across both. */
function lensMaterial(look: BodyLook, glint: { value: number }, f: Frame, side: number) {
  return new ShaderMaterial({
    transparent: true, premultipliedAlpha: true, depthWrite: !!f.dark, side: DoubleSide, uniforms: { ...look, uGlint: glint },
    vertexShader: 'varying vec3 vRest, vPlace, vN, vV; void main() { vRest = position; vec4 w = modelMatrix * vec4(position, 1.0), v = viewMatrix * w; vPlace = w.xyz; vN = normalMatrix * normal; vV = -v.xyz; gl_Position = projectionMatrix * v; }',
    fragmentShader: /* glsl */ `
      precision highp float; varying vec3 vRest, vPlace, vN, vV; uniform float uGlint; ${common}
      void main() {
        vec2 p = vRest.xy / vec2(${f.rx.toFixed(4)}, ${f.ry.toFixed(4)}); float lean = p.x + p.y * 0.55 + ${(side * 0.12).toFixed(2)};
        float turned = dot(normalize(vN), normalize(vV)); float edge = pow(1.0 - abs(turned), 2.0);
        // Two window streaks that stay where the room is, so they slide when the head turns.
        float s = lean - normalize(vN).x * 2.4, streak = smoothstep(0.1, 0.16, s) * smoothstep(0.52, 0.46, s) + 0.6 * smoothstep(0.62, 0.66, s) * smoothstep(0.76, 0.72, s);
        float g = lean * 0.5 - uGlint, run = exp(-g * g * 40.0) * step(-0.99, uGlint);
        ${f.dark
          ? `vec3 c = mix(vec3(0.012, 0.013, 0.016), vec3(0.055, 0.062, 0.07), smoothstep(0.2, -1.0, p.y)) + vec3(0.16, 0.18, 0.2) * streak * smoothstep(-0.7, 0.6, p.y) + vec3(0.9, 0.97, 1.0) * run * 0.9 + vec3(0.1, 0.35, 0.33) * edge * uRim * 0.4; float a = mix(1.0, 0.985, smoothstep(-0.2, -1.0, p.y));`
          : 'vec3 c = vec3(0.92, 0.98, 1.0) * (streak * 0.12 + 0.03 + edge * 0.2 + run * 0.5); float a = streak * 0.05 + 0.02;'}
        gl_FragColor = vec4(c * clamp(uKey, 0.4, 1.1), a) * remains(vPlace);
      }`,
  });
}

/** Ayam's lab coat: white cloth around the lower half of the drop, open at the front, with a collar that folds over and a pen in the pocket. */
export function labCoat(look0: BodyLook, env: Texture, small: boolean): Piece {
  const look = alone(look0), group = new Group(), nu = small ? 72 : 128;
  const cloth = vinyl(look, env, { color: new Color('#d9dcdb'), roughness: 0.72, side: DoubleSide }, { edge: 0.18, warm: 0.3, own: 0.86, glow: 'glow += tint * (0.06 + 0.1 * pow(1.0 - facing, 3.0));' });
  const LOW = -0.84, soft = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  /** Half the opening at a height, and how high the cloth reaches at an angle from the front. */
  const gap = (v: number) => 0.045 + 0.52 * soft(0.3, 1, v) ** 1.25, top = (a: number) => -0.34 + 0.5 * soft(0.55, 2.4, a);
  /** The skin of the drop at an angle and height, a little outside. */
  const on = (a: number, y: number, off: number): V3 => {
    // The outline is given by direction, so look for the direction that has this height.
    let s = y / 0.95;
    for (let i = 0; i < 6; i++) s = y / reach(s);
    const r = reach(s) * Math.sqrt(Math.max(0, 1 - s * s)) + off;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  const place = (a: number, v: number, off: number): V3 => {
    const from = Math.min(a, Math.PI * 2 - a), y = LOW + (top(from) - LOW) * v, fold = 0.013 * Math.sin(from * 7 + 1) * Math.max(0, 1 - v) ** 1.5;
    return on(a, y, off + 0.085 * Math.max(0, 1 - v) ** 2.2 + fold);
  };
  group.add(part(sheet((u, v) => { const g = gap(v); return place(g + u * (Math.PI * 2 - 2 * g), v, 0.03); }, nu, small ? 14 : 24, 0.02), cloth));
  // Two lapels along the opening, with a point near the top, and a collar that stands up behind and folds over.
  const lapel = (side: number) => (u: number, v: number): V3 => {
    const k = 0.2 + u * 0.76, w = 0.05 + 0.4 * (soft(0, 0.72, u) - 0.62 * soft(0.72, 1, u)), g = gap(k) - 0.012 + (side < 0 ? 1 - v : v) * w, out = side < 0 ? 1 - v : v;
    return place(side < 0 ? Math.PI * 2 - g : g, k + 0.05 * out * soft(0.4, 0.8, u), 0.055 + 0.02 * Math.sin(out * Math.PI));
  };
  for (const side of [1, -1]) group.add(part(sheet(lapel(side), 26, 8, 0.016), cloth));
  const collar = (u: number, v: number): V3 => {
    const g = 0.6, a = g + u * (Math.PI * 2 - 2 * g), end = soft(0, 0.12, Math.min(u, 1 - u)), h = 0.035 + 0.045 * end, turn = v * Math.PI;
    // Up, over the edge, and down again on the outside.
    const down = v < 0.35 ? (v / 0.35) * h : h - ((v - 0.35) / 0.65) * (h + 0.05 + 0.1 * end), off = v < 0.35 ? 0.034 : 0.036 + 0.034 * Math.sin(Math.min(1, (v - 0.35) / 0.3) * Math.PI * 0.5) + 0.012 * Math.sin(turn);
    const from = Math.min(a, Math.PI * 2 - a);
    return on(a, top(from) + down, off);
  };
  group.add(part(sheet(collar, nu, 14, 0.014), cloth));
  // A pocket with a turquoise pen.
  const pocket = (u: number, v: number): V3 => place(1.02 + (u - 0.5) * 0.36, 0.3 + v * 0.42 - 0.03 * Math.sin(u * Math.PI) * (1 - v), 0.056 - 0.012 * Math.abs(u - 0.5) * 2);
  group.add(part(sheet(pocket, 12, 6, 0.014), cloth));
  const pen = vinyl(look, env, { color: new Color('#2cddcb'), roughness: 0.3, clearcoat: 1 }, { own: 0.7 });
  const at = (y: number) => on(0.96, y, 0.083);
  group.add(part(sweep([at(-0.56), at(-0.48), at(-0.41)], false, 8, 8, (k) => [0.017 * (k > 0.93 ? 0.6 : 1), 0.017 * (k > 0.93 ? 0.6 : 1)], () => new Vector3(1, 0, 0)), pen));
  // Two buttons beside the opening.
  const button = vinyl(look, env, { color: new Color('#3a4146'), roughness: 0.4, clearcoat: 1 }, { own: 0.8 });
  for (const y of [-0.62, -0.74]) { const c = on(0.17, y, y < -0.7 ? 0.085 : 0.062); group.add(part(skin((u, v) => { const a = u * Math.PI * 2, r = 0.024 * Math.sin(v * Math.PI * 0.5); return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + 0.012 * Math.cos(v * Math.PI * 0.5)]; }, 16, 5, true), button)); }
  group.visible = false;
  return { group: rests(group), look, glint: { value: -1 } };
}
