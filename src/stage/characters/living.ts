/**
 * What Ayam and Zyren have in common. A moment of theirs is acted once, out of sight, and written down as a clip.
 * On the page the scroll position says which second of the clip is shown. No clock, no chance and no cursor has a part in it.
 */
import { Group, Mesh, PlaneGeometry, ShaderMaterial, AdditiveBlending } from 'three';
import type { Beat, Moment } from '../../data/moments';
import { glide, howFar } from '../../lib/moment';
import { Actor, type MarkData, type View } from '../actor';
import type { ActorName } from '../score';
import { clamp, mix } from '../shared/motion';
import { Clip } from './clip';
import type { BodyLook } from './look';

/** 0 at a, 1 at b, soft at both ends. Also works when a is larger than b. */
export const ramp = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How far the lids are down, `t` seconds after a blink began: quick to close, slower to open. */
export const lids = (t: number) => (t < 0 ? 0 : t < 0.075 ? ramp(0, 0.075, t) : t < 0.11 ? 1 : 1 - ramp(0.11, 0.29, t));

/** The room a moment has, in metres: the width of its mark, and how far it is from the middle of the mark to just outside the window. */
export interface Room { wide: number; out: number }

/** A way from one place to the next, with a soft start and a soft end. */
class Way {
  private from = { x: 0, z: 0 }; private to = { x: 0, z: 0 }; private start = 0; private over = 1;
  readonly at = { x: 0, z: 0 }; readonly speed = { x: 0, z: 0 };
  constructor(x: number, z: number) { this.at.x = this.from.x = this.to.x = x; this.at.z = this.from.z = this.to.z = z; }
  go(x: number, z: number, start: number, over: number) { Object.assign(this.from, this.at); Object.assign(this.to, { x, z }); this.start = start; this.over = over; }
  step(t: number, dt: number) {
    const k = glide((t - this.start) / this.over), x = mix(this.from.x, this.to.x, k), z = mix(this.from.z, this.to.z, k);
    this.speed.x = (x - this.at.x) / dt; this.speed.z = (z - this.at.z) / dt;
    this.at.x = x; this.at.z = z;
    return Math.hypot(this.to.x - x, this.to.z - z);
  }
  /** The place at the end of the way. */
  get goal() { return this.to; }
}

/** Reads a moment like a part in a play: what counts now, and what begins at this second. */
export class Part {
  readonly now;
  readonly way: Way;
  /** Which side they come from: -1, 1, or 0. */
  readonly side: number;
  private next = 0;
  private readonly beats: Beat[];
  constructor(moment: Moment, private room: Room, /** How far they come in from the side, in metres, and the seconds it takes. */ near: number, over: number) {
    this.now = { yaw: moment.yaw ?? 0, look: moment.look ?? ([0, 0] as readonly [number, number]), pose: moment.pose ?? 'rest', face: moment.face, tilt: 0, sunglasses: false };
    this.beats = [...(moment.beats ?? [])].sort((a, b) => a.at - b.at);
    this.side = moment.from === 'left' ? -1 : moment.from === 'right' ? 1 : 0;
    this.way = new Way(moment.start !== undefined ? this.place(moment.start) : this.side * (moment.far ? room.out : near), 0);
    if (this.side) this.way.go(0, 0, moment.wait ?? 0.1, moment.far ? Math.max(over, room.out * 1.1) : over);
  }
  private place(share: number) { return (share - 0.5) * this.room.wide; }
  /** Everything that begins at this second. */
  begin(t: number) {
    const from = this.next;
    while (this.next < this.beats.length && this.beats[this.next]!.at <= t) {
      const b = this.beats[this.next++]!, n = this.now;
      if (b.yaw !== undefined) n.yaw = b.yaw;
      if (b.look) n.look = b.look;
      if (b.pose) n.pose = b.pose;
      if (b.face) n.face = b.face;
      if (b.tilt !== undefined) n.tilt = b.tilt;
      if (b.outfit === 'sunglasses') n.sunglasses = true;
      if (b.x !== undefined || b.z !== undefined || b.share !== undefined) this.way.go(b.share !== undefined ? this.place(b.share) : (b.x ?? this.way.at.x), b.z ?? this.way.at.z, t, b.over ?? 1.4);
    }
    return this.beats.slice(from, this.next);
  }
}

export abstract class Living extends Actor {
  /** Everything that turns and walks, in metres. */
  readonly body3 = new Group();
  protected readonly pool;
  /** Every value of the picture shown now. */
  protected abstract readonly now: Float32Array;
  private clips = new WeakMap<Moment, Map<string, Clip>>();
  /** For tests: which moment, how far it has come, and its second. */
  readonly shown = { moment: null as Moment | null, far: 0, second: 0 };

  constructor(name: ActorName, readonly look: BodyLook, height: number, width: number, pool: string) {
    super(name, [look], height, width);
    this.pool = lightPool(pool);
    this.root.add(this.body3, this.pool);
  }
  /** Acts the whole moment and writes it down. */
  protected abstract record(moment: Moment, room: Room): Clip;
  /** Shows the values in `now`. */
  protected abstract show(moment: Moment, view: View): void;

  private clip(moment: Moment, room: Room) {
    let mine = this.clips.get(moment);
    if (!mine) this.clips.set(moment, (mine = new Map()));
    // Only a moment that uses the room is different in another window.
    const free = moment.far || moment.start !== undefined || moment.beats?.some((b) => b.share !== undefined), key = free ? `${room.wide.toFixed(2)} ${room.out.toFixed(2)}` : '';
    let clip = mine.get(key);
    if (!clip) { if (mine.size > 6) mine.clear(); mine.set(key, (clip = this.record(moment, room))); }
    return clip;
  }
  /** Writes down every moment of the page, so that nothing has to be worked out while scrolling. */
  override setMarks(marks: MarkData[]) { super.setMarks(marks); for (const m of marks) if (m.moment) { const r = m.el.getBoundingClientRect(); if (r.height) this.clip(m.moment, this.space(r)); } }
  private space(r: DOMRect): Room {
    const s = r.height / this.height, middle = r.left + r.width / 2;
    return { wide: r.width / s, out: (Math.min(Math.max(0, middle), Math.max(0, innerWidth - middle)) / s) + this.width * 0.6 };
  }

  update(view: View) {
    const { W, H } = view;
    let mark: MarkData | null = null, rect: DOMRect | null = null;
    // They are never in two places. Who has not left the window yet stays, and the next place waits until then.
    for (const m of this.marks) {
      const r = m.el.getBoundingClientRect();
      // Hops, hats and the reflection under the feet reach a little further than the mark.
      if (!r.height || !m.moment || r.bottom < -r.height * 0.3 || r.top > H + r.height * 0.05) continue;
      if (mark && rect!.bottom > 0) break;
      mark = m; rect = r;
    }
    const p = mark ? (mark.at ?? howFar(mark.el)) : 0;
    this.mark = mark;
    this.present(p > 0);
    if (!p || !mark || !rect) return;
    const moment = mark.moment!, { ends } = moment, i = Math.min(ends.length - 1, Math.floor(p)), second = mix(i ? ends[i - 1]! : 0, ends[i]!, clamp(p - i));
    Object.assign(this.shown, { moment, far: p, second });
    this.scale = rect.height / this.height;
    this.floor = H / 2 - rect.bottom;
    this.spot.set(rect.left + rect.width / 2 - W / 2, this.floor, 0);
    this.clip(moment, this.space(rect)).setTime(second, this.now);
    this.light(view, second);
    this.show(moment, view);
    this.ground(H, (mark.section as HTMLElement).dataset.ground === 'light');
  }

  /** The light of this place on the page. */
  private light({ air, day, W, H, ratio }: View, second: number) {
    const u = this.look;
    u.uTime.value = second;
    u.uPixels.value = ratio;
    u.uDay.value = day;
    u.uKey.value = clamp(0.5 + air.key * 0.5, 0.7, 1.15);
    u.uRim.value = clamp(air.rim, 0.75, 1.15);
    // The edge light comes from one side, the same for both of them, and leans a little toward the aura of the section.
    const dy = air.auraY * H - (this.floor + this.height * this.scale * 0.6), lean = clamp((air.auraX * W * 0.5 - this.spot.x) / (W * 0.5), -1, 1);
    u.uFrom.value.set(0.86 + lean * 0.12, 0.26 + clamp(dy / H) * 0.2, -0.42).normalize();
  }
  /** High on the page the camera sees them from below. They lean toward it by the same angle, so their faces always meet you. */
  protected lean(view: View) { return Math.atan2(this.floor + this.height * this.scale * 0.6, view.H * 2.083) * 0.85; }
  /** Near the height of the eye the floor is seen from its edge, and a shadow on it would be a line. */
  protected grounding(view: View) { return ramp(0.02, 0.2, -this.floor / view.H); }

  protected override get turned() { return this.body3; }
  override reflect(on: boolean) { super.reflect(on); this.pool.visible = !on; }
}

/** Light on the floor around the feet. `glow` is GLSL: the colour and strength at a distance `d` from the middle. */
function lightPool(glow: string) {
  const mesh = new Mesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: AdditiveBlending, uniforms: { uPower: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uPower; void main() { float d = length(vP); gl_FragColor = vec4(${glow} * uPower * smoothstep(1.0, 0.5, d), 0.0); }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}
