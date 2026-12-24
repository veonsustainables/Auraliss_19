/**
 * Zyren, the Super Admin: a small, calm figure in a hood, with a long coat and a cape that always arrive a little later than she does.
 * She plants her feet and walks step by step, turns all the way round, and lets go of her crossed arms when there is something to show.
 */
import { AdditiveBlending, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Texture } from 'three';
import type { View } from '../actor';
import type { Direction } from '../score';
import { clamp, follow, mix, Spring, wander } from '../shared/motion';
import type { ZyrenFace } from '../../data/expressions';
import { INK_KEYS, zyrenFaces, type InkFace } from './faces';
import { buildZyren, CHEST, HIP, SHOULDER, type Figure } from './figure';
import { Hologram } from './hologram';
import { between, Blink, Living, ramp, Whim } from './living';
import { makeLook, TURQ, type V3 } from './look';
import { glasses, wear, type Piece } from './wear';

/** Elbow and wrist of each arm, her right one first, and how the hand is turned. */
interface Reach { elbow: V3; wrist: V3; hand: V3 }
const POSES = {
  cross: [{ elbow: [-0.182, 0.722, 0.07], wrist: [0.052, 0.78, 0.17], hand: [0.2, 0.85, 1.5] }, { elbow: [0.198, 0.716, 0.05], wrist: [-0.02, 0.742, 0.13], hand: [0, 0, -1.4] }],
  rest: [{ elbow: [-0.196, 0.7, -0.02], wrist: [-0.212, 0.535, 0.055], hand: [0.1, 0, -0.06] }, { elbow: [0.196, 0.7, -0.02], wrist: [0.212, 0.535, 0.055], hand: [0.1, 0, 0.06] }],
  show: [{ elbow: [-0.226, 0.728, 0.075], wrist: [0.02, 0.75, 0.18], hand: [0.25, 0.2, 1.25] }, { elbow: [0.24, 0.735, 0.05], wrist: [0.372, 0.872, 0.17], hand: [-0.5, 0.3, 2.5] }],
  think: [{ elbow: [-0.165, 0.74, 0.15], wrist: [-0.03, 0.93, 0.2], hand: [-0.3, 0.2, 2.9] }, { elbow: [0.226, 0.705, 0.07], wrist: [-0.055, 0.7, 0.165], hand: [0, 0, -1.45] }],
  point: [{ elbow: [-0.236, 0.77, 0.09], wrist: [-0.4, 0.9, 0.18], hand: [-0.3, 0, -2.1] }, { elbow: [0.226, 0.712, 0.06], wrist: [0.0, 0.725, 0.16], hand: [0, 0, -1.4] }],
  read: [{ elbow: [-0.212, 0.712, 0.09], wrist: [-0.11, 0.79, 0.262], hand: [-0.7, 0, 2.3] }, { elbow: [0.205, 0.69, 0.05], wrist: [0.115, 0.64, 0.235], hand: [-1.1, 0, -1.6] }],
} as const satisfies Record<string, readonly [Reach, Reach]>;
type Pose = keyof typeof POSES;

interface Arm { elbow: Spring[]; wrist: Spring[]; turn: Spring[] }
interface Leg { side: number; planted: Vector3; from: Vector3; to: Vector3; step: number; time: number }

/** Length of thigh and shin, height of the ankle, and where the feet stand. */
const THIGH = 0.263, SHIN = 0.272, ANKLE = 0.055, WIDE = 0.14, PELVIS = 0.6;
const v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), v4 = new Vector3(), v5 = new Vector3();

export class ZyrenActor extends Living {
  private figure: Figure;
  private hologram = new Hologram();
  /** Lab glasses and sunglasses, and how far they and the white coat are on. */
  private pieces: { clear: Piece; dark: Piece };
  private worn = { clear: new Spring(0, 6, 0.8), dark: new Spring(0, 5, 0.62), coat: new Spring(0, 3, 1) };
  private shown = 0;
  private pool = lightPool();
  private at = { x: 0, z: 0, yaw: 0 };
  private goal = { x: 0, z: 0, yaw: 0, pace: 0.5 };
  private velocity = new Vector3();
  private turning = 0;
  private arms: Arm[] = POSES.cross.map((r) => ({ elbow: r.elbow.map((v) => new Spring(v, 5.4, 0.86)), wrist: r.wrist.map((v) => new Spring(v, 6, 0.8)), turn: r.hand.map((v) => new Spring(v, 6, 0.85)) }));
  private legs: Leg[] = [-1, 1].map((side) => ({ side, planted: new Vector3(), from: new Vector3(), to: new Vector3(), step: -1, time: 0.5 }));
  private weight = 0.5;
  /** 1 while she stands: feet apart, as in the pictures. 0 while she walks. */
  private stood = 1;
  private sway = new Spring(0, 2.6, 0.9);
  private twist = new Spring(0, 3.4, 0.8);
  private turn = new Spring(0, 5.2, 0.85);
  private nod = new Spring(0, 5.4, 0.8);
  private tilt = new Spring(0, 3.4, 0.8);
  private tall = new Spring(PELVIS, 6, 0.8);
  private bow = new Spring(0, 4, 0.9);
  private spin = new Spring(0, 3.4, 1);
  /** The hem hangs on springs: across, along, and up. */
  private hemX = new Spring(0, 4.4, 0.42);
  private hemZ = new Spring(0, 4.4, 0.42);
  private hemY = new Spring(0, 5, 0.5);
  private flare = new Spring(0, 4.4, 0.4);
  private stride = 0;
  private breath = between(0, 6);
  private pupils = { x: 0, y: 0 };
  private blink = new Blink(1.25);
  private nodded = -9;
  private flared = -9;
  private open = new Spring(0, 4, 0.9);
  private face: InkFace | null = null;
  private feel = { face: 'smirk' as ZyrenFace, until: -1 };
  private own = { what: 'rest' as 'rest' | 'step' | 'turn' | 'read' | 'show' | 'think', until: 0, x: 0, yaw: 0 };
  private whims = { own: new Whim(5, 12, between(3, 6)), shift: new Whim(4, 9), wind: new Whim(6, 14) };
  private wind = { from: -9, power: 1 };
  private turns = 0;

  constructor(env: Texture, small: boolean) {
    const look = makeLook();
    super('zyren', look, 1.62, 0.96, small ? 160 : 300);
    this.figure = buildZyren(look, env, small);
    const round = { x: 0.097, y: 1.172, z: 0.158, wrap: 0.3, arm: [0.216, 1.17, -0.03] as const };
    this.pieces = {
      clear: glasses(look, env, { ...round, rx: 0.067, ry: 0.063, square: 2.2, thick: [0.0036, 0.005] }, small),
      dark: glasses(look, env, { ...round, rx: 0.08, ry: 0.052, square: 2.9, lift: 0.02, narrow: 0.2, thick: [0.0068, 0.01], dark: true }, small),
    };
    for (const p of Object.values(this.pieces)) this.figure.head.add(p.group);
    this.body3.add(this.figure.all, this.hologram.root);
    this.root.add(this.pool);
  }

  protected override get focus() { return 1.16; }

  protected arrive(how: string, view: View) {
    const ask = this.ask, side = view.quick && how !== 'wait' ? 0 : how.endsWith('left') ? -1 : how.endsWith('right') ? 1 : 0;
    Object.assign(this.at, { x: this.aim(ask) + side * 0.95, z: (ask.z ?? 0) - (side ? 0.12 : 0), yaw: side ? -side * 1.25 : this.facing(ask) });
    Object.assign(this.goal, { x: this.aim(ask), z: ask.z ?? 0, yaw: this.facing(ask) });
    this.velocity.set(0, 0, 0);
    this.turning = 0;
    this.turns = 0;
    this.spin.set(((ask.spin ?? 0) * Math.PI) / 180);
    this.own.what = 'rest';
    const pose = POSES[side ? 'rest' : this.stance(ask, 0)];
    this.arms.forEach((arm, i) => { const r = pose[i]!; r.elbow.forEach((v, k) => arm.elbow[k]!.set(v)); r.wrist.forEach((v, k) => arm.wrist[k]!.set(v)); r.hand.forEach((v, k) => arm.turn[k]!.set(v)); });
    for (const leg of this.legs) { this.home(leg, leg.planted); leg.step = -1; }
    this.hemX.set(0); this.hemZ.set(0); this.flare.set(0.3);
    const lab = ask.outfit === 'scientist' ? 1 : 0;
    this.worn.clear.set(lab); this.worn.coat.set(lab); this.worn.dark.set(ask.still && ask.outfit === 'sunglasses' ? 1 : 0);
  }
  private facing(ask: Direction) { return clamp((ask.yaw ?? 0) * 0.85, -75, 75) * (Math.PI / 180); }
  private stance(ask: Direction, moving: number): Pose {
    if (moving > 0.35) return 'rest';
    const o = this.own.what;
    if (o === 'read' || o === 'show' || o === 'think') return o;
    if (ask.pose === 'point' || ask.pose === 'read') return ask.pose;
    if (ask.pose === 'check') return 'think';
    if (ask.pose === 'stand') return 'rest';
    // Older scenes ask how far she opens up. Open means that she shows something.
    return (ask.open ?? 0) > 0.45 || this.time - this.flared < 2.2 ? 'show' : 'cross';
  }

  act(cue: string) {
    const t = this.time;
    if (cue === 'blink') this.blink.now(t);
    else if (cue === 'nod') { if (t - this.nodded > 1.4) this.nodded = t; }
    else if (cue === 'flare') { this.flared = t; this.flare.speed += 5; this.hemY.speed += 0.35; }
    else if (cue === 'ruffle') this.wind = { from: t, power: 1.4 };
    else if (cue === 'spin') this.turns += 1;
    else if (cue in zyrenFaces) this.feel = { face: cue as ZyrenFace, until: t + 1.9 };
  }
  eyes(out: Vector3) { const s = this.scale; return out.set(this.spot.x + (this.at.x + Math.sin(this.at.yaw) * 0.12) * s, this.floor + 1.18 * s, 0); }

  /** Where a foot would like to stand: her right one a little out and forward, as in the pictures. */
  private home(leg: Leg, out: Vector3) {
    const yaw = this.at.yaw + this.spin.value, c = Math.cos(yaw), s = Math.sin(yaw), w = this.stood, x = leg.side * mix(0.085, WIDE, w) + (leg.side < 0 ? -0.09 * w : 0), z = (leg.side < 0 ? 0.045 : -0.005) * w;
    return out.set(this.at.x + x * c + z * s, 0, this.at.z - x * s + z * c);
  }

  /** When the page has moved on and left her behind, she waits just outside the picture, on the side she left it, and walks in from there. */
  private keepUp() {
    const { at, goal, scale: s } = this, x = this.spot.x + at.x * s, edge = innerWidth / 2 + 0.34 * s, over = Math.abs(x) - edge;
    if (this.leaving || over <= 0 || Math.sign(goal.x - at.x) !== -Math.sign(x)) return;
    const move = (-Math.sign(x) * Math.min(over / s, Math.abs(goal.x - at.x)));
    at.x += move;
    for (const leg of this.legs) for (const foot of [leg.planted, leg.from, leg.to]) foot.x += move;
  }

  /** One step after the other. The foot that is further behind goes next, and only when the other one stands. */
  private walk(dt: number) {
    this.keepUp();
    const { at, goal } = this, dx = goal.x - at.x, dz = goal.z - at.z, far = Math.hypot(dx, dz), heading = far > 0.14 ? Math.atan2(dx, dz + 0.12) : goal.yaw;
    const off = Math.atan2(Math.sin(heading - at.yaw), Math.cos(heading - at.yaw));
    this.turning += (clamp(off * 2.6, -2.4, 2.4) - this.turning) * follow(5, dt);
    at.yaw += this.turning * dt;
    const pace = far > 0.015 ? Math.min(goal.pace * (1 + clamp(far - 0.7) * 0.6), far * 1.9) * Math.max(0, Math.cos(off)) ** 2 : 0, want = v1.set(Math.sin(at.yaw) * pace, 0, Math.cos(at.yaw) * pace);
    if (far < 0.14) want.set(dx * 1.6, 0, dz * 1.6);
    this.velocity.lerp(want, follow(4, dt));
    at.x += this.velocity.x * dt;
    at.z += this.velocity.z * dt;
    const speed = this.velocity.length(), [a, b] = this.legs as [Leg, Leg];
    for (const leg of this.legs) if (leg.step >= 0) { leg.step += dt / leg.time; if (leg.step >= 1) { leg.planted.copy(leg.to); leg.step = -1; } }
    if (a.step < 0 && b.step < 0) {
      const sa = this.home(a, v2).distanceTo(a.planted), sb = this.home(b, v2).distanceTo(b.planted), leg = sa > sb ? a : b;
      if (Math.max(sa, sb) > (speed > 0.08 ? 0.085 : 0.04)) {
        leg.step = 0;
        leg.time = clamp(0.5 - speed * 0.3, 0.24, 0.5);
        leg.from.copy(leg.planted);
        this.home(leg, leg.to).addScaledVector(this.velocity, leg.time + 0.14);
      }
    }
    return speed;
  }

  /** Now and then she does something nobody asked for. */
  private idle(t: number, ask: Direction) {
    const o = this.own, w = this.whims;
    if (o.what !== 'rest' && t > o.until) o.what = 'rest';
    if (w.shift.due(t)) this.weight = -Math.sign(this.weight) * between(0.5, 1);
    if (w.wind.due(t)) this.wind = { from: t, power: between(0.6, 1.1) };
    if (!w.own.due(t) || o.what !== 'rest') return;
    const roll = Math.random(), room = Math.min(0.26, this.spare), free = !ask.pose;
    if (roll < 0.3 && room > 0.1) Object.assign(o, { what: 'step', until: t + between(3, 6), x: between(0.5, 1) * room * (Math.random() < 0.5 ? -1 : 1) });
    else if (roll < 0.55) Object.assign(o, { what: 'turn', until: t + between(1.6, 3), yaw: between(0.4, 0.8) * (Math.random() < 0.5 ? -1 : 1) });
    else if (roll < 0.7 && free) Object.assign(o, { what: 'read', until: t + between(3.2, 5) });
    else if (roll < 0.82 && free) Object.assign(o, { what: 'show', until: t + between(1.8, 3) });
    else if (roll < 0.94 && free) Object.assign(o, { what: 'think', until: t + between(2.4, 4) });
    else this.act('flare');
  }

  perform(ask: Direction, view: View) {
    const { dt } = view, p = this.phase, o = this.own, f = this.figure, u = f.own;
    this.begin(view, ask);
    const t = this.time, alive = !this.arriving, still = !!ask.still;
    if (alive && !still) this.idle(t, ask);
    if (this.here > 0.3) Object.assign(this.goal, { x: this.aim(ask) + (o.what === 'step' && !ask.to ? o.x : 0), z: ask.z ?? 0, yaw: this.facing(ask) + (o.what === 'turn' ? o.yaw : 0), pace: (ask.pace ?? 1) * 0.5 });
    // Back at the top of the page she walks off.
    if (this.leaving) Object.assign(this.goal, { x: this.outside, yaw: Math.sign(this.outside) * 1.2, pace: 0.8 });
    const spin = this.spin.to(((ask.spin ?? 0) * Math.PI) / 180 + this.turns * Math.PI * 2, dt), speed = this.here > 0.3 ? this.walk(dt) : 0, moving = clamp(speed * 3.4 - 0.15), calm = 1 - moving, pose = this.stance(ask, moving);

    this.stood += (calm - this.stood) * follow(5, dt);

    /* Eyes, then head, then shoulders. */
    const reading = pose === 'read' && alive, see = this.attend(ask, view), face = this.at.yaw;
    const gx = reading ? 0.05 : see.x - clamp(face, -1, 1) * 0.7, gy = reading ? -0.5 : see.y * 0.85;
    this.pupils.x += (clamp(gx, -1, 1) - this.pupils.x) * follow(10, dt);
    this.pupils.y += (clamp(gy, -1, 1) - this.pupils.y) * follow(10, dt);
    const n = t - this.nodded, dip = n < 0.4 ? ramp(0, 0.4, n) : 1 - ramp(0.5, 1.1, n);
    const turn = this.turn.to(clamp(gx * 0.55 + this.turning * 0.14, -0.7, 0.7), dt), nod = this.nod.to(clamp(-gy * 0.22, -0.2, 0.09) + ((ask.pitch ?? 0) * Math.PI) / 180 * 0.4, dt) + dip * 0.16;
    const twist = this.twist.to(turn * 0.25 * calm, dt), tilt = this.tilt.to(((ask.tilt ?? 0) * Math.PI) / 180 + (still ? 0 : wander(t * 0.3 + p, 6) * 0.035) + (pose === 'think' ? 0.07 : 0), dt);

    /* Hips and breathing. */
    let swing = 0, rise = 0;
    for (const leg of this.legs) if (leg.step >= 0) { const k = Math.sin(Math.PI * leg.step); swing += k * -leg.side; rise += k; }
    this.stride += (swing - this.stride) * follow(9, dt);
    this.breath += dt * (1.3 + moving * 0.8);
    const b01 = still ? 0.5 : Math.sin(this.breath) * 0.5 + 0.5, breath = b01 * b01 * (3 - 2 * b01), low = clamp(Math.max(ask.sit ?? 0, ask.crouch ?? 0)), bow = this.bow.to(((ask.pitch ?? 0) * Math.PI) / 180 * 0.6 + low * 0.25 + moving * 0.05 + (reading ? 0.04 : 0), dt);
    const lean = this.sway.to((still ? 0.3 : this.weight) * calm * 0.8 + this.stride * moving * 0.7, dt), tall = this.tall.to(PELVIS - low * 0.17 + rise * moving * 0.014, dt), drop = tall - PELVIS;
    const pelvis = v5.set(lean * 0.02, tall, 0);
    f.upper.position.set(pelvis.x, CHEST + drop + breath * 0.002, 0);
    f.upper.rotation.set(bow + breath * 0.008, twist + this.stride * moving * 0.1, lean * -0.03);
    f.upper.scale.set(1 + breath * 0.005, 1, 1 + breath * 0.01);
    f.skull.rotation.set(nod - bow * 0.8, turn - twist, tilt + lean * 0.015, 'YXZ');

    /* Arms: from pose to pose on springs, and they swing against the legs. */
    const to = POSES[pose], tap = reading ? wander(t * 1.4 + p, 2) * 0.014 : 0;
    this.arms.forEach((arm, i) => {
      const r = to[i]!, side = i ? 1 : -1, march = this.stride * side * moving, a = f.arms[i]!, hand = f.hands[i]!;
      a.uA.value.set(side * SHOULDER[0], SHOULDER[1] + breath * 0.003, SHOULDER[2]);
      a.uB.value.set(arm.elbow[0]!.to(r.elbow[0], dt), arm.elbow[1]!.to(r.elbow[1], dt), arm.elbow[2]!.to(r.elbow[2] + march * 0.03, dt));
      a.uC.value.set(arm.wrist[0]!.to(r.wrist[0], dt), arm.wrist[1]!.to(r.wrist[1] + (i ? 0 : tap), dt), arm.wrist[2]!.to(r.wrist[2] + march * 0.13, dt));
      a.uB.value.y += breath * 0.002;
      // The plane of the arm. A straight arm needs a fixed one.
      v1.subVectors(a.uB.value, a.uA.value).cross(v2.subVectors(a.uC.value, a.uB.value));
      a.uN.value.lerp(v1.lengthSq() > 2e-5 ? v1.normalize() : v1.set(1, 0, 0), 1).normalize();
      a.uR.value.set(0.053, 0.073, i ? 0.05 : 0.062, 0.1);
      a.uF.value.set(1, 1);
      v3.subVectors(a.uC.value, a.uB.value).normalize();
      hand.position.copy(a.uC.value).addScaledVector(v3, 0.004);
      hand.rotation.set(arm.turn[0]!.to(r.hand[0], dt), arm.turn[1]!.to(r.hand[1], dt), arm.turn[2]!.to(r.hand[2], dt), 'YXZ');
    });

    /* Where she stands on the page. */
    const k = this.scale, body = this.body3;
    body.scale.setScalar(k);
    body.position.set(this.spot.x + this.at.x * k, this.floor + (ask.y ?? 0) * k, this.at.z * k);
    body.rotation.set(this.lean(view), face + spin, 0);
    for (const leg of this.legs) this.stand(leg, pelvis);

    /* Coat and cape: the hem keeps going when she stops, and it opens when she turns. */
    const c = Math.cos(face + spin), s = Math.sin(face + spin), vx = this.velocity.x * c - this.velocity.z * s, vz = this.velocity.x * s + this.velocity.z * c, whirl = this.turning + this.spin.speed;
    u.uDrag.value.set(this.hemX.to(clamp(-vx * 0.2 - whirl * 0.035, -0.18, 0.18), dt), this.hemZ.to(clamp(-vz * 0.15 - bow * 0.08, -0.13, 0.1), dt), this.hemY.to(clamp(speed * 0.03 + Math.abs(whirl) * 0.012, 0, 0.05), dt));
    const gust = t - this.wind.from, blow = gust < 2.6 ? Math.sin((gust / 2.6) * Math.PI) * this.wind.power : 0;
    u.uFlare.value = clamp(this.flare.to(clamp(Math.abs(whirl) * 0.28 + speed * 0.3 + ((ask.open ?? 0) > 0.6 ? 0.25 : 0), 0, 1), dt), -0.3, 1.2);
    u.uWind.value = still ? 0 : 0.25 + blow * 0.6 + moving * 0.5;

    /* Her face. */
    const wanted = zyrenFaces[t < this.feel.until ? this.feel.face : ((ask.face as ZyrenFace | undefined) ?? 'smirk')] ?? zyrenFaces.smirk, shut = still ? 0 : this.blink.at(t);
    if (!this.face) this.face = structuredClone(wanted);
    const now = this.face, quick = follow(15, dt);
    now.eyes.forEach((e, i) => {
      for (const key of INK_KEYS) e[key] += (wanted.eyes[i]![key] - e[key]) * quick;
      u.uInkA.value[i]!.set(e.open, e.lift, e.slant, e.curve);
      u.uInkB.value[i]!.set(e.arc, e.size, shut, 0);
    });
    for (const key of ['wide', 'smile', 'side', 'tilt', 'open'] as const) now.mouth[key] += (wanted.mouth[key] - now.mouth[key]) * quick;
    u.uMouth.value.set(now.mouth.wide, now.mouth.smile, now.mouth.side, now.mouth.tilt);
    u.uMouthOpen.value = now.mouth.open;
    u.uGaze.value.set(this.pupils.x - turn * 0.6, this.pupils.y);
    this.dress(ask, dt, t);
    body.updateMatrixWorld(true);

    /* Round shapes that shade their neighbours. */
    const near = this.look.uNear.value, put = (i: number, x: number, y: number, z: number, r: number, from: Group = f.chest) => { v1.set(x, y, z).applyMatrix4(from.matrixWorld); near[i]!.set(v1.x, v1.y, v1.z, r * k); };
    f.arms.forEach((a, i) => { v2.addVectors(a.uB.value, a.uC.value).multiplyScalar(0.5); put(i, v2.x, v2.y, v2.z, 0.075); });
    put(2, 0, 0.93, -0.01, 0.11); put(3, 0, 1.13, -0.08, 0.27, f.head); put(4, 0, 1.432, -0.262, 0.15, f.head); put(5, 0, 1.2, -0.075, 0.25, f.head); put(6, 0, 0.72, 0, 0.12);

    /* A display opens over her hand when she checks something. */
    const shown = clamp(this.open.to(reading ? 1 : 0, dt)) * ramp(0.75, 1, this.here);
    this.hologram.root.position.set(0.05, 0.64, 0.31);
    this.hologram.root.scale.setScalar(0.95);
    this.hologram.update(t, dt, shown, 1, this.look, k * 0.95);

    const ground = this.here * this.grounding(view);
    this.shadow.position.set(body.position.x, this.floor, body.position.z);
    this.shadow.rotation.set(-Math.PI / 2, 0, 0);
    this.shadow.scale.set(k * 0.5, k * 0.36, 1);
    this.shadow.material.uniforms.uPower!.value = 0.9 * ground;
    this.pool.position.set(body.position.x, this.floor - 0.5, body.position.z);
    this.pool.scale.set(k * 0.78, 1, k * 0.85);
    this.pool.material.uniforms.uPower!.value = 0.26 * ground * ground * clamp(this.look.uRim.value, 0.25, 1.2);
    this.end();
  }
  private dress(ask: Direction, dt: number, t: number) {
    const w = this.worn, p = this.pieces, lab = ask.outfit === 'scientist' ? 1 : 0, sun = ask.outfit === 'sunglasses' && !this.arriving ? 1 : 0;
    if (sun && !this.shown) { this.shown = t; if (!ask.still) this.act('flare'); }
    if (!sun) this.shown = 0;
    this.figure.own.uLab.value = clamp(w.coat.to(lab, dt));
    const clear = w.clear.to(lab, dt), dark = w.dark.to(sun, dt);
    if (wear(p.clear, clear, this.here)) p.clear.group.position.set(0, (1 - clamp(clear)) * 0.08, 0);
    if (wear(p.dark, dark * 1.6, this.here)) {
      // They fall from nowhere, turn over once in front of her face, and settle.
      const up = Math.max(0, 1 - dark), a = up * Math.PI * 2, landed = t - this.shown, y = 1.172, g = p.dark.group;
      g.rotation.set(0, 0, a);
      g.position.set(Math.sin(a) * y, y - Math.cos(a) * y + up * 0.34 + Math.min(0, 1 - dark) * 0.05, up * 0.16);
      p.dark.glint.value = landed > 0.95 && landed < 2.3 ? (landed - 0.95) * 1.9 - 1 : -9;
    }
  }
  override reflect(on: boolean) { super.reflect(on); this.pool.visible = !on; }

  private toe(leg: Leg) { return (leg.side < 0 ? -0.26 : 0.08) * this.stood; }
  /** A leg from the hip to a planted foot, with the knee in front. */
  private stand(leg: Leg, pelvis: Vector3) {
    const i = leg.side < 0 ? 0 : 1, yaw = this.at.yaw + this.spin.value, c = Math.cos(yaw), s = Math.sin(yaw), k = leg.step, spot = v1.copy(leg.planted), a = this.figure.legs[i]!, shoe = this.figure.shoes[i]!;
    let lift = 0;
    if (k >= 0) { spot.lerpVectors(leg.from, leg.to, ramp(0, 1, k)); lift = Math.sin(Math.PI * k) * (0.03 + this.velocity.length() * 0.05); }
    const x = spot.x - this.at.x, z = spot.z - this.at.z, hip = a.uA.value.set(pelvis.x + leg.side * HIP[0], pelvis.y - 0.02, HIP[2]), ankle = v2.set(x * c - z * s, ANKLE + lift, x * s + z * c);
    const way = v3.subVectors(ankle, hip), long = clamp(way.length(), 0.05, THIGH + SHIN - 0.004);
    way.normalize();
    const bend = (THIGH * THIGH + long * long - SHIN * SHIN) / (2 * THIGH * long), out = Math.sqrt(Math.max(0, 1 - bend * bend)) * THIGH;
    v4.set(leg.side * 0.25, 0, 1).addScaledVector(way, -v4.dot(way)).normalize();
    a.uB.value.copy(hip).addScaledVector(way, bend * THIGH).addScaledVector(v4, out);
    // Wide trousers end just above the floor and stand on the shoe.
    a.uC.value.copy(ankle).setY(ankle.y - 0.045);
    a.uHem.value.set(ankle.x, lift + 0.012, ankle.z, 1 + this.toe(leg));
    a.uN.value.set(1, 0, 0);
    a.uR.value.set(0.086, 0.096, 0.138, 0.01);
    a.uF.value.set(mix(1, leg.side < 0 ? 1.07 : 0.94, this.stood), 0.96);
    shoe.position.set(ankle.x, lift, ankle.z);
    shoe.rotation.set(k >= 0 ? Math.sin(Math.PI * k) * 0.3 : 0, this.toe(leg), 0);
    const leg0 = clamp((a.uB.value.z - 0.03) * 0.9, -0.05, 0.12);
    if (i) this.figure.own.uLegs.value.y = leg0; else this.figure.own.uLegs.value.x = leg0;
  }
}

/** Turquoise light on the floor around her feet. */
function lightPool() {
  const mesh = new Mesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: AdditiveBlending, uniforms: { uPower: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uPower; void main() { float d = length(vP), a = uPower * exp(-d * d * 3.2) * smoothstep(1.0, 0.5, d); gl_FragColor = vec4(${TURQ} * a, 0.0); }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}
