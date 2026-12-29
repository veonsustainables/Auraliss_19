/**
 * What Ayam and Zyren have in common. A moment of theirs is acted once, out of sight, and written down as a clip.
 * On the page the scroll position says which second of the clip is shown, so a jump shows the right pose at once.
 *
 * On top of that lies a second, small layer that never touches the first: breathing, blinking, eyes that follow the mouse or a finger,
 * and clothes and jelly that swing after what the scroll has moved. When the scroll stops, only this layer goes on.
 */
import { Group, Mesh, PlaneGeometry, ShaderMaterial, AdditiveBlending } from 'three';
import type { Beat, Moment } from '../../data/moments';
import { glide, howFar } from '../../lib/moment';
import { Actor, type MarkData, type View } from '../actor';
import type { ActorName } from '../score';
import { clamp, follow, mix } from '../shared/motion';
import { Clip } from './clip';
import type { BodyLook } from './look';

/** 0 at a, 1 at b, soft at both ends. Also works when a is larger than b. */
export const ramp = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How far the lids are down, `t` seconds after a blink began: quick to close, slower to open. */
export const lids = (t: number) => (t < 0 ? 0 : t < 0.075 ? ramp(0, 0.075, t) : t < 0.11 ? 1 : 1 - ramp(0.11, 0.29, t));

/** The room a moment has, in metres: the width of its mark. */
export interface Room { wide: number }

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
  private next = 0;
  private readonly beats: Beat[];
  constructor(moment: Moment, private room: Room) {
    this.now = { yaw: moment.yaw ?? 0, look: moment.look ?? ([0, 0] as readonly [number, number]), pose: moment.pose ?? 'rest', face: moment.face, tilt: 0, sunglasses: false };
    this.beats = [...(moment.beats ?? [])].sort((a, b) => a.at - b.at);
    const [x, z] = moment.stands ?? [0, 0];
    this.way = new Way(moment.start !== undefined ? this.place(moment.start) : x, z);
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
      if (b.x !== undefined || b.z !== undefined || b.share !== undefined) this.way.go(b.share !== undefined ? this.place(b.share) : (b.x ?? this.way.goal.x), b.z ?? this.way.goal.z, t, b.over ?? 1.3);
    }
    return this.beats.slice(from, this.next);
  }
}

/** Blinks now and then, never twice in the same rhythm, and when the face changes. A blink always ends by itself, so the eyes are open again whenever the scroll stops. */
class Blink {
  private left = 1.6; private since = 9; private seed: number;
  constructor(seed: number) { this.seed = seed; }
  now() { if (this.since > 0.3) this.since = 0; }
  step(dt: number) {
    this.since += dt; this.left -= dt;
    if (this.left < 0) { this.seed = (this.seed * 16807) % 2147483647; this.left = 2.2 + (this.seed / 2147483647) * 3.6; this.since = 0; }
    return lids(this.since);
  }
}

/** At most this much is added to the head for the mouse: together less than 10 degrees. */
const HEAD_X = (8.2 * Math.PI) / 180, HEAD_Y = (5 * Math.PI) / 180;

export abstract class Living extends Actor {
  /** Everything that turns and walks, in metres. */
  readonly body3 = new Group();
  protected readonly pool;
  /** Every value of the picture shown now. */
  protected abstract readonly now: Float32Array;
  private clips = new WeakMap<Moment, Map<string, Clip>>();
  /** For tests: which moment, how far it has come (0 to 1), and its second. */
  readonly shown = { moment: null as Moment | null, far: 0, second: 0 };
  /**
   * The small layer on top. `still`: it is switched off, for pictures and comparisons. `jump`: the picture is another one than a frame ago.
   * `gust`: how fast the page is scrolled, 0 to 1. `on`: how much the mouse counts. `eyeX` and `eyeY` go from -1 to 1, `headX` and `headY` are angles, `shut` closes the lids.
   */
  readonly live = { still: true, dt: 0, time: 0, jump: true, gust: 0, on: 0, eyeX: 0, eyeY: 0, headX: 0, headY: 0, shut: 0 };
  private blink: Blink;

  constructor(name: ActorName, readonly look: BodyLook, height: number, width: number, pool: string) {
    super(name, [look], height, width);
    this.pool = lightPool(pool);
    this.root.add(this.body3, this.pool);
    this.blink = new Blink(name.length * 7919);
  }
  /** Acts the whole moment and writes it down. */
  protected abstract record(moment: Moment, room: Room): Clip;
  /** Shows the values in `now`, and the small layer on top of them. */
  protected abstract show(moment: Moment, view: View): void;

  private clip(moment: Moment, room: Room) {
    let mine = this.clips.get(moment);
    if (!mine) this.clips.set(moment, (mine = new Map()));
    // Only a moment that uses the room is different in another window.
    const free = moment.start !== undefined || moment.beats?.some((b) => b.share !== undefined), key = free ? room.wide.toFixed(2) : '';
    let clip = mine.get(key);
    if (!clip) { if (mine.size > 6) mine.clear(); mine.set(key, (clip = this.record(moment, room))); }
    return clip;
  }
  /** Writes down every moment of the page, so that nothing has to be worked out while scrolling. */
  override setMarks(marks: MarkData[]) { super.setMarks(marks); this.live.jump = true; for (const m of marks) if (m.moment) { const r = m.el.getBoundingClientRect(); if (r.height) this.clip(m.moment, this.space(r)); } }
  private space(r: DOMRect): Room { return { wide: r.width / (r.height / this.height) }; }

  update(view: View) {
    const { W, H } = view, before = this.mark, live = this.live;
    let mark: MarkData | null = null, rect: DOMRect | null = null;
    // They are never in two places. Who has not left the window yet stays, and the next place waits until then.
    for (const m of this.marks) {
      const r = m.el.getBoundingClientRect();
      // Hops, hats and the reflection under the feet reach a little further than the mark.
      if (!r.height || !m.moment || r.bottom < -r.height * 0.3 || r.top > H + r.height * 0.05) continue;
      if (mark && rect!.bottom > 0) break;
      mark = m; rect = r;
    }
    this.mark = mark;
    this.present(!!mark);
    if (!mark || !rect) return;
    const moment = mark.moment!, p = mark.at ?? howFar(mark.el), second = p * moment.ends, still = view.still || mark.at !== undefined;
    // Before the hold they stand in the first pose, and after it in the last one.
    if (!still) {
      const was = this.shown.second;
      live.jump ||= mark !== before || Math.abs(second - was) > 0.7;
      if (!live.jump && moment.beats?.some((b) => b.face && b.at > Math.min(was, second) && b.at <= Math.max(was, second))) this.blink.now();
      live.dt = view.dt; live.time = view.time;
      live.gust += (clamp(Math.abs(view.flow) / Math.max(view.dt, 0.004) / (H * 3.2)) - live.gust) * follow(live.gust > 0.02 ? 5 : 9, view.dt);
      live.shut = this.blink.step(view.dt);
    }
    live.still = still;
    Object.assign(this.shown, { moment, far: p, second });
    this.scale = rect.height / this.height;
    this.floor = H / 2 - rect.bottom;
    this.spot.set(rect.left + rect.width / 2 - W / 2, this.floor, 0);
    this.clip(moment, this.space(rect)).setTime(second, this.now);
    this.light(view, still ? second : view.time);
    this.show(moment, view);
    if (!still) live.jump = false;
    this.ground(H, (mark.section as HTMLElement).dataset.ground === 'light');
  }

  /**
   * Eyes and head on the mouse or the finger. `x`, `high`: the middle of the face, in metres from the place he or she stands on. `yaw`: which way it is turned.
   * What comes out is how far the eyes and the head go, seen from that face: whoever has turned to the left has to look to the right to meet a mouse in the middle.
   */
  protected watch(view: View, x: number, high: number, yaw: number) {
    const live = this.live, { aim, dt } = view;
    if (live.still) return;
    const far = view.H * 0.6, side = Math.atan2(aim.x - view.W / 2 - (this.spot.x + x * this.scale), far), up = Math.atan2(view.H / 2 - aim.y - (this.floor + high * this.scale), far), off = Math.atan2(Math.sin(side - yaw), Math.cos(side - yaw));
    // Someone who has turned far to one side still needs room to look both ways, so the turn counts only in part.
    const turned = Math.atan2(Math.sin(yaw), Math.cos(yaw)), way = Math.abs(off) > 1.7 ? off : side - turned * 0.5;
    // With the back to the mouse there is nothing to see.
    const seen = 1 - ramp(1.7, 2.3, Math.abs(off)), eyes = live.jump && live.on < 0.02 ? 1 : follow(11, dt), head = live.jump && live.on < 0.02 ? 1 : follow(5, dt), soft = (v: number, w: number) => v / Math.sqrt(v * v + w * w);
    live.on += (aim.on * seen - live.on) * follow(aim.on ? 7 : 3.4, dt);
    live.eyeX += (soft(way, 0.42) - live.eyeX) * eyes;
    live.eyeY += (soft(up, 0.26) - live.eyeY) * eyes;
    live.headX += (HEAD_X * soft(off, 0.6) * aim.on * seen - live.headX) * head;
    live.headY += (HEAD_Y * soft(up, 0.4) * aim.on * seen - live.headY) * head;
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
