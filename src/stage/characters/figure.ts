/**
 * Zyren's parts, built from the six reference views. Measured in metres: she is 1.58 tall and stands on y = 0, facing z.
 * x above 0 is her left. The coat, the sleeves and the trousers are bent by the shader, so they stay soft when she moves.
 */
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CatmullRomCurve3, Group, Vector2, Vector3, Vector4, type MeshPhysicalMaterialParameters, type Texture } from 'three';
import { AROUND, CHAINS, JOINTS, WAIST } from './cloth';
import { ball, dress, limb, melt, part, sculpt, sheet, skin, soft, sweep, vinyl, type Finish } from './form';
import { glsl, paint, type BodyLook, type V3 } from './look';

export const HEAD = [0, 1.0, -0.03] as const, CHEST = 0.66, SHOULDER = [0.122, 0.885, -0.005] as const, HIP = [0.062, 0.6, 0] as const;
const DARK = '#363539', WHITE = '#c6c3c0', BLACK = '#19181b', CYAN = 'vec3(0.004, 0.55, 0.72)', RIM = 'vec3(0.13, 0.56, 0.74)';

export const zyrenUniforms = () => ({
  /** Her face: eyes and strokes (open, lift, slant, curve), (arc, size, shut) for each side, and the mouth. */
  uInkA: { value: [new Vector4(), new Vector4()] }, uInkB: { value: [new Vector4(), new Vector4()] }, uMouth: { value: new Vector4() }, uMouthOpen: { value: 0 }, uGaze: { value: new Vector2() },
  /** The joints of her clothes (cloth.ts), the seconds and the strength of the ripples in them, and how far each leg pushes from inside. */
  uBone: { value: Array.from({ length: CHAINS * JOINTS }, () => new Vector3()) }, uWave: { value: 0 }, uWind: { value: 0 }, uLegs: { value: new Vector2() },
  /** Her forearms, from the elbow to the finger tips, first the right one. The cloth gives way to them. */
  uArm: { value: Array.from({ length: 4 }, () => new Vector3()) },
  /** How bright the screen in her hands is. */
  uScreen: { value: 0 },
  /** 1: the dark parts of the coat are white, like a lab coat. */
  uLab: { value: 0 },
});
export type ZyrenUniforms = ReturnType<typeof zyrenUniforms>;

/** Three joints of a sleeve or a trouser leg. */
export const limbUniforms = () => ({ uA: { value: new Vector3() }, uB: { value: new Vector3() }, uC: { value: new Vector3() }, uN: { value: new Vector3(0, 0, 1) }, uR: { value: new Vector4(1, 1, 1, 1) }, uF: { value: new Vector2(1, 1) }, /** Where a trouser leg is cut: a point, and 1 + the way the foot points. 0: not at all. */ uHem: { value: new Vector4(0, 0, 0, 0) } });
export type LimbUniforms = ReturnType<typeof limbUniforms>;
const bend = /* glsl */ `
  uniform vec3 uA, uB, uC, uN; uniform vec4 uR, uHem; uniform vec2 uF;
  /** A soft tube through three joints. */
  vec3 shape(vec3 p) {
    float t = clamp(p.y, 0.0, 1.0), s = 1.0 - t; vec3 q = 2.0 * uB - 0.5 * (uA + uC), c = s * s * uA + 2.0 * s * t * q + t * t * uC, d = normalize(2.0 * s * (q - uA) + 2.0 * t * (uC - q));
    vec3 side = normalize(uN - d * dot(uN, d)), up = cross(side, d);
    float r = t < 0.5 ? mix(uR.x, uR.y, smoothstep(0.0, 1.0, t * 2.0)) : mix(uR.y, uR.z, smoothstep(0.0, 1.0, t * 2.0 - 1.0)), over = p.y - t;
    vec3 at = c + (side * p.x * uF.x + up * p.z * uF.y) * r + d * over * r * (over > 0.0 ? uR.w : 0.8);
    // Trousers are cut level with the floor, and a little higher over the toe.
    if (uHem.w > 0.0) {
      vec2 toe = vec2(sin(uHem.w - 1.0), cos(uHem.w - 1.0)), e = at.xz - uHem.xz; float ahead = dot(e, toe), aside = dot(e, vec2(toe.y, -toe.x));
      at.y = mix(at.y, uHem.y + 0.05 * smoothstep(0.02, 0.12, ahead) * smoothstep(0.125, 0.03, abs(aside)), smoothstep(0.78, 1.0, p.y));
    }
    return at;
  }`;

/** The mark on her clothes: a triangle with an open foot. */
const mark = /* glsl */ `
  float tri(vec2 p) { vec2 a = vec2(0.0, 0.62), b = vec2(0.52, -0.42), c = vec2(-0.5, -0.5); vec2 e0 = b - a, e1 = c - b, e2 = a - c, v0 = p - a, v1 = p - b, v2 = p - c;
    vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0), q1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0), q2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0); float s = sign(e0.x * e2.y - e0.y * e2.x);
    vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)), vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))), vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x))); return -sqrt(d.x) * sign(d.y); }
  /** 1 inside the mark. The size is its height. */
  float mark(vec2 p, float size) { p /= size; float d = tri(p), hollow = tri((p - vec2(0.02, -0.06)) / 0.48) * 0.48, foot = length((p - vec2(0.03, -0.52)) / vec2(0.2, 0.17)) - 1.0, w = 0.035; return (1.0 - smoothstep(-w, w, d)) * smoothstep(-w, w, hollow) * smoothstep(-0.12, 0.12, foot); }`;

export interface Figure { /** Turns at the waist. */ upper: Group; /** Inside it, measured from the floor. */ chest: Group; /** Turns at the neck. */ skull: Group; head: Group; arms: LimbUniforms[]; legs: LimbUniforms[]; hands: Group[]; shoes: Group[]; /** Her tablet. It is held in front of the chest. */ tablet: Group; /** Every chain of the clothes at rest: a fixed joint and three others. */ chains: V3[][]; own: ZyrenUniforms; all: Group }

export function buildZyren(look: BodyLook, env: Texture, small: boolean): Figure {
  // Each group turns around its own joint. Inside it everything is measured from the floor.
  const own = zyrenUniforms(), hips = new Group(), upper = new Group(), chest = new Group(), skull = new Group(), head = new Group(), detail = small ? 18 : 30;
  const cloth = (color: string, f: Finish = {}, p: MeshPhysicalMaterialParameters = {}) => vinyl(look, env, { color: paint(color), roughness: 0.58, sheen: 0.3, sheenRoughness: 0.5, sheenColor: paint('#85868c'), ...p }, { own: 0.8, rim: RIM, broad: 1, edge: 0.8, ...f });
  const white = (f: Finish = {}) => cloth(WHITE, { edge: 0.45, warm: 0.3, own: 0.85, broad: 0.22, ...f, glow: `glow += tint * 0.03; ${f.glow ?? ''}` }, { roughness: 0.62, sheen: 0 });

  /* ---------- head ---------- */
  const face = sculpt(melt(0.15, ball(0, 1.222, -0.035, 0.196, 0.176, 0.184), ball(0, 1.108, -0.03, 0.219, 0.102, 0.186)), [0, 1.17, -0.03], detail);
  dress(face, (x, y, z) => { const rim = Math.hypot(x / 0.235, (y - 1.165) / 0.215); return 1 - 0.55 * Math.max(0, Math.min(1, (rim - 0.62) / 0.34)) ** 1.5 * (0.6 + 0.4 * Math.max(0, Math.min(1, (y - 1.03) / 0.1))); });
  const F = 0.205;
  const inked = vinyl(look, env, { color: paint('#dfdbd6'), roughness: 0.5, envMapIntensity: 0.62 }, {
    glow: 'glow += tint * 0.17 * vOpen;',
    own: 0.65, rim: RIM, edge: 0.5, warm: 0.7, uniforms: { uInkA: own.uInkA, uInkB: own.uInkB, uMouth: own.uMouth, uMouthOpen: own.uMouthOpen, uGaze: own.uGaze },
    declare: `uniform vec4 uInkA[2], uInkB[2], uMouth; uniform float uMouthOpen, uPixels; uniform vec2 uGaze;
      /** Ink on her face: returns how much of a point is covered. uGaze is how far the pupils are from the middle. */
      float inkAt(vec2 p, float px) {
        float cover = 0.0;
        for (int i = 0; i < 2; i++) {
          float side = i == 0 ? -1.0 : 1.0; vec4 a = uInkA[i], b = uInkB[i]; float shut = b.z, o = p.x * side - 0.475, k = clamp((o + 0.27) / 0.62, 0.0, 1.0);
          float drop = 0.11 * shut, inner = a.y - 0.035 - a.z, outer = a.y + 0.075, y1 = mix(inner, outer, pow(k, 0.72)) + a.w * 4.0 * k * (1.0 - k) - drop, half1 = mix(0.011, 0.043, smoothstep(0.0, 0.55, k)) * mix(1.0, 0.82, smoothstep(0.75, 1.0, k));
          // A smile or a wink is one arc.
          float w = o / 0.215, y2 = a.y - 0.085 + 0.15 * (1.0 - w * w), arc = max(abs(p.y - y2) / sqrt(1.0 + w * w * 1.9) - mix(0.034, 0.014, smoothstep(0.3, 1.0, abs(w))), abs(w) * 0.215 - 0.215);
          float cut = max(-(o + 0.27), ((o - 0.33) - (p.y - y1) * 1.1) * 0.7), lash = max(abs(p.y - y1) - half1, cut);
          // The pupils are loose: they slide under the lid, and stay between its ends.
          vec2 e = vec2(o - clamp(uGaze.x * side, -0.115, 0.15), p.y - uGaze.y); float r = 0.137 * b.y, deep = max(0.0, 2.0 * a.x * (1.0 - shut)), tall = max(r, a.x * 1.05), mid = mix(inner, outer, 0.55) + a.w - drop;
          float eye = max((length(vec2(e.x / r, (e.y - (mid - deep + tall)) / tall)) - 1.0) * r, p.y - y1);
          float d = min(lash, deep < 0.012 ? 1.0 : eye); d = mix(d, arc, smoothstep(0.35, 0.65, b.x));
          cover = max(cover, 1.0 - smoothstep(-px, px, d));
        }
        return cover;
      }`,
    tint: `
      if (vRest.z > 0.0) {
        vec2 p = (vRest.xy - vec2(0.0, 1.19)) / ${F.toFixed(3)}; float px = 0.9 / (uUnit * uPixels * ${F.toFixed(3)});
        // Pressed into the porcelain: a thin light line under the ink.
        float ink1 = inkAt(p, px), lit = inkAt(p + vec2(0.0, 0.014), px);
        tint = mix(tint, vec3(1.0), 0.5 * clamp(lit - ink1, 0.0, 1.0));
        tint = mix(tint, ${glsl('#26242b')}, ink1);
        vec2 m = p - vec2(uMouth.z, -0.372); float w = uMouth.x * 1.65, k = clamp(m.x / w, -1.0, 1.0), y = uMouth.y * 1.5 * (k * k - 0.5) + uMouth.w * k, line = length(vec2(m.x - k * w, m.y - y)) - 0.0115 * (1.0 - 0.45 * k * k);
        float hole = (length(m / vec2(0.055, 0.075)) - 1.0) * 0.05; line = mix(line, hole, uMouthOpen);
        tint = mix(tint, vec3(1.0), 0.35 * (1.0 - smoothstep(-px, px, line + 0.012)) * (1.0 - uMouthOpen));
        tint = mix(tint, ${glsl('#5a4e4c')}, 1.0 - smoothstep(-px, px, line));
      }`,
  });
  head.add(part(face, inked));
  for (const s of [-1, 1]) head.add(part(sculpt(ball(s * 0.217, 1.108, -0.06, 0.02, 0.036, 0.024), [s * 0.217, 1.108, -0.06], 7), white({ glow: 'glow *= 0.3;', tint: 'tint *= 0.42;' })));

  // The cap is gathered toward the bun, with soft folds.
  const axis = new Vector3(0, 0.79, -0.61), bx = new Vector3(1, 0, 0), bz = new Vector3().crossVectors(axis, bx), d3 = new Vector3();
  const around = (x: number, y: number, z: number, cx: number, cy: number, cz: number) => { d3.set(x - cx, y - cy, z - cz); return { turn: Math.atan2(d3.dot(bx), d3.dot(bz)), off: Math.sqrt(Math.max(0, d3.lengthSq() - d3.dot(axis) ** 2)) }; };
  const folds = (n: number, seed: number, deep: number, from: number, to: number, c: V3) => (x: number, y: number, z: number) => { const { turn, off } = around(x, y, z, ...c), w = Math.min(1, Math.max(0, (off - from) / (to - from))), fold = Math.abs(Math.sin(turn * n + Math.sin(turn * 3 + seed) * 1.1)); return -deep * (1 - fold) ** 3 * (1 - w) * Math.min(1, off / 0.03); };
  const cap = sculpt(melt(0.05, ball(0, 1.2, -0.075, 0.274, 0.272, 0.26), ball(0, 1.12, -0.11, 0.262, 0.16, 0.2)), [0, 1.19, -0.075], detail, folds(4, 1, 0.005, 0.1, 0.33, [0, 1.2, -0.075]));
  // Behind the face it opens, so nothing dark covers the porcelain.
  const cp = cap.attributes.position!;
  for (let i = 0; i < cp.count; i++) { const z = cp.getZ(i); if (z > -0.02) { const y = cp.getY(i), x = cp.getX(i), top = Math.max(0, (y - 1.36) / 0.1); cp.setZ(i, -0.02 + (z + 0.02) * Math.min(1, top)); cp.setX(i, x * (1 - 0.02)); } }
  cap.computeVertexNormals();
  head.add(part(dress(cap, (_x, y, z) => (z > -0.03 && y < 1.36 ? 0.25 : 1)), cloth(DARK, { near: [4] })));
  const bun = new Group(), bunForm = sculpt(ball(0, 0, 0, 0.172, 0.138, 0.168), [0, 0, 0], small ? 14 : 24, (x, y, z) => { const turn = Math.atan2(x, z), off = Math.hypot(x, z), fold = Math.abs(Math.sin(turn * 5.5 + Math.sin(turn * 2) * 0.8)); return -0.0032 * (1 - fold) ** 3 * Math.min(1, off / 0.04) * (y > 0 ? 1 - off / 0.19 : 0.3); });
  bun.add(part(bunForm, cloth(DARK, { near: [5] })));
  bun.position.set(0, 1.42, -0.258);
  bun.rotation.x = -0.72;
  head.add(bun);

  // The rolled edge of the hood, from the top of the forehead down to the back of the neck.
  const right: V3[] = [[0, 1.416, 0.084], [0.112, 1.386, 0.056], [0.213, 1.305, 0.006], [0.268, 1.205, -0.05], [0.288, 1.1, -0.112], [0.264, 1.006, -0.172], [0.165, 0.956, -0.214], [0, 0.94, -0.232]];
  const loop: V3[] = [...right, ...right.slice(1, -1).reverse().map(([x, y, z]): V3 => [-x, y, z])], out = new Vector3();
  const roll = sweep(loop, true, small ? 80 : 140, small ? 18 : 28, (k) => { const top = Math.min(k, 1 - k) * 2, pinch = 1 - 0.16 * Math.exp(-((top / 0.03) ** 2)); return [0.098 * pinch, 0.053 * (1 + 0.12 * Math.sin(Math.PI * top))]; }, (k) => { const a = k * Math.PI * 2; return out.set(Math.sin(a), Math.cos(a) * 1.05, Math.cos(a) * 0.32); });
  head.add(part(dress(roll, (x, y, z) => { const inside = 1 - Math.hypot(x / 0.3, (y - 1.19) / 0.25); return Math.max(0.45, 1 - Math.max(0, inside) * 1.8); }), cloth(DARK, { tint: 'float seam = exp(-pow((vRest.x + 0.006 + (vRest.y - 1.375) * 0.42) / 0.0022, 2.0)) * step(1.34, vRest.y); tint *= 1.0 - 0.8 * seam;' })));

  /* ---------- torso ---------- */
  // Half width, half depth and height, from the neck down to the hips.
  const profile: V3[] = [[0.066, 0.064, 0.985], [0.068, 0.066, 0.955], [0.09, 0.076, 0.928], [0.124, 0.09, 0.9], [0.13, 0.1, 0.84], [0.122, 0.1, 0.76], [0.112, 0.096, 0.69], [0.124, 0.102, 0.62], [0.112, 0.097, 0.55], [0.08, 0.084, 0.48], [0.036, 0.055, 0.43], [0.008, 0.01, 0.41]], line = new CatmullRomCurve3(profile.map((p) => new Vector3(...p))), at = new Vector3();
  const torso = skin((u, v) => { line.getPoint(Math.min(1, v), at); const a = u * Math.PI * 2; return [Math.sin(a) * at.x, at.z, Math.cos(a) * at.y]; }, 48, 40, true, 0.004);
  // The formula runs downward, so its light points in. Turn it around.
  turnOver(torso);
  chest.add(part(dress(torso, (_x, y) => (y > 0.93 ? 0.45 : 1)), cloth(DARK, {
    near: [0, 1, 2, 6], declare: mark,
    tint: `
      if (vRest.y < 0.665) tint = mix(tint, ${glsl(BLACK)}, smoothstep(0.668, 0.662, vRest.y)), tint *= 1.0 - 0.5 * exp(-pow((vRest.x - 0.012) / 0.0018, 2.0)) * step(0.0, vRest.z);
      tint *= 1.0 - 0.55 * exp(-pow((vRest.y - 0.667) / 0.0018, 2.0));
      if (vRest.z > 0.0) {
        float yoke = vRest.x - 0.052 - (0.935 - vRest.y) * 0.75; tint *= 1.0 - 0.5 * exp(-pow(yoke / 0.0016, 2.0)) * step(0.855, vRest.y);
        tint = mix(mix(tint, ${glsl('#3f9aa4')}, mark(vRest.xy - vec2(0.006, 0.876), 0.043)), ${glsl('#a5d3da')}, mark(vRest.xy - vec2(0.072, 0.879), 0.043));
      }`,
  })));

  // A tall wing collar, open in front.
  const collar = sheet((u, v) => {
    const k = 1 - v, gap = 0.05 + 0.42 * k ** 1.2, a = Math.PI + (u - 0.5) * 2 * (Math.PI - gap), side = Math.sin(a), front = Math.cos(a), wing = Math.max(0, front) ** 1.5, lean = k ** 1.25, tip = Math.exp(-(((Math.acos(Math.max(-1, Math.min(1, front))) - 1.02) / 0.3) ** 2)) * k * k;
    return [side * (0.082 + 0.088 * lean + 0.05 * tip) * (1 + 0.1 * wing * k), 0.932 + 0.098 * k + 0.008 * tip + 0.014 * wing * k - 0.03 * wing * (1 - k), front * (0.078 + 0.062 * lean + 0.05 * tip) * (1 + 0.32 * wing * k) + 0.004];
  }, small ? 40 : 64, 12, 0.013);
  chest.add(part(dress(collar, (_x, y, z, i) => (collar.attributes.aAt!.getY(i) >= 2 ? 0.4 : 1) * (z < 0 && y > 1.0 ? 0.6 : 1), (_x, _y, _z, i) => [collar.attributes.aAt!.getX(i), collar.attributes.aAt!.getY(i)]), cloth(DARK, { near: [3] }, { roughness: 0.5 })));

  /* ---------- coat and cape ---------- */
  /** The hem, from the edge at her right hip, around her back, to the front corner on her left. */
  const hem = new CatmullRomCurve3(([[-0.122, 0.665, 0.1], [-0.235, 0.53, 0.095], [-0.36, 0.468, 0.065], [-0.452, 0.415, -0.005], [-0.486, 0.33, -0.1], [-0.45, 0.225, -0.205], [-0.34, 0.135, -0.3], [-0.19, 0.103, -0.37], [-0.02, 0.15, -0.42], [0.14, 0.222, -0.44], [0.29, 0.283, -0.405], [0.395, 0.31, -0.29], [0.42, 0.3, -0.14], [0.385, 0.232, 0.0], [0.31, 0.155, 0.09], [0.222, 0.1, 0.145]] as V3[]).map((p) => new Vector3(...p)), false, 'centripetal');
  const h = new Vector3(), SEAM = 0.655, round = (x: number, z: number) => { const a = Math.atan2(x, z); return a < 0 ? -a : Math.PI * 2 - a; }, FROM = round(-0.122, 0.1), SPAN = round(0.222, 0.145) - FROM;
  /** The front of a resting leg at this place, so that the coat hangs in front of it. */
  const legFront = (x: number, y: number, side: number) => { const k = Math.max(0, Math.min(1, (0.6 - y) / 0.6)), cx = side * (0.062 + (side < 0 ? 0.168 : 0.08) * k), rx = 0.094 + 0.055 * k, o = (x - cx) / (rx * 1.35); return Math.max(-1, (side < 0 ? 0.045 * k : 0) + 0.04 * Math.sin(Math.PI * k) + (0.1 + 0.04 * k) * (1 - o * o) + 0.022 - 0.5 * Math.max(0, y - 0.6) / 0.1); };
  const over = (a: number, b: number, d = 0.03) => { const w = Math.max(d - Math.abs(a - b), 0) / d; return Math.max(a, b) + w * w * d * 0.25; };
  const cloak = (u: number, v: number): V3 => {
    hem.getPointAt(Math.min(1, Math.max(0, u)), h);
    const a = -0.95 - u * 4.5, b = -1.75 - u * 2.95, back = Math.max(0, -Math.cos(b)), wx = Math.sin(a) * (0.146 - 0.034 * Math.max(0, -Math.cos(a))), wz = Math.cos(a) * 0.124, tx = Math.sin(b) * (0.128 - 0.02 * back), tz = Math.cos(b) * 0.098 - 0.006, wy = 0.76, ty = 0.925 - 0.02 * Math.abs(Math.sin(a));
    const k = v, s = 1 - k, down = (wy - h.y) * 0.36, full = Math.exp(-((u / 0.24) ** 2)) * 0.42, cx = wx + (h.x - wx) * (0.13 + full), cz = wz + (h.z - wz) * 0.13, cy = wy - down * (1 - full * 1.9);
    const p0 = s * s * s, p1 = 3 * s * s * k, p2 = 3 * s * k * k, p3 = k * k * k, x = p0 * tx + p1 * wx + p2 * cx + p3 * h.x, y = p0 * ty + p1 * wy + p2 * cy + p3 * h.y, z = p0 * tz + p1 * wz + p2 * cz + p3 * h.z, front = Math.max(0, Math.min(1, (u - 0.8) / 0.12));
    return [x, y, front > 0 ? z + (over(z, legFront(x, y, 1), 0.09) - z) * front : z];
  };
  /* The joints: seven chains at equal angles from the first edge of the hem to the last, each from the waist down to the hem. */
  const find = (test: (k: number) => number) => { let best = 0; for (let k = 0; k <= 1; k += 0.004) if (Math.abs(test(k)) < Math.abs(test(best))) best = k; return best; };
  const chains: V3[][] = Array.from({ length: AROUND }, (_, c) => {
    const u = find((k) => { hem.getPointAt(k, h); return round(h.x, h.z) - FROM - (SPAN * c) / (AROUND - 1); }), low = cloak(u, 1)[1];
    return Array.from({ length: JOINTS + 1 }, (_, j) => cloak(u, find((v) => cloak(u, v)[1] - WAIST - ((low - WAIST) * j) / JOINTS)));
  });
  /** `take`: GLSL that adds the way of the joints to p. `push`: how far a leg that comes forward takes the cloth with it. */
  const follow = (take: string, push: string) => `
    uniform vec3 uBone[${CHAINS * JOINTS}], uArm[4]; uniform float uWave, uWind; uniform vec2 uLegs;
    /** Her arms are outside the coat. Where one lies on the cloth, the cloth makes a soft hollow for it. */
    vec3 under(vec3 p, vec3 a, vec3 b) {
      vec3 l = b - a; float h = clamp(dot(p - a, l) / dot(l, l), 0.0, 1.0); vec3 c = a + l * h, d = p - c, o = normalize(vec3(c.x, 0.0, c.z)); float r = mix(0.066, 0.05, h), deep = dot(d, o), lay = dot(d, d) - deep * deep;
      float most1 = lay / (r * 1.9) - 1.12 * r - (aAt.y >= 1.9 ? 0.013 : aAt.y >= 1.25 ? 0.0065 : 0.0);
      float e = deep - most1;
      return p - o * 0.5 * (e + sqrt(e * e + 0.0025)) * smoothstep(0.17, 0.06, deep) * smoothstep(0.3, 0.12, sqrt(max(lay, 0.0)));
    }
    /** The way of one chain, a share s down from the waist. Soft through its joints. */
    vec3 bone(int c, float s) {
      vec3 a = uBone[c * 3], b = uBone[c * 3 + 1], d = uBone[c * 3 + 2]; float x = s * 3.0;
      vec3 p0 = a, p1 = vec3(0.0), p2 = a, p3 = b;
      if (x >= 2.0) { p0 = a; p1 = b; p2 = d; p3 = 2.0 * d - b; x -= 2.0; } else if (x >= 1.0) { p0 = vec3(0.0); p1 = a; p2 = b; p3 = d; x -= 1.0; }
      return 0.5 * (2.0 * p1 + (p2 - p0) * x + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * x * x + (3.0 * p1 - p0 - 3.0 * p2 + p3) * x * x * x);
    }
    vec3 shape(vec3 p) {
      float w = clamp((0.72 - p.y) / 0.62, 0.0, 1.0), side = atan(p.x, p.z), s = 0.0; vec2 way = normalize(p.xz + 1e-4); vec3 p1 = p;
      ${take}
      p1.xz += way * w * w * (0.002 + 0.014 * uWind) * sin(uWave * 1.7 + side * 3.0 - w * 2.6);
      // Legs push it from inside.
      p1.z += (p.x < 0.0 ? uLegs.x : uLegs.y) * w * smoothstep(0.0, 0.12, abs(p.x)) * ${push};
      p1 = under(under(p1, uArm[0], uArm[1]), uArm[2], uArm[3]);
      p1.y = max(p1.y, 0.02);
      return p1;
    }`;
  const lows = chains.map((c) => c[JOINTS]![1].toFixed(4));
  const onCape = `const float low[${AROUND}] = float[${AROUND}](${lows.join(', ')}); float t = clamp(((side < 0.0 ? -side : 6.28319 - side) - ${FROM.toFixed(4)}) / ${SPAN.toFixed(4)}, 0.0, 1.0) * ${(AROUND - 1).toFixed(1)}, k = min(floor(t), ${(AROUND - 2).toFixed(1)}); int c = int(k); k = t - k; k = k * k * (3.0 - 2.0 * k);
      s = clamp((${WAIST} - p.y) / (${WAIST} - mix(low[c], low[c + 1], k)), 0.0, 1.05); p1 += mix(bone(c, s), bone(c + 1, s), k);`;
  const flow = { uBone: own.uBone, uWave: own.uWave, uWind: own.uWind, uLegs: own.uLegs, uArm: own.uArm };
  const cape = sheet(cloak, small ? 90 : 150, small ? 28 : 44, 0.012);
  // The mark on the cape lies flat on the cloth: its place, and the two directions along the cloth.
  const MU = 0.15;
  let MV = 0.4;
  while (MV < 0.98 && cloak(MU, MV)[1] > 0.553) MV += 0.01;
  const spot = new Vector3(...cloak(MU, MV)), mx = new Vector3(...cloak(MU - 0.02, MV)).sub(new Vector3(...cloak(MU + 0.02, MV))), mz = new Vector3(...cloak(MU, MV - 0.02)).sub(new Vector3(...cloak(MU, MV + 0.02)));
  mx.y = 0; mx.normalize(); mz.addScaledVector(mx, -mz.dot(mx)).normalize();
  const vec = (v: Vector3) => `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`;
  const lining = `
    float in1 = step(1.9, vAt.y), rim = step(1.25, vAt.y) * step(vAt.y, 1.75), deep = in1 * clamp((vAt.y - 2.3) / 0.7, 0.0, 1.0);`;
  const teal = `glow += in1 * ${CYAN} * (0.006 + 0.36 * deep * deep * deep * deep) * vOpen + rim * ${CYAN} * 1.3;`;
  dress(cape, (_x, y, _z, i) => { const v = cape.attributes.aAt!.getY(i); return v >= 1.9 ? Math.min(1, 0.28 + 0.72 * Math.max(0, (v - 2.35) / 0.65)) : y > 0.86 ? 0.75 : 1; }, (_x, _y, _z, i) => [cape.attributes.aAt!.getX(i), cape.attributes.aAt!.getY(i)]);
  chest.add(part(cape, cloth(DARK, {
    shape: follow(onCape, '0.5'), uniforms: { ...flow, uLab: own.uLab }, near: [0, 1, 2], inside: true, declare: `uniform float uLab; ${mark}`,
    tint: `${lining}
      float pale = smoothstep(${(SEAM - 0.0025).toFixed(4)}, ${(SEAM + 0.0025).toFixed(4)}, vAt.x);
      vec3 out1 = mix(tint, ${glsl(WHITE)}, max(pale, uLab)); out1 *= 1.0 - 0.6 * exp(-pow((vAt.x - ${SEAM}) / 0.0018, 2.0));
      vec3 w = vRest - ${vec(spot)}; vec2 m = vec2(dot(w, ${vec(mx)}), dot(w, ${vec(mz)}));
      if (dot(w, w) < 0.01) out1 = mix(out1, ${glsl('#6fc0c8')}, mark(m, 0.05) * (1.0 - in1));
      tint = mix(mix(out1, ${glsl('#06353d')}, in1), ${glsl('#17a5b4')}, rim);`,
    glow: `${teal} glow += tint * 0.03 * max(pale, uLab) * (1.0 - in1);`,
  })));
  // The narrow white panel hangs close in front of her right leg.
  const rightLeg = (x: number, y: number) => { const k = Math.max(0, Math.min(1, (0.6 - y) / 0.6)), wide = k < 0.5 ? 0.086 + 0.02 * k : 0.096 + 0.084 * (k - 0.5), o = Math.min(1, Math.abs(x + 0.075 + 0.155 * k) / (wide * 1.35)); return 0.045 * k + wide * Math.sqrt(1 - o * o * 0.8) + 0.03 - 0.5 * Math.max(0, y - 0.6) / 0.1; };
  const strip = (u: number, v: number): V3 => { const k = v * (1 - 0.02 * Math.abs(u * 2 - 1) ** 7), lean = Math.max(0, (k - 0.18) / 0.82) ** 1.2, x0 = -0.132 + u * 0.062, x1 = -0.335 + u * 0.135, x = x0 + (x1 - x0) * lean, y = 0.925 + (0.232 - u * 0.05 - 0.925) * k; return [x, y, over(0.012 + 0.1 * Math.min(1, k * 2.4) ** 1.3 + 0.04 * lean, rightLeg(x, y), 0.06) + 0.008 * Math.sin(u * Math.PI)]; };
  const panel = sheet(strip, small ? 14 : 24, small ? 40 : 60, 0.014);
  chains.push(Array.from({ length: JOINTS + 1 }, (_, j) => strip(0.5, find((v) => strip(0.5, v)[1] - WAIST - ((strip(0.5, 1)[1] - WAIST) * j) / JOINTS))));
  dress(panel, (_x, _y, _z, i) => (panel.attributes.aAt!.getY(i) >= 1.9 ? 0.6 : 1), (_x, _y, _z, i) => [panel.attributes.aAt!.getX(i), panel.attributes.aAt!.getY(i)]);
  chest.add(part(panel, white({ shape: follow(`s = clamp((${WAIST} - p.y) / ${(WAIST - chains[AROUND]![JOINTS]![1]).toFixed(4)}, 0.0, 1.05); p1 += bone(${AROUND}, s);`, '1.0'), uniforms: flow, near: [0, 1, 6] })));

  /* ---------- arms, hands, legs, shoes ---------- */
  const arms = [limbUniforms(), limbUniforms()], legs = [limbUniforms(), limbUniforms()], hands: Group[] = [], shoes: Group[] = [], tube = soft(small ? 18 : 28, small ? 18 : 30, 8);
  arms.forEach((u, i) => {
    const f: Finish = { shape: bend, uniforms: { ...u }, near: [3], tint: i === 0 ? 'tint *= 1.0 - 0.35 * exp(-pow((vRest.y - 0.955) / 0.005, 2.0));' : '' };
    // Her right sleeve is white, her left one dark.
    chest.add(part(tube, i === 0 ? white(f) : cloth(DARK, { ...f, uniforms: { ...u, uLab: own.uLab }, declare: 'uniform float uLab;', tint: `tint = mix(tint, ${glsl(WHITE)}, uLab);` })));
    const hand = new Group(), side = i ? 1 : -1;
    hand.add(part(sculpt(melt(0.04, ball(0, -0.022, 0, 0.046, 0.05, 0.04), ball(0, -0.062, 0.004, 0.043, 0.044, 0.036), limb([-side * 0.026, -0.018, 0.014], [-side * 0.044, -0.05, 0.024], 0.018, 0.015)), [0, -0.04, 0], small ? 8 : 14), cloth(DARK, { near: [3] })));
    hand.scale.setScalar(0.84);
    hands.push(hand);
    chest.add(hand);
  });
  legs.forEach((u, i) => {
    const g = new Group();
    g.add(part(tube, cloth(BLACK, { shape: bend, uniforms: { ...u }, near: [0], broad: 0.35 }, { roughness: 0.66, sheen: 0.12 })));
    const shoe = new Group(), form = sculpt((x, y, z) => Math.max(melt(0.05, ball(0, 0.018, 0.0, 0.106, 0.05, 0.112), ball(0, 0.018, 0.05, 0.108, 0.05, 0.094))(x, y, z), -y), [0, 0.02, 0.03], small ? 10 : 18);
    shoe.add(part(form, cloth(BLACK, { near: [], tint: 'float toe = length(vec2(vRest.x / 0.108, (vRest.z - 0.13) / 0.085)) - 1.0; tint *= 1.0 - 0.55 * exp(-pow(toe / 0.018, 2.0)); tint *= 1.0 - 0.6 * exp(-pow((vRest.y - 0.016) / 0.0022, 2.0));' }, { roughness: 0.55, sheen: 0.12 })));
    shoe.scale.set(0.92, 1, 0.94);
    shoes.push(shoe);
    g.add(shoe);
    hips.add(g);
    g.userData.side = i ? 1 : -1;
  });

  /* ---------- her tablet ---------- */
  // Dark glass with her mark on the back. The light of the screen is on her side.
  const tablet = new Group(), slab = dress(new RoundedBoxGeometry(0.215, 0.15, 0.014, 4, 0.0065));
  tablet.add(part(slab, cloth(BLACK, {
    edge: 0.9, broad: 0.5, near: [], uniforms: { uScreen: own.uScreen }, declare: `uniform float uScreen; ${mark}`,
    glow: `vec2 q = abs(vRest.xy) - vec2(0.0935, 0.061); float screen = smoothstep(0.004, -0.004, max(q.x, q.y)) * step(vRest.z, -0.004), border = smoothstep(0.0022, 0.0008, abs(vRest.z)) , sign1 = mark(vRest.xy, 0.05) * step(0.004, vRest.z);
      float rows = smoothstep(0.3, 0.5, abs(fract(vRest.y / 0.017) - 0.5) * 2.0) * step(vRest.x, 0.07 - 0.09 * fract(sin(floor(vRest.y / 0.017) * 91.7) * 47.3));
      glow += uScreen * (${CYAN} * (screen * (0.55 + 0.9 * rows) + border * 1.5) + ${glsl('#8fe6ea')} * sign1 * 0.8);`,
  }, { roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 })));
  chest.add(tablet);

  const all = new Group();
  upper.position.y = CHEST;
  chest.position.y = -CHEST;
  skull.position.set(...HEAD);
  head.position.set(-HEAD[0], -HEAD[1], -HEAD[2]);
  upper.add(chest);
  chest.add(skull);
  skull.add(head);
  all.add(hips, upper);
  return { upper, chest, skull, head, arms, legs, hands, shoes, tablet, chains, own, all };
}

/** Turns a surface inside out. */
function turnOver(g: ReturnType<typeof skin>) {
  const i = g.index!, n = g.attributes.normal!;
  for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); }
  for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k));
}
