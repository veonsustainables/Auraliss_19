/** Only for checks: shows one character alone, from any side, on a plain ground, through the same picture pipeline as the site. Never part of the built site. */
import { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, ShaderMaterial, Vector3, WebGLRenderer } from 'three';
import { createPicture } from '../src/stage/picture';
import { makeStudio, TURQUOISE } from '../src/stage/shared/studio';
import { weather } from '../src/stage/weather';
import type { Living } from '../src/stage/characters/living';
import type { View } from '../src/stage/actor';
import type { Moment } from '../src/data/moments';

export interface Shot { who: 'ayam' | 'zyren'; w: number; h: number; /** What they do, feel and wear. */ ask?: Partial<Moment>; /** The second of the moment. */ at?: number; /** Degrees around and from above. */ around?: number; above?: number; ground?: [number, number, number]; box?: [number, number, number, number]; key?: number; rim?: number; day?: number }
let stage: Promise<Awaited<ReturnType<typeof open>>> | null = null;
async function open() {
  document.body.innerHTML = '<canvas style="position:fixed;left:0;top:0"></canvas><section style="position:fixed;inset:0"><div id="box" style="position:absolute"></div></section>';
  document.body.style.cssText = 'margin:0;background:#000';
  const canvas = document.querySelector('canvas')!, renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, stencil: false, depth: false });
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  const env = makeStudio(renderer), picture = createPicture(renderer, 4);
  const [{ AyamActor }, { ZyrenActor }] = await Promise.all([import('../src/stage/characters/ayam'), import('../src/stage/characters/zyren')]);
  return { renderer, picture, make: { ayam: () => new AyamActor(env, false) as Living, zyren: () => new ZyrenActor(env, false) as Living }, cast: new Map<string, Living>() };
}
export async function show(shot: Shot) {
  const s = await (stage ??= open()), { renderer, picture } = s, { w, h } = shot;
  renderer.setPixelRatio(1);
  renderer.setSize(w, h);
  picture.resize(w, h, 1);
  const box = document.querySelector<HTMLElement>('#box')!, [x, y, bw, bh] = shot.box ?? [0, 0.04, 1, 0.9];
  box.style.cssText = `position:absolute;left:${x * w}px;top:${y * h}px;width:${bw * w}px;height:${bh * h}px`;
  if (!s.cast.has(shot.who)) s.cast.set(shot.who, s.make[shot.who]());
  const actor = s.cast.get(shot.who)!, scene = new Scene(), LENS = 8, camera = new PerspectiveCamera(LENS, w / h, 100, 20000), far = h / 2 / Math.tan((LENS * Math.PI) / 360);
  camera.position.z = far;
  camera.near = far * 0.5;
  camera.far = far * 3;
  camera.updateProjectionMatrix();
  const key = new DirectionalLight(0xffffff, 1.5 * (shot.key ?? 1)), rim = new DirectionalLight(TURQUOISE, 1.7 * (shot.rim ?? 0.6)), fill = new HemisphereLight(0xffffff, 0x88a5a2, shot.ground && shot.ground[0] > 0.5 ? 1.3 : 0);
  key.position.set(-0.5, 1.1, 0.9);
  rim.position.set(0.6, 0.5, -0.75);
  scene.add(key, rim, fill, actor.root, actor.shadow);
  const air = { ...weather.still, key: shot.key ?? 1, rim: shot.rim ?? 0.6, auraX: 0.3, auraY: 0.1, floor: 0 };
  const view: View = { W: w, H: h, dt: 1 / 60, time: 0, pointer: { x: w / 2, y: h / 2, on: 0 }, quick: false, narrow: false, air, day: shot.day ?? (shot.ground && shot.ground[0] < 0.5 ? 0 : 1), ratio: 1 };
  const second = shot.at ?? 5, moment: Moment = { does: '', face: shot.who === 'ayam' ? 'calm' : 'smirk', pose: 'cross', ...shot.ask, ...(shot.ask?.outfit === 'sunglasses' && { outfit: 'none', beats: [{ at: 0.1, outfit: 'sunglasses' }] }), ends: [second] };
  actor.setMarks([{ el: box, section: document.querySelector('section')!, ask: {}, enter: 'here', moment, at: 1 }]);
  actor.root.rotation.set(0, 0, 0);
  actor.root.position.set(0, 0, 0);
  actor.update(view);
  // The character turns, the light stays: like the pictures.
  const a = ((shot.around ?? 0) * Math.PI) / 180, b = ((shot.above ?? 0) * Math.PI) / 180, middle = new Vector3(actor.spot.x, actor.floor + actor.height * actor.scale * 0.45, 0);
  actor.root.rotation.set(b, a, 0, 'XYZ');
  actor.root.updateMatrix();
  actor.root.position.copy(middle).sub(middle.clone().applyEuler(actor.root.rotation));
  actor.shadow.visible = !b && !a;
  actor.update(view);
  actor.shadow.visible = !b && !a;
  const g = shot.ground ?? [0.955, 0.958, 0.953];
  picture.air(new ShaderMaterial({ vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `void main() { gl_FragColor = vec4(${g.map((v) => v.toFixed(3)).join(',')}, 0.0); }`, depthTest: false }));
  picture.uniforms.uActors.value = 1;
  picture.uniforms.uDay.value = 0;
  picture.uniforms.uReflect.value = 0;
  picture.world(scene, camera, null);
  picture.show();
  return { error: renderer.getContext().getError(), visible: actor.visible, floor: actor.floor, scale: actor.scale, x: actor.spot.x, size: [innerWidth, innerHeight] };
}
(window as unknown as { lab: typeof show }).lab = show;
