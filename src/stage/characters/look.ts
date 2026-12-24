/** What everything on Ayam and Zyren shares: the light of the place, the way they appear, and the motes they appear from. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Mesh, Object3D, Points, ShaderMaterial, Sphere, Vector3, Vector4 } from 'three';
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
  /** 0: motes of light, 1: all there. */
  uGather: { value: 0 },
  /** Light from the front, around the edge, and where the edge light comes from. */
  uKey: { value: 1 }, uRim: { value: 1 }, uFrom: { value: new Vector3(0.86, 0.26, -0.42) },
  /** Where the body stands on the stage. */
  uRoot: { value: new Vector3() },
  /** Round shapes (place and radius on the stage) that keep light away from their neighbours. */
  uNear: { value: Array.from({ length: SHADERS }, () => new Vector4(0, -1e6, 0, 0.001)) },
  uMotePixels: { value: 1 },
});
export type BodyLook = ReturnType<typeof makeLook>;

/** Noise, the soft way of appearing, and the reflection in the floor. */
export const common = /* glsl */ `
  uniform float uGather, uUnit, uFloor, uMirror, uFade, uTime, uKey, uRim; uniform vec3 uRoot, uFrom;
  float hash1(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float soft3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash1(i), hash1(i + vec3(1,0,0)), f.x), mix(hash1(i + vec3(0,1,0)), hash1(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash1(i + vec3(0,0,1)), hash1(i + vec3(1,0,1)), f.x), mix(hash1(i + vec3(0,1,1)), hash1(i + vec3(1,1,1)), f.x), f.y), f.z); }
  /** How much of this point is there yet. Light gathers into the body in soft clouds, from the feet up. */
  float present(vec3 world) {
    if (uGather > 0.999) return 1.0;
    vec3 p = (world - uRoot) / uUnit; float cloud = soft3(p * 4.2 + 3.0) * 0.5 + soft3(p * 11.0) * 0.2 + clamp(p.y / 1.7, 0.0, 1.0) * 0.3, g = uGather * 1.85 - 0.45, s = smoothstep(cloud - 0.42, cloud + 0.42, g);
    return s * s;
  }
  /** A painted colour that comes out of the picture's tone curve as it went in. */
  vec3 exact(vec3 c) {
    float m = max(min(c.r, min(c.g, c.b)), 0.0), off = m < 0.04 ? sqrt(m / 6.25) - m : 0.04, peak = max(c.r, max(c.g, c.b)), top = mix(0.868, 0.94, smoothstep(0.3, 0.9, m / max(peak, 0.001)));
    if (peak > 0.76) c *= (0.0576 / (1.0 - min(peak, top)) + 0.52) / peak;
    return c + off;
  }
  /** What is left of a point after presence and the reflection in the floor. */
  float remains(vec3 world) {
    float a = present(world);
    if (uMirror > 0.5) { float below = uFloor - world.y; if (below < -1.0) discard; a *= exp(-max(below, 0.0) / uFade); }
    return a;
  }`;

/* ---------- motes ---------- */

export function makeMotes(look: BodyLook, count: number) {
  const at = new BufferAttribute(new Float32Array(count * 3), 3), seed = Float32Array.from({ length: count * 4 }, Math.random), g = new BufferGeometry();
  g.setAttribute('position', at);
  g.setAttribute('aSeed', new BufferAttribute(seed, 4));
  g.boundingSphere = new Sphere();
  const points = new Points(g, new ShaderMaterial({
    transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, uniforms: look,
    vertexShader: `
      attribute vec4 aSeed; uniform float uGather, uTime, uUnit, uMirror, uMotePixels; varying float vA, vTone;
      void main() {
        float g = clamp(uGather * 1.55 - aSeed.x * 0.5, 0.0, 1.0), away = (1.0 - g) * (1.0 - g), turn = aSeed.y * 6.283 + away * 2.4;
        vec3 p = position;
        p += vec3(cos(turn), sin(turn) * 0.8 + 0.55, sin(turn * 1.7) * 0.5) * away * (0.16 + 0.5 * aSeed.z);
        p.xy += 0.02 * vec2(sin(uTime * 1.1 + aSeed.w * 40.0), cos(uTime * 0.9 + aSeed.z * 40.0)) * (1.0 - g * 0.6);
        vA = smoothstep(0.02, 0.3, g) * (1.0 - smoothstep(0.66, 1.0, g)) * (0.35 + 0.65 * aSeed.w) * (1.0 - uMirror * 0.6);
        vTone = aSeed.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = vA > 0.003 ? max(2.0, uUnit * (0.012 + 0.03 * aSeed.z * aSeed.z) * uMotePixels) : 0.0;
      }`,
    fragmentShader: `
      varying float vA, vTone;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = exp(-d * d * 4.5) * vA; vec3 c = mix(${TURQ}, vec3(0.8, 1.0, 0.96), 0.25 + vTone * 0.5) * 1.15; gl_FragColor = vec4(c * a, a); }`,
  }));
  points.frustumCulled = false;
  points.renderOrder = 6;
  const spot = new Vector3(), back = new Object3D().matrixWorld.clone();
  return {
    points,
    /** Chooses places on the body as it stands now. Parts marked `motes` lend their points. */
    scatter(root: Object3D) {
      root.updateMatrixWorld(true);
      back.copy(root.matrixWorld).invert();
      const parts: Mesh[] = [];
      root.traverse((o) => { if (o instanceof Mesh && o.userData.motes) parts.push(o); });
      if (!parts.length) return;
      for (let i = 0; i < count; i++) {
        const m = parts[Math.floor(Math.random() * parts.length)]!, p = m.geometry.attributes.position as BufferAttribute;
        spot.fromBufferAttribute(p, Math.floor(Math.random() * p.count)).applyMatrix4(m.matrixWorld).applyMatrix4(back);
        at.setXYZ(i, spot.x, spot.y, spot.z);
      }
      at.needsUpdate = true;
    },
  };
}
