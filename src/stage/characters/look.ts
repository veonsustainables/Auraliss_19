/** What everything on Ayam and Zyren shares: the light of the place, and how they are mirrored in the floor. */
import { Color, Vector3, Vector4 } from 'three';
import { makeSurroundings } from '../shared/materials';

export type V3 = readonly [number, number, number];
export const TURQ = 'vec3(0.0252, 0.7231, 0.5972)';
/** A colour as painters write it, for a shader or a material. */
export const paint = (hex: string) => new Color(hex);
export const glsl = (hex: string) => { const c = new Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

/** How many round shapes can shade the others. */
export const SHADERS = 8;
export const makeLook = () => ({
  ...makeSurroundings(),
  /** Light from the front, around the edge, and where the edge light comes from. */
  uKey: { value: 1 }, uRim: { value: 1 }, uFrom: { value: new Vector3(0.86, 0.26, -0.42) },
  /** 0 at night, 1 in daylight. */
  uDay: { value: 0 },
  /** Round shapes (place and radius on the stage) that keep light away from their neighbours. */
  uNear: { value: Array.from({ length: SHADERS }, () => new Vector4(0, -1e6, 0, 0.001)) },
  /** Pixels drawn for each pixel of the page. */
  uPixels: { value: 1 },
});
export type BodyLook = ReturnType<typeof makeLook>;

/** Noise, exact colours, and the reflection in the floor. The bodies are always whole: nothing on them fades. */
export const common = /* glsl */ `
  uniform float uUnit, uFloor, uMirror, uFade, uTime, uKey, uRim, uDay; uniform vec3 uFrom;
  float hash1(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float soft3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash1(i), hash1(i + vec3(1,0,0)), f.x), mix(hash1(i + vec3(0,1,0)), hash1(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash1(i + vec3(0,0,1)), hash1(i + vec3(1,0,1)), f.x), mix(hash1(i + vec3(0,1,1)), hash1(i + vec3(1,1,1)), f.x), f.y), f.z); }
  /** A painted colour that comes out of the picture's tone curve as it went in. */
  vec3 exact(vec3 c) {
    float m = max(min(c.r, min(c.g, c.b)), 0.0), off = m < 0.04 ? sqrt(m / 6.25) - m : 0.04, peak = max(c.r, max(c.g, c.b)), top = mix(0.868, 0.94, smoothstep(0.3, 0.9, m / max(peak, 0.001)));
    if (peak > 0.76) c *= (0.0576 / (1.0 - min(peak, top)) + 0.52) / peak;
    return c + off;
  }
  /** 1 on the body itself. In the reflection it gets less with the distance to the floor. */
  float remains(vec3 world) {
    if (uMirror < 0.5) return 1.0;
    float below = uFloor - world.y; if (below < -1.0) discard;
    return exp(-max(below, 0.0) / uFade);
  }`;
