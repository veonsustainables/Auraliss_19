/**
 * Ayam's body: one drop of golden gel with eyes in it. The outline follows the reference picture to within half a percent.
 * Everything here is measured in half the width of the drop, with the middle of the drop at zero.
 */
import { BufferAttribute, BufferGeometry, FrontSide, Group, Mesh, ShaderMaterial, SphereGeometry, Vector2, Vector3, Vector4 } from 'three';
import { clamp } from '../shared/motion';
import { EYE_KEYS } from './faces';
import { common, TURQ, type BodyLook } from './look';

const OUTLINE = [0.991, -0.1201, 0.0885, 0.1502, -0.1336, -0.0283, 0.0246] as const;
/** Distance from the middle to the skin, for a direction whose height is `s` (-1 to 1). */
export const reach = (s: number) => OUTLINE.reduce((sum, c, i) => sum + c * s ** i, 0);
/** From the middle to the top and to the base. */
export const TOP = reach(1), BASE = reach(-1);
/** Where the eyes are, to the side of the middle. */
const EYE = 0.433;

export const gelUniforms = () => ({
  uEye: { value: Array.from({ length: 8 }, () => new Vector4()) },
  /** How far each eye has slid over the skin: angles to the side and up. The first is the one on the left of the picture. */
  uRoam: { value: [new Vector2(), new Vector2()] }, uSide: { value: 0 }, uBlush: { value: 0.5 }, uRidge: { value: 0 }, uShut: { value: new Vector2() },
  /** Jelly: how far the top leans, how strong the ripple is and where it is, and how flat the base is pressed. */
  uSway: { value: new Vector2() }, uRipple: { value: 0 }, uRipplePhase: { value: 0 }, uPress: { value: 0 },
  /** 1 while something sits on the head and holds it in. */
  uHeld: { value: 0 },
});
export type GelUniforms = ReturnType<typeof gelUniforms>;

const shape = /* glsl */ `
  float sq(float x) { return x * x; }
  uniform vec4 uEye[8]; uniform vec2 uRoam[2], uSway, uShut; uniform float uRipple, uRipplePhase, uPress, uHeld;
  /** A point as one eye sees it: to the side, up, and in front of it or not. i is 0 for the eye on the left of the picture. The eye slides over the skin, so the skin is turned back under it. */
  vec3 toEye(vec3 p, int i) {
    vec2 a = uRoam[i], c = cos(a), s = sin(a); p = vec3(p.x * c.x - p.z * s.x, p.y, p.x * s.x + p.z * c.x); p = vec3(p.x, p.y * c.y - p.z * s.y, p.y * s.y + p.z * c.y);
    float side = i == 0 ? -1.0 : 1.0; vec3 e = vec3(side * ${EYE}, 0.0, 0.888); return vec3(dot(p, vec3(e.z, 0.0, -e.x)) * 0.91 , p.y, dot(p, e));
  }
  /** Shallow sockets, and the glossy dome of the eye inside them. */
  vec3 dent(vec3 p) {
    vec3 out1 = normalize(p);
    for (int i = 0; i < 2; i++) {
      vec3 q = toEye(p, i); vec4 a = uEye[i * 4], c = uEye[i * 4 + 2];
      if (q.z > 0.3) { q.xy -= vec2(0.0, a.z); float r = length(q.xy / a.xy), much = (1.0 - c.x * 0.75) * (1.0 - uShut[i]) * (1.0 - uEye[i * 4 + 3].y); p += out1 * much * (0.007 * exp(-sq((r - 1.26) / 0.12)) - 0.012 * (1.0 - smoothstep(0.7, 1.2, r)) + 0.016 * max(0.0, 1.0 - r * r)); }
    }
    return p;
  }
  /** Everything that moves the whole drop. */
  vec3 jelly(vec3 p) {
    p.xz *= 1.0 - 0.03 * uHeld * smoothstep(0.12, 0.6, p.y);
    float h = clamp(p.y * 0.5 + 0.5, 0.0, 1.0), turn = atan(p.z, p.x);
    p.xz *= 1.0 + uRipple * 0.07 * sin(p.y * 3.4 + uRipplePhase);
    p.y += uRipple * 0.035 * sin(turn * 2.0 + uRipplePhase * 0.8) * (1.0 - abs(p.y));
    // Pressed on the floor the base spreads and becomes flat.
    float low = smoothstep(-0.25, -0.95, p.y); p.xz *= 1.0 + 0.1 * uPress * low; p.y = mix(p.y, max(p.y, -0.86 + 0.06 * length(p.xz)), uPress * 0.85);
    p.xz += uSway * h * h;
    return p;
  }
  vec3 shape(vec3 p) { return jelly(dent(p)); }`;

const vertex = /* glsl */ `
  varying vec3 vRest, vPlace, vNormal1, vSkin;
  ${shape}
  void main() {
    vRest = position;
    vec3 n = normalize(position), a = normalize(cross(n, abs(n.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), b = cross(n, a);
    vec3 p = shape(position), pa = position + normal1a(a, n) , pb = position + normal1a(b, n);
    vNormal1 = normalize(mat3(modelMatrix) * cross(shape(pa) - p, shape(pb) - p));
    vec3 j = jelly(position); vSkin = normalize(mat3(modelMatrix) * cross(jelly(pa) - j, jelly(pb) - j));
    vec4 world = modelMatrix * vec4(p, 1.0);
    vPlace = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`.replace('void main', `
  float reach(float s) { return ${OUTLINE.map((c) => c.toFixed(4)).reduceRight((sum, c) => `(${c} + s * ${sum})`)}; }
  /** A small step along the skin of the drop at rest. */
  vec3 normal1a(vec3 way, vec3 n) { vec3 d = normalize(n + way * 0.012); return d * reach(d.y) - position; }
  void main`);

const fragment = /* glsl */ `
  precision highp float;
  varying vec3 vRest, vPlace, vNormal1, vSkin;
  uniform float uSide, uBlush, uRidge, uPixels;
  ${common}
  ${shape}
  vec3 s(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }
  float most(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return max(a, b) + h * h * k * 0.25; }
  mat2 rot(float a) { float c = cos(a), d = sin(a); return mat2(c, -d, d, c); }
  /** A soft box of light in a mirror. */
  float pane(vec2 p, vec2 c, vec2 half1, float a, float edge) { vec2 q = abs(rot(a) * (p - c)) - half1 + 0.05; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.05; return 1.0 - smoothstep(-edge, edge, d); }
  /** A star with four points. */
  float star(vec2 p, float r) { p = abs(p) / r; float d = pow(p.x, 0.52) + pow(p.y, 0.52); return smoothstep(1.0, 0.82, d) + 0.22 * exp(-dot(p, p) * 5.0); }

  /** Distance to a soft arc from one corner of the eye to the other, thick in the middle. */
  float bow(vec2 q, float w, float h, float t) {
    float best = 9.0; vec2 a = vec2(-w, -0.5 * h);
    for (int i = 1; i <= 10; i++) { float k = float(i) / 5.0 - 1.0; vec2 b = vec2(k * w, h * (0.5 - pow(abs(k), 2.5))), v = b - a, u = q - a; float f = clamp(dot(u, v) / dot(v, v), 0.0, 1.0), m = k - 0.2 + 0.2 * f; best = min(best, length(u - v * f) - t * (1.0 - 0.56 * m * m)); a = b; }
    return best;
  }

  void main() {
    vec3 n = normalize(vNormal1), eyeWay = normalize(cameraPosition - vPlace);
    float facing = clamp(dot(n, eyeWay), 0.0, 1.0);
    // The window lights stay where the room is. n.xy is where they are seen in the skin.
    vec2 m = normalize(vSkin).xy;

    /* The gel: light yellow where it is thick and lit, amber toward the edge, bright where light gathers at the bottom. */
    vec3 gold = mix(s(240.0, 176.0, 0.0), s(251.0, 207.0, 0.0), smoothstep(-0.6, 0.1, m.y + m.x * 0.06));
    vec3 amber = mix(s(202.0, 122.0, 10.0), s(214.0, 140.0, 18.0), smoothstep(-0.4, 0.7, m.y));
    facing = clamp(dot(normalize(vSkin), eyeWay), 0.0, 1.0); float thin = 1.0 - smoothstep(0.44, 1.0, facing);
    vec3 c = mix(gold, amber, thin * mix(0.95, 0.66, smoothstep(0.1, 0.85, m.y)));
    c = mix(c, s(200.0, 131.0, 44.0), (1.0 - smoothstep(0.1, 0.56, facing)) * 0.9);
    float cloudy = soft3(vRest * 2.3 + 7.0) - 0.5;
    c *= 1.0 + cloudy * 0.16 + (soft3(vRest * vec3(9.0, 3.5, 9.0) + 3.0) - 0.5) * 0.09 * thin;
    // Light that has travelled through him and gathers low down.
    vec2 k1 = rot(0.12) * (m - vec2(0.24, -0.7)) / vec2(0.42, 0.1), k2 = rot(0.86) * (m - vec2(0.69, -0.6)) / vec2(0.2, 0.026), k3 = (m - vec2(0.0, -0.95)) / vec2(0.5, 0.05);
    c = mix(c, s(255.0, 218.0, 50.0), clamp(exp(-dot(k1, k1)) * 0.66 + exp(-dot(k2, k2)) * 0.95 + exp(-dot(k3, k3)) * 0.75, 0.0, 1.0));
    // A thin bright line right at the edge.
    c += s(255.0, 214.0, 150.0) * exp(-sq((facing - 0.12) / 0.07)) * 0.12;

    /* Blush, under the skin. */
    for (int i = 0; i < 2; i++) { float side = i == 0 ? -1.0 : 1.0; vec2 q = (vRest.xy - vec2(side * 0.6, -0.25)) / vec2(0.19, 0.15); if (vRest.z > 0.0) c = mix(c, s(247.0, 132.0, 88.0), min(1.0, exp(-dot(q, q) * 1.2) * 1.05 * uBlush)); }

    /* Windows and lamps in the clear skin. */
    vec2 o1 = vec2(length(m), atan(m.y, m.x)); if (o1.y < -1.6) o1.y += 6.2832; o1.y *= 0.72;
    float wide = pane(o1, vec2(0.71, 1.97), vec2(0.155, 0.36), 0.0, 0.022 + 0.05 * smoothstep(1.8, 2.3, o1.y)), narrow1 = pane(o1, vec2(0.8, 0.12), vec2(0.055, 0.36), 0.0, 0.03), above = pane(o1, vec2(0.665, 1.1), vec2(0.13, 0.27), 0.0, 0.02), crown = pane(o1, vec2(0.92, 1.14), vec2(0.03, 0.5), 0.0, 0.03);
    vec3 cream = s(255.0, 241.0, 214.0);
    float gloss = wide * mix(0.07, 0.55, smoothstep(2.35, 1.66, o1.y) * smoothstep(0.52, 0.72, o1.x + 0.08)) * (0.86 + 0.5 * cloudy) + narrow1 * mix(0.14, 0.46, smoothstep(-0.25, 0.2, o1.y)) + above * mix(0.05, 0.3, smoothstep(0.52, 0.76, o1.x)) + crown * 0.86 * smoothstep(0.6, 0.3, abs(o1.y - 1.14));

    /* Eyes. */
    float eye = 0.0, lights = 0.0, dew = 0.0; vec3 dark = vec3(0.0);
    for (int i = 0; i < 2; i++) {
      float side = i == 0 ? -1.0 : 1.0; vec3 e = toEye(vRest, i);
      if (e.z < 0.2) continue;
      vec4 a = uEye[i * 4], b = uEye[i * 4 + 1], d1 = uEye[i * 4 + 2], x = uEye[i * 4 + 3];
      vec2 q = e.xy - vec2(0.0, a.z);
      // On the way to a closed eye the open one shuts first, and the arc bends out of the line that is left. So there is always an eye.
      float shut = max(uShut[i], 0.95 * smoothstep(0.0, 0.5, d1.x)), bent = smoothstep(0.5, 1.0, d1.x), o = q.x * side, px = 1.5 / (uUnit * uPixels * 0.5);
      vec2 size = vec2(a.x * (1.0 + shut * 0.1), a.y * (1.0 - 0.93 * shut));
      // The open eye: round, or a rounded box, cut by the two lids.
      float n1 = mix(2.0, 3.1, a.w); vec2 r2 = abs(q) / size; float r = pow(pow(r2.x, n1) + pow(r2.y, n1), 1.0 / n1), open = (r - 1.0) * min(size.x, size.y);
      float lid = q.y - (b.x + b.y * o), cheek = b.z + b.w * (1.0 - sq(q.x / a.x)) - q.y;
      // Closed, the lids meet in a dark line that is still clearly seen.
      float met = smoothstep(0.5, 0.95, shut) * 0.3;
      open = most(open, lid * (1.0 - 0.7 * shut) - met, 0.035);
      open = most(open, cheek * (1.0 - 0.7 * shut) - met, mix(0.03, 0.075, a.w));
      // The closed eye: a soft arc, thick in the middle.
      float k = clamp(q.x / a.x, -1.0, 1.0), high = d1.y * a.y * bent, mid = high * (0.5 - pow(abs(k), 2.5)), arc = d1.x > 0.5 ? bow(q, a.x, high, mix(0.024, d1.z, bent)) : 0.0;
      float d = d1.x > 0.5 ? arc : open, in1 = 1.0 - smoothstep(-px * 0.7, px * 0.7, d);
      // The spiral of a dizzy head.
      float turn = atan(q.y, q.x * side) / 6.2832, rr = length(q), coil = abs(fract(rr / 0.088 - turn - uTime * 0.55) - 0.5) * 0.088;
      float swirl = (1.0 - smoothstep(0.0195 - px, 0.0195 + px, coil)) * (1.0 - smoothstep(0.215, 0.242, rr + 0.03 * sin(turn * 6.28 + uTime * 3.4)));
      in1 = mix(in1, swirl, x.y);

      // Fold of gel above a lowered lid, and the lit rim of the socket.
      float ridge = uRidge * (1.0 - smoothstep(0.16, 0.28, b.x)) * (1.0 - d1.x) * (1.0 - smoothstep(a.x * 0.9, a.x * 1.35, abs(q.x))) * (1.0 - shut);
      c = mix(c, s(255.0, 226.0, 90.0), ridge * exp(-sq((lid - 0.042) / 0.019)) * 0.75);
      c = mix(c, s(196.0, 124.0, 0.0), ridge * exp(-sq((lid - 0.008) / 0.013)) * 0.65 * step(-0.02, lid));
      float around1 = (1.0 - x.y) * (1.0 - 0.9 * shut * step(d1.x, 0.5)) * smoothstep(0.0, 0.012, d);
      c = mix(c, s(188.0, 112.0, 0.0), around1 * exp(-d * 62.0) * 0.6);
      c = mix(c, s(255.0, 224.0, 120.0), around1 * exp(-sq((d - 0.034) / 0.012)) * smoothstep(-0.4, -0.95, q.y / a.y - q.x * 1.6) * 0.62);

      // Black with a warm glow low down, one large light, one small one and a faint one opposite.
      vec2 t = q / a.xy; vec3 ink1 = mix(s(17.0, 16.0, 17.0), s(48.0, 32.0, 31.0), smoothstep(0.1, -1.0, t.y + 0.25 * t.x * t.x) * smoothstep(1.15, 0.5, length(t)) * 0.9 + 0.2 * smoothstep(0.75, 1.0, length(t)));
      ink1 += s(62.0, 70.0, 68.0) * pane(t, vec2(0.28, 0.42), vec2(0.34, 0.2), -0.25, 0.22) * 0.32;
      vec2 iris = q - vec2(uSide, b.x - 0.1); float round1 = length(iris / vec2(0.118, 0.135)) - 1.0;
      ink1 = mix(ink1, mix(s(206.0, 203.0, 202.0), s(238.0, 236.0, 235.0), smoothstep(b.x, b.x - 0.08, q.y)), x.x * smoothstep(-0.03, 0.03, round1));
      vec2 hq = mix(q, iris, x.x); float hy = min(0.126, b.x - 0.062 + 0.02 * a.w), flat1 = mix(clamp((b.x + 0.02) / 0.2, 0.45, 1.0), 1.0, x.x);
      vec2 g0 = hq - mix(vec2(-0.083, hy), vec2(-0.042, 0.052), x.x); g0.y /= flat1; vec2 g1 = rot(1.02 * smoothstep(0.4, 1.0, flat1) + 0.12) * g0 / vec2(0.068, 0.045) / mix(1.0, 0.5, x.x);
      float open1 = (1.0 - d1.x) * (1.0 - x.y) * (1.0 - shut), l = (1.0 - smoothstep(0.9, 1.06, length(g1))) * (1.0 - x.z);
      l += (1.0 - smoothstep(0.014, 0.018, length(hq - vec2(-0.136, min(0.03, hy - 0.085)) * mix(1.0, 0.6, x.x)))) * mix(1.0, 0.0, x.x);
      l += (1.0 - smoothstep(0.012, 0.017, length(q - vec2(0.108, max(-0.142, b.z + 0.05))))) * 0.16;
      // On an arc the light is a short streak.
      l = l * open1 + d1.x * (1.0 - smoothstep(0.6, 1.0, length((q - vec2(-0.07, mid + d1.z * 0.42)) / vec2(0.062, 0.017)))) * 0.75 * step(0.5, d1.y * d1.x);
      float shine = star(q - vec2(-0.046, 0.075), 0.128 * (0.9 + 0.1 * sin(uTime * 3.1 + side))) + star(q - vec2(0.088, -0.072), 0.084 * (0.88 + 0.12 * sin(uTime * 4.3 + side * 2.0)));
      ink1 = mix(ink1, vec3(1.0), clamp(l, 0.0, 1.0) * 0.95);
      ink1 += s(255.0, 236.0, 150.0) * shine * x.z * 1.35;
      ink1 = mix(ink1, s(58.0, 42.0, 14.0), x.y);
      c = mix(c, ink1, in1); gloss *= 1.0 - in1; eye = max(eye, in1 * (1.0 - x.y));
      // A dark line along the lid.
      float stroke = b.w * 0.0 + d1.w * (1.0 - smoothstep(0.0125 - px, 0.0125 + px, abs(lid - 0.006))) * (1.0 - smoothstep(a.x * 1.04, a.x * 1.1, abs(q.x))) * (1.0 - shut);
      c = mix(c, s(24.0, 17.0, 14.0), stroke);
      // A tear at the outer corner.
      vec2 w = (vec2(o, q.y) - vec2(a.x * 0.86, b.z - 0.004)) / vec2(0.1, 0.057); float drop = length(w + vec2(0.0, 0.25 * w.x * w.x));
      float body1 = 1.0 - smoothstep(0.94, 1.02, drop);
      c = mix(c, mix(c * 1.25 + 0.05, vec3(0.95, 0.97, 1.0), 0.3 * smoothstep(0.5, 1.0, drop) + 0.12), body1 * x.w);
      c = mix(c, vec3(1.0), x.w * body1 * (exp(-sq((drop - 0.9) / 0.07)) * 0.55 + (1.0 - smoothstep(0.16, 0.24, length(w - vec2(-0.35, 0.3)))) * 0.95));
      // Two sparks beside the face.
      lights += x.z * 0.5 * (star(vRest.xy - vec2(-0.755, 0.225), 0.072 * (0.8 + 0.2 * sin(uTime * 2.6))) + star(vRest.xy - vec2(0.71, 0.25), 0.108 * (0.85 + 0.15 * sin(uTime * 3.4 + 1.0))) + star(vRest.xy - vec2(0.51, 0.465), 0.064 * (0.8 + 0.2 * sin(uTime * 2.1 + 2.0))));
    }
    c = mix(c, cream, clamp(gloss, 0.0, 1.0));
    c = mix(c, s(255.0, 250.0, 214.0), clamp(lights * 1.9 * step(0.0, vRest.z), 0.0, 1.0));
    c *= mix(0.82, 1.06, clamp(uKey, 0.0, 1.0));
    // The room is turquoise at night: a trace of it on the far edge.
    c += ${TURQ} * pow(1.0 - facing, 3.0) * smoothstep(0.1, 0.9, dot(n, normalize(uFrom))) * uRim * 0.3 * (1.0 - eye);
    c = exact(c);
    float a = mix(0.84, 1.0, smoothstep(0.0, 0.36, facing));
    gl_FragColor = vec4(c, 1.0) * a * remains(vPlace);
  }`;

/** Small bubbles in the skin. They lie along it, so at the edge they are seen from the side, and they rise a little while he performs. */
function bubbles(look: BodyLook, own: GelUniforms, count: number) {
  const g = new BufferGeometry(), corner = new Float32Array(count * 12), seed = new Float32Array(count * 16), index: number[] = [];
  // The larger ones have fixed places, taken from the picture.
  let last = 7;
  const random = () => { last = (last * 16807) % 2147483647; return last / 2147483647; }, large = [[-0.51, -0.68, 0.058, 0.55], [0.115, 0.445, 0.024, 0.2], [0.165, 0.43, 0.029, 0.8], [0.585, -0.375, 0.037, 0.4], [0.32, -0.755, 0.027, 0.7], [-0.785, -0.305, 0.031, 0.1], [0.52, -0.48, 0.027, 0.9], [0.105, -0.505, 0.02, 0.3], [-0.35, -0.75, 0.014, 0.6], [-0.085, -0.71, 0.018, 0.5], [0.77, -0.375, 0.03, 0.75], [-0.62, -0.575, 0.016, 0.25]];
  for (let i = 0; i < count; i++) {
    const big = large[i], around = big ? 0 : random() * Math.PI * 2, x = big ? big[0]! : 0, y = big ? big[1]! : 0, size = big ? big[2]! : 0.005 + 0.016 * random() ** 2.2;
    const turn = big ? Math.atan2(x, Math.sqrt(Math.max(0.02, 0.98 - x * x - y * y))) : around, h = big ? clamp(y / reach(y), -0.96, 0.96) : random() * 1.9 - 0.95, own = big ? -1 - big[3]! : random();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], k) => { corner.set([a!, b!, 0], i * 12 + k * 3); seed.set([turn, h, size, own], i * 16 + k * 4); });
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  }
  g.setAttribute('position', new BufferAttribute(corner, 3));
  g.setAttribute('aSeed', new BufferAttribute(seed, 4));
  g.setIndex(index);
  const m = new Mesh(g, new ShaderMaterial({
    transparent: true, premultipliedAlpha: true, depthWrite: false, uniforms: { ...look, ...own },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed; varying vec2 vP; varying float vA, vTone; varying vec3 vPlace;
      ${shape}
      uniform float uTime;
      float reach(float s) { return ${OUTLINE.map((c) => c.toFixed(4)).reduceRight((sum, c) => `(${c} + s * ${sum})`)}; }
      void main() {
        bool big = aSeed.w < 0.0; float rise = big ? 0.0 : fract((aSeed.y + 0.95) / 1.9 + uTime * (0.0022 + 0.004 * aSeed.w)), h = big ? aSeed.y + 0.012 * sin(uTime * 0.21 + aSeed.w * 30.0) : rise * 1.9 - 0.95, turn = aSeed.x + 0.02 * sin(uTime * 0.17 + aSeed.w * 40.0);
        float flat1 = sqrt(1.0 - h * h); vec3 d = vec3(sin(turn) * flat1, h, cos(turn) * flat1), rest = d * reach(h), side = normalize(vec3(d.z, 0.0, -d.x)), up = cross(d, side);
        vec3 p = shape(rest + (side * position.x + up * position.y) * aSeed.z) + d * 0.011;
        vP = position.xy; vTone = fract(abs(aSeed.w));
        vA = big ? 1.0 : smoothstep(0.0, 0.08, rise) * smoothstep(1.0, 0.92, rise);
        for (int i = 0; i < 2; i++) { vec3 q = toEye(rest, i); vA *= q.z > 0.2 ? smoothstep(1.12, 1.3, length((q.xy - vec2(0.0, uEye[i * 4].z)) / vec2(0.21, 0.26))) : 1.0; }
        vA *= smoothstep(0.02, 0.2, dot(normalize(mat3(modelMatrix) * d), vec3(0.0, 0.0, 1.0)));
        vec4 world = modelMatrix * vec4(p, 1.0); vPlace = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float; varying vec2 vP; varying float vA, vTone; varying vec3 vPlace;
      ${common}
      void main() {
        float r = length(vP), in1 = 1.0 - smoothstep(0.9, 1.0, r); if (in1 < 0.01) discard;
        float ring = smoothstep(0.62, 0.94, r), lit = 0.5 + 0.5 * dot(normalize(vP + 1e-4), vec2(0.6, -0.8));
        vec3 light = vec3(0.96, 0.7, 0.16), shade = vec3(0.34, 0.12, 0.0);
        float a = ring * mix(0.6, 0.95, lit) + 0.12, spot = 1.0 - smoothstep(0.1, 0.24, length(vP - vec2(-0.34, 0.4)));
        vec3 c = mix(shade, light, smoothstep(0.3, 0.75, lit)) ; c = mix(mix(light, c, ring), vec3(1.0, 0.96, 0.82), spot); a = max(a, spot * 0.9);
        a *= in1 * vA * remains(vPlace); gl_FragColor = vec4(c * a, a);
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 2;
  return m;
}

export class Gel {
  readonly group = new Group();
  readonly own = gelUniforms();

  constructor(look: BodyLook, small: boolean) {
    const g = new SphereGeometry(1, small ? 96 : 176, small ? 72 : 128), p = g.attributes.position!;
    for (let i = 0; i < p.count; i++) { const r = reach(p.getY(i)); p.setXYZ(i, p.getX(i) * r, p.getY(i) * r, p.getZ(i) * r); }
    const skin = new Mesh(g, new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...look, ...this.own }, side: FrontSide }));
    skin.frustumCulled = false;
    this.group.add(skin, bubbles(look, this.own, small ? 80 : 190));
  }

  /** Shows a face from a row of numbers (see `gelRow`), starting at `from`. */
  face(row: ArrayLike<number>, from: number) {
    const u = this.own, n = EYE_KEYS.length;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const k = from + i * n + j * 4; u.uEye.value[i * 4 + j]!.set(row[k]!, row[k + 1]!, row[k + 2]!, row[k + 3]!); }
    u.uBlush.value = row[from + n * 2]!; u.uSide.value = row[from + n * 2 + 1]!; u.uRidge.value = row[from + n * 2 + 2]!;
  }

  /** Where a point of the skin is now, for a direction. Follows the same rules as the shader, without the eyes. */
  point(d: Vector3, out: Vector3) {
    const u = this.own, r = reach(d.y);
    out.copy(d).multiplyScalar(r);
    const held = 1 - 0.03 * u.uHeld.value * clamp((out.y - 0.12) / 0.48), h = clamp(out.y * 0.5 + 0.5), swell = held * (1 + u.uRipple.value * 0.07 * Math.sin(out.y * 3.4 + u.uRipplePhase.value));
    out.x = out.x * swell + u.uSway.value.x * h * h;
    out.z = out.z * swell + u.uSway.value.y * h * h;
    return out;
  }
}
