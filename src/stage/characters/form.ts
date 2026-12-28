/** Shapes for the characters, built from formulas, and the smooth toy surface most of them have. Sizes are metres. */
import { BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, IcosahedronGeometry, Mesh, MeshPhysicalMaterial, Vector3, type MeshPhysicalMaterialParameters, type Texture } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp } from '../shared/motion';
import { common, SHADERS, TURQ, type BodyLook, type V3 } from './look';

/* ---------- soft forms: the distance from a point to a shape ---------- */

export type Form = (x: number, y: number, z: number) => number;
export const ball = (cx: number, cy: number, cz: number, rx: number, ry = rx, rz = rx): Form => (x, y, z) => {
  const ax = (x - cx) / rx, ay = (y - cy) / ry, az = (z - cz) / rz, k0 = Math.hypot(ax, ay, az), k1 = Math.hypot(ax / rx, ay / ry, az / rz);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
export const limb = (a: V3, b: V3, ra: number, rb = ra): Form => (x, y, z) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (ra + (rb - ra) * t);
};
/** Melts forms into one. `k` is how wide the joint is. */
export const melt = (k: number, ...forms: Form[]): Form => (x, y, z) => {
  let d = forms[0]!(x, y, z);
  for (let i = 1; i < forms.length; i++) { const e = forms[i]!(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; }
  return d;
};

/** Finishes a shape: how open each point is to the light, and up to two numbers for the painter. */
export function dress<T extends BufferGeometry>(g: T, open: (x: number, y: number, z: number, i: number) => number = () => 1, at?: (x: number, y: number, z: number, i: number) => [number, number]) {
  const p = g.attributes.position!, o = new Float32Array(p.count), a = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); o[i] = open(x, y, z, i); if (at) a.set(at(x, y, z, i), i * 2); }
  g.setAttribute('aOpen', new BufferAttribute(o, 1));
  if (at || !g.attributes.aAt) g.setAttribute('aAt', new BufferAttribute(a, 2));
  return g;
}

/** A closed skin around a form. Every point of it is seen from `from`. `push` adds fine relief along the skin. */
export function sculpt(form: Form, from: V3, detail: number, push?: Form) {
  const raw = new IcosahedronGeometry(1, detail);
  raw.deleteAttribute('uv');
  raw.deleteAttribute('normal');
  const g = mergeVertices(raw, 1e-5), dir = g.attributes.position!, n = dir.count, at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const dx = dir.getX(i), dy = dir.getY(i), dz = dir.getZ(i);
    let t = 0;
    for (let k = 0; k < 80; k++) { const d = form(from[0] + dx * t, from[1] + dy * t, from[2] + dz * t); if (d > -0.0002) break; t += Math.max(0.0004, -d * 0.9); }
    if (push) t += push(from[0] + dx * t, from[1] + dy * t, from[2] + dz * t);
    at.set([from[0] + dx * t, from[1] + dy * t, from[2] + dz * t], i * 3);
  }
  g.setAttribute('position', new BufferAttribute(at, 3));
  g.computeVertexNormals();
  return dress(g);
}

/** A tube along a line. `size` gives its two radii at a share of the way: across, and along `up`. */
export function sweep(points: V3[], closed: boolean, along: number, around: number, size: (k: number) => [number, number], up: (k: number, tangent: Vector3) => Vector3) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed, 'centripetal'), at: number[] = [], index: number[] = [], uv: number[] = [], t = new Vector3(), c = new Vector3(), u = new Vector3(), s = new Vector3();
  for (let i = 0; i <= along; i++) {
    const k = i / along;
    curve.getPointAt(k % (closed ? 1 : 1.0001), c);
    curve.getTangentAt(k % (closed ? 1 : 1.0001), t);
    u.copy(up(k, t)).addScaledVector(t, -u.dot(t)).normalize();
    s.crossVectors(u, t);
    const [a, b] = size(k);
    for (let j = 0; j <= around; j++) { const f = (j / around) * Math.PI * 2, x = Math.cos(f) * a, y = Math.sin(f) * b; at.push(c.x + s.x * x + u.x * y, c.y + s.y * x + u.y * y, c.z + s.z * x + u.z * y); uv.push(k, j / around); }
  }
  for (let i = 0; i < along; i++) for (let j = 0; j < around; j++) { const q = i * (around + 1) + j, r = q + around + 1; index.push(q, q + 1, r, q + 1, r + 1, r); }
  return grid(at, index, uv);
}
/** A surface from a formula of u and v (0 to 1). Its light is worked out from the formula, so fine edges stay crisp on a coarse grid. `round`: u closes on itself. `e` is the step the light is measured over: larger is softer. */
export function skin(at: (u: number, v: number) => V3, nu: number, nv: number, round = false, e = 5e-4) {
  const spot: number[] = [], light: number[] = [], index: number[] = [], uv: number[] = [], a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, w = Math.min(1 - e * 4, v), u0 = round ? u - e : Math.max(0, u - e), u1 = round ? u + e : Math.min(1, u + e), v0 = Math.max(0, w - e), v1 = Math.min(1, w + e);
    a.set(...at(u1, w)).sub(c.set(...at(u0, w)));
    b.set(...at(u, v1)).sub(c.set(...at(u, v0)));
    a.cross(b).normalize();
    spot.push(...at(u, v));
    light.push(a.x, a.y, a.z);
    uv.push(u, v);
    if (i < nu && j < nv) { const q = i * (nv + 1) + j, r = q + nv + 1; index.push(q, r, q + 1, q + 1, r, r + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(spot), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(light), 3));
  g.setAttribute('aAt', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  return dress(g);
}
/** Normals are taken from the shape itself, and points that share a place share one, so no seam shows. */
function grid(at: number[], index: number[], uv: number[]) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const p = g.attributes.position!, n = g.attributes.normal!, same = new Map<string, number[]>();
  for (let i = 0; i < p.count; i++) { const key = `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`, l = same.get(key); if (l) l.push(i); else same.set(key, [i]); }
  for (const l of same.values()) if (l.length > 1) { let x = 0, y = 0, z = 0; for (const i of l) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const m = Math.hypot(x, y, z) || 1; for (const i of l) n.setXYZ(i, x / m, y / m, z / m); }
  g.setAttribute('aAt', new BufferAttribute(new Float32Array(uv), 2));
  return dress(g);
}

/**
 * A sheet with a thickness and a soft rim, such as cloth or a collar. `at` gives a point for u and v from 0 to 1.
 * The painter reads u in aAt.x. aAt.y is v on the outside, 2 + v on the lining and 1.5 on the rim of the hem.
 */
export function sheet(at: (u: number, v: number) => V3, nu: number, nv: number, thick: number | ((u: number, v: number) => number)) {
  const spot: number[] = [], index: number[] = [], uv: number[] = [], a = new Vector3(), b = new Vector3(), c = new Vector3(), e = 1e-3, size = typeof thick === 'number' ? () => thick : thick;
  const normal = (u: number, v: number) => { const u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e); a.set(...at(u1, v)).sub(c.set(...at(u0, v))); b.set(...at(u, v1)).sub(c.set(...at(u, v0))); return a.cross(b).normalize().clone(); };
  // Around the sheet in the direction of v: outside, over the hem, inside, and over the top.
  const ring: [number, number, number][] = [], lip = 4;
  for (let j = 0; j <= nv; j++) ring.push([j / nv, 1, j / nv]);
  for (let j = 1; j < lip; j++) ring.push([1, Math.cos((j / lip) * Math.PI), 1.5]);
  for (let j = nv; j >= 0; j--) ring.push([j / nv, -1, 2 + j / nv]);
  for (let i = -1; i <= nu + 1; i++) {
    const u = clamp(i / nu), end = i < 0 || i > nu;
    for (const [v, side, mark] of ring) {
      const n = normal(u, v), p = at(u, v), t = size(u, v) / 2, over = Math.sqrt(Math.max(0, 1 - side * side)), q = at(u, 1 - 1e-2), r = at(u, 1);
      const down = over ? a.set(r[0] - q[0], r[1] - q[1], r[2] - q[2]).normalize() : a.set(0, 0, 0), w = end ? 0 : side;
      spot.push(p[0] + n.x * w * t + down.x * over * t, p[1] + n.y * w * t + down.y * over * t, p[2] + n.z * w * t + down.z * over * t);
      uv.push(u, mark);
    }
  }
  const m = ring.length;
  for (let i = 0; i < nu + 2; i++) for (let j = 0; j < m; j++) { const q = i * m + j, q1 = i * m + ((j + 1) % m), r = q + m, r1 = q1 + m; index.push(q, r, q1, q1, r, r1); }
  return grid(spot, index, uv);
}

/** A capsule that the shader bends into an arm or a leg: y runs from 0 at the first joint to 1 at the last. */
export const soft = (around: number, along: number, caps = 7) => { const g = new CapsuleGeometry(1, 1, caps, around, along); g.translate(0, 0.5, 0); g.deleteAttribute('uv'); return dress(g); };

/* ---------- the surface ---------- */

export interface Finish {
  /** GLSL with `vec3 shape(vec3 p)`, which bends the resting shape. The surface follows it, normals included. */
  shape?: string;
  /** GLSL that changes `tint` (linear colour). It knows vRest (the resting point), vAt and vOpen. */
  tint?: string;
  /** GLSL that adds light to `glow`. */
  glow?: string;
  declare?: string;
  uniforms?: Record<string, { value: unknown }>;
  /** Which of the round shapes in `uNear` keep light away from this part. */
  near?: number[];
  /** The neighbours only shade the lining of a sheet. An arm under the cape leaves no mark on its outside. */
  inside?: boolean;
  /** How strongly the turquoise edge light and the warm light from the other side show. */
  edge?: number; warm?: number;
  /** Colour of the light around the edge, if it is not the brand turquoise. */
  rim?: string;
  /** Broad soft light from both sides, as in a photo studio. */
  broad?: number;
  /** 0 to 1: keeps its own colour, however turquoise the room is. */
  own?: number;
}
/** Smooth vinyl, or anything that only needs other numbers: it bends, is shaded by its neighbours and keeps its own colour. */
export function vinyl(look: BodyLook, env: Texture, params: MeshPhysicalMaterialParameters, f: Finish = {}) {
  const material = new MeshPhysicalMaterial({ envMap: env, ...params });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, look, f.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float aOpen; attribute vec2 aAt; varying float vOpen; varying vec2 vAt; varying vec3 vRest, vPlace;\n${f.shape ?? 'vec3 shape(vec3 p) { return p; }'}`)
      .replace('#include <beginnormal_vertex>', f.shape ? `
        vec3 shaped = shape(position), side1 = normalize(abs(normal.y) < 0.9 ? cross(normal, vec3(0.0, 1.0, 0.0)) : cross(normal, vec3(1.0, 0.0, 0.0))), side2 = cross(normal, side1);
        vec3 objectNormal = normalize(cross(shape(position + side1 * 0.004) - shaped, shape(position + side2 * 0.004) - shaped));` : 'vec3 shaped = position; vec3 objectNormal = normal;')
      .replace('#include <begin_vertex>', 'vec3 transformed = shaped; vOpen = aOpen; vAt = aAt; vRest = position;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vOpen; varying vec2 vAt; varying vec3 vRest, vPlace; uniform vec4 uNear[${SHADERS}];
        #define OWN ${(f.own ?? 0).toFixed(2)}
        #define GREY vec3(0.4, 0.38, 0.22)
        ${common}
        ${f.declare ?? ''}
        /** How much light one round neighbour takes away. */
        float hide(vec4 s, vec3 n) { vec3 d = s.xyz - vPlace; float l = length(d), h = max(l / s.w, 1.0); return clamp(dot(n, d / l) * 0.75 + 0.25, 0.0, 1.0) / (h * h); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 tint = diffuseColor.rgb;\n${f.tint ?? ''}\ndiffuseColor.rgb = tint;`)
      .replace('#include <emissivemap_fragment>', `
        vec3 glow = vec3(0.0); vec3 eyeWay = normalize(vViewPosition); float facing = clamp(dot(normal, eyeWay), 0.0, 1.0), edge = pow(1.0 - facing, 2.2);
        float clear = vOpen; ${(f.near ?? []).map((i) => `clear *= 1.0 - 0.85 * hide(uNear[${i}], normal)${f.inside ? ' * step(1.9, vAt.y)' : ''};`).join(' ')}
        glow += ${f.rim ?? TURQ} * (0.16 + tint * 0.75) * edge * smoothstep(-0.15, 0.75, dot(normal, normalize(uFrom))) * uRim * ${(f.edge ?? 1).toFixed(2)} * mix(clear, 1.0, 0.2);
        glow += vec3(1.0, 0.6, 0.4) * (0.05 + tint * 0.4) * edge * smoothstep(0.05, 0.85, -normal.x) * uKey * ${(0.5 * (f.warm ?? 1)).toFixed(2)} * clear;
        ${f.broad ? `glow += (${f.rim ?? TURQ} * (0.05 + min(tint, vec3(0.08)) * 3.4) * pow(smoothstep(0.0, 1.0, dot(normal, vec3(0.93, 0.28, -0.1))), 1.6) * uRim + vec3(1.0, 0.72, 0.58) * (0.012 + min(tint, vec3(0.08)) * 1.9) * pow(smoothstep(0.1, 1.0, dot(normal, vec3(-0.92, 0.32, 0.1))), 1.6) * uKey + tint * 0.42 * uKey * facing * (0.75 + 0.25 * normal.y)) * clear * ${f.broad.toFixed(2)};` : ''}
        // Dark clothes stand out from the dark by a soft light around their edge, and white clothes from the light by a soft shade.
        float light1 = dot(tint, vec3(0.3, 0.59, 0.11)), dim = 1.0 - smoothstep(0.02, 0.16, light1), turned = 1.0 - facing;
        glow += vec3(0.055, 0.17, 0.158) * dim * (turned * turned * 0.8 + 0.018) * (1.0 - uDay) * uRim * (0.35 + 0.65 * vOpen);
        float outline = uDay * smoothstep(0.3, 0.6, light1) * (0.1 + 0.9 * smoothstep(0.12, 0.85, turned));
        ${f.glow ?? ''}
        totalEmissiveRadiance += glow * (1.0 - 0.6 * outline);`)
      .replace('#include <aomap_fragment>', `
        float open = clear * clear; vec3 shade = mix(vec3(1.0), vec3(0.3, 0.44, 0.46), outline);
        reflectedLight.directDiffuse *= shade; reflectedLight.indirectDiffuse *= shade;
        reflectedLight.directDiffuse *= mix(clear, 1.0, 0.3); reflectedLight.directSpecular *= mix(open, 1.0, 0.2);
        reflectedLight.indirectDiffuse *= open; reflectedLight.indirectSpecular *= mix(open, 1.0, 0.08);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= mix(open, 1.0, 0.15);
          clearcoatSpecularIndirect = mix(clearcoatSpecularIndirect, vec3(dot(clearcoatSpecularIndirect, GREY)), OWN);
          clearcoatSpecularDirect = mix(clearcoatSpecularDirect, vec3(dot(clearcoatSpecularDirect, GREY)), OWN);
        #endif
        reflectedLight.directSpecular = mix(reflectedLight.directSpecular, vec3(dot(reflectedLight.directSpecular, GREY)), OWN);
        reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, vec3(dot(reflectedLight.indirectSpecular, GREY)), OWN);
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, tint * dot(reflectedLight.indirectDiffuse, GREY) / max(dot(tint, GREY), 0.001), OWN);
        reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, tint * dot(reflectedLight.directDiffuse, GREY) / max(dot(tint, GREY), 0.001), OWN);`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor *= remains(vPlace);');
  };
  const key = [f.shape, f.tint, f.glow, f.declare, (f.near ?? []).join(), f.edge, f.warm, f.own, f.rim, f.broad, f.inside].join('|');
  material.customProgramCacheKey = () => key;
  return material;
}
/** A part of a body. */
export function part(geometry: BufferGeometry, material: ConstructorParameters<typeof Mesh>[1]) {
  const m = new Mesh(geometry, material);
  // The shader moves the points, so the box around the resting shape says nothing about where it is seen.
  m.frustumCulled = false;
  return m;
}
