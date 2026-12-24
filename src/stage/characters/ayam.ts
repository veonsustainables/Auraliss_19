/**
 * Ayam, the Super Engineer: a drop of golden gel with two large dark eyes. No body, no mouth. Everything he feels is in his eyes and in how he moves.
 * He hovers a little above the floor, hops from place to place, and every push runs through him as jelly.
 */
import { AdditiveBlending, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Texture } from 'three';
import type { View } from '../actor';
import type { Direction } from '../score';
import { clamp, follow, mix, Spring, wander } from '../shared/motion';
import type { AyamFace } from '../../data/expressions';
import { ayamFaces } from './faces';
import { BASE, Gel, reach, TOP } from './gel';
import { rests } from '../shared/rest';
import { hardHat } from './hat';
import { Hologram } from './hologram';
import { between, Blink, Living, ramp, Whim } from './living';
import { makeLook } from './look';
import { glasses, labCoat, wear, type Piece } from './wear';

/** Half his width in metres, how high he hovers, and gravity for his hops. */
const U = 0.5, HOVER = 0.1, FALL = 9.5;
const v1 = new Vector3(), v2 = new Vector3();

export class AyamActor extends Living {
  private gel: Gel;
  private hat: Group;
  /** Lab glasses, sunglasses and lab coat, and how far each is on. */
  private pieces: { clear: Piece; dark: Piece; coat: Piece };
  private worn = { clear: new Spring(0, 6, 0.75), dark: new Spring(0, 5, 0.62), coat: new Spring(0, 4, 1) };
  private shown = 0;
  /** Moves up and down, stretches and rolls. Its middle is the middle of the drop. */
  private drop = new Group();
  private hologram = new Hologram();
  private pool = lightPool();

  private at = { x: 0, z: 0, yaw: 0 };
  private goal = { x: 0, z: 0, yaw: 0, pace: 1 };
  private velocity = new Vector3();
  private before = new Vector3();
  /** Height of the base over the floor, and the hop he is in. */
  private high = HOVER;
  private rise = 0;
  private hop = { state: 'none' as 'none' | 'dip' | 'air' | 'land', at: 0, power: 0 };
  private squash = new Spring(1, 17, 0.3);
  private hover = new Spring(HOVER, 5, 0.7);
  private swayX = new Spring(0, 13, 0.2);
  private swayZ = new Spring(0, 13, 0.2);
  private ripple = 0;
  private turn = new Spring(0, 6.5, 0.72);
  private nod = new Spring(0, 7, 0.6);
  private tilt = new Spring(0, 5, 0.6);
  private spin = new Spring(0, 4.2, 0.9);
  private rolled = new Spring(0, 5, 0.85);
  private shell = new Spring(0, 9, 0.55);
  private lidX = new Spring(0, 12, 0.45);
  private lidZ = new Spring(0, 12, 0.45);
  private gaze = { x: 0, y: 0 };
  private open = new Spring(0, 4, 0.85);
  private low = new Spring(0, 5, 0.8);
  private blink = new Blink(1);
  /** A short feeling on top of what the section asks for. */
  private feel = { face: 'calm' as AyamFace, until: -1 };
  /** Something he does of his own accord. */
  private own = { what: 'rest' as 'rest' | 'step' | 'turn' | 'read' | 'peek', until: 0, x: 0, yaw: 0 };
  private whims = { own: new Whim(4, 11, between(2.5, 5)), wobble: new Whim(5, 13) };
  private turns = 0;

  constructor(env: Texture, small: boolean) {
    const look = makeLook();
    super('ayam', look, 1.36, 1.16, small ? 150 : 260);
    this.gel = new Gel(look, small);
    this.hat = rests(hardHat(look, env, small));
    const round = { x: 0.425, y: -0.035, z: 0.99, rx: 0.32, ry: 0.32, arm: [0.93, 0.04, 0.12] as const };
    this.pieces = {
      clear: glasses(look, env, { ...round, square: 2.15, wrap: 0.36, thick: [0.02, 0.026] }, small),
      dark: glasses(look, env, { ...round, rx: 0.36, ry: 0.27, y: -0.01, square: 2.9, lift: 0.075, narrow: 0.2, wrap: 0.36, thick: [0.034, 0.05], dark: true }, small),
      coat: labCoat(look, env, small),
    };
    this.drop.add(this.gel.group, this.hat);
    for (const p of Object.values(this.pieces)) { p.group.scale.setScalar(U); this.drop.add(p.group); }
    this.gel.group.scale.setScalar(U);
    this.body3.add(this.drop, this.hologram.root);
    this.root.add(this.pool);
  }

  protected override get focus() { return HOVER + BASE * U; }

  protected arrive(how: string, view: View) {
    const ask = this.ask, side = view.quick && how !== 'wait' ? 0 : how.endsWith('left') ? -1 : how.endsWith('right') ? 1 : 0;
    Object.assign(this.at, { x: this.aim(ask) + side * 1.25, z: ask.z ?? 0, yaw: side ? -side * 0.8 : this.facing(ask) });
    Object.assign(this.goal, { x: this.aim(ask), z: ask.z ?? 0, yaw: this.facing(ask) });
    this.velocity.set(0, 0, 0);
    this.before.set(0, 0, 0);
    this.hop.state = 'none';
    this.high = HOVER;
    this.rise = 0;
    this.squash.set(1);
    this.hover.set(HOVER);
    this.turn.set(this.at.yaw);
    this.spin.set(((ask.spin ?? 0) * Math.PI) / 180);
    this.shell.set(ask.outfit === 'hat' ? 1 : 0);
    const lab = ask.outfit === 'scientist' ? 1 : 0;
    this.worn.clear.set(lab); this.worn.coat.set(lab); this.worn.dark.set(ask.still && ask.outfit === 'sunglasses' ? 1 : 0);
    this.low.set(ask.sit ?? ask.crouch ?? 0);
    this.own.what = 'rest';
    this.turns = 0;
    // From nowhere in particular he drops in from a small height.
    if (!side && !view.quick) { this.high = 0.42; this.hop = { state: 'air', at: 0, power: 0 }; }
  }
  private facing(ask: Direction) { return clamp((ask.yaw ?? 0) * 0.8, -70, 70) * (Math.PI / 180); }

  /** Something short: a feeling, a hop, a turn. */
  act(cue: string) {
    const t = this.time;
    if (cue === 'blink') this.blink.now(t);
    else if (cue === 'nod') this.jump(0.9);
    else if (cue === 'hop') this.jump(1.9);
    else if (cue === 'spin') { this.jump(2.1); this.turns += 1; }
    else if (cue === 'wobble') { this.ripple = 1; this.squash.speed -= 2; }
    else if (cue in ayamFaces) { this.feel = { face: cue as AyamFace, until: t + (cue === 'dizzy' ? 1 : 1.9) }; if (cue === 'surprised' || cue === 'excited') this.jump(1.5); }
  }
  private jump(power: number) { if (this.hop.state === 'none' || this.hop.state === 'land') this.hop = { state: 'dip', at: this.time, power }; }
  eyes(out: Vector3) { const k = this.scale; return out.set(this.spot.x + (this.at.x + Math.sin(this.turn.value) * 0.3) * k, this.floor + (this.high + BASE * U) * k, 0); }

  /** One hop after the other until he is there. Short ways he simply floats. */
  private travel(dt: number, t: number) {
    const { at, goal, hop } = this, dx = goal.x - at.x, dz = goal.z - at.z, far = Math.hypot(dx, dz);
    if (hop.state === 'none' && far > 0.13) { const v = clamp(1.1 + far * 0.9, 1.2, 1.95) * goal.pace; hop.state = 'dip'; hop.at = t; hop.power = v; }
    if (hop.state === 'dip' && t - hop.at > 0.13) {
      hop.state = 'air';
      this.rise = hop.power;
      // The hop is as long as it takes to come down again, and never goes past the goal.
      const flight = (hop.power + Math.sqrt(hop.power ** 2 + 2 * FALL * this.high)) / FALL, reach = Math.min(far, 0.46), way = far > 0.02 ? reach / far / flight : 0;
      this.velocity.set(dx * way, 0, dz * way);
      this.squash.speed += 3.4;
    } else if (hop.state === 'air') {
      this.rise -= FALL * dt;
      this.high += this.rise * dt;
      if (this.high <= 0.012 && this.rise < 0) {
        const hit = -this.rise;
        this.high = 0.012;
        this.squash.speed -= hit * 3.1;
        this.ripple = Math.min(1, this.ripple + hit * 0.3);
        this.rise = 0;
        this.velocity.multiplyScalar(0.12);
        hop.state = 'land';
        hop.at = t;
      }
    } else if (hop.state === 'land' && t - hop.at > (far > 0.13 ? 0.09 : 0.2)) { hop.state = 'none'; this.hover.set(this.high); }
    if (hop.state === 'none') { this.velocity.x += (clamp(dx * 1.8, -0.5, 0.5) - this.velocity.x) * follow(5, dt); this.velocity.z += (clamp(dz * 1.8, -0.5, 0.5) - this.velocity.z) * follow(5, dt); }
    at.x += this.velocity.x * dt;
    at.z += this.velocity.z * dt;
    return far;
  }

  /** Now and then he does something nobody asked for. Never while he is on his way or reading for a section. */
  private idle(t: number) {
    const o = this.own;
    if (o.what !== 'rest' && t > o.until) o.what = 'rest';
    if (this.whims.wobble.due(t)) { this.ripple = Math.max(this.ripple, 0.35); this.squash.speed += between(-1.2, 1.2); }
    if (!this.whims.own.due(t) || o.what !== 'rest') return;
    const roll = Math.random(), room = Math.min(0.24, this.spare);
    if (roll < 0.34 && room > 0.1) Object.assign(o, { what: 'step', until: t + between(3, 6), x: between(0.5, 1) * room * (Math.random() < 0.5 ? -1 : 1) });
    else if (roll < 0.6) Object.assign(o, { what: 'turn', until: t + between(1.3, 2.6), yaw: between(0.45, 0.85) * (Math.random() < 0.5 ? -1 : 1) });
    else if (roll < 0.76) Object.assign(o, { what: 'read', until: t + between(3, 5) });
    else if (roll < 0.9) this.jump(between(1, 1.6));
    else this.act('spin');
  }

  perform(ask: Direction, view: View) {
    const { dt } = view, p = this.phase, o = this.own;
    this.begin(view, ask);
    const t = this.time, alive = !this.arriving, u = this.gel.own;
    if (ask.face === 'sleepy') o.what = 'rest';
    else if (alive && !ask.still) this.idle(t);
    const reading = ask.pose === 'read' || ask.pose === 'check' || o.what === 'read';
    if (this.here > 0.3) Object.assign(this.goal, { x: this.aim(ask) + (o.what === 'step' && !ask.to ? o.x : 0), z: ask.z ?? 0, yaw: this.facing(ask) + (o.what === 'turn' ? o.yaw : 0), pace: clamp(ask.pace ?? 1, 0.7, 1.3) });
    // Back at the top of the page he bounces out the way he came.
    if (this.leaving) Object.assign(this.goal, { x: this.outside, yaw: Math.sign(this.outside) * 0.7, pace: 1.3 });
    const far = this.here > 0.3 ? this.travel(dt, t) : 0, hopping = this.hop.state !== 'none';

    /* Height: he hovers, or rests on the floor when a section asks him to. */
    const low = this.low.to(ask.sit ?? ask.crouch ?? 0, dt), bob = ask.still ? 0 : Math.sin(t * 1.5 + p) * 0.014 + wander(t * 0.6 + p, 2) * 0.012;
    if (!hopping) this.high = this.hover.to(mix(HOVER + bob, 0.004, low), dt);
    const air = clamp(this.high / 0.35), dip = this.hop.state === 'dip' ? ramp(0, 0.13, t - this.hop.at) : 0;
    const press = clamp(1 - this.high / 0.05);

    /* Stretched on the way up, squashed on the way down, and always the same volume. */
    const breath = ask.still ? 0 : Math.sin(t * 1.9 + p) * 0.009, long = clamp(this.squash.to(1 + (this.hop.state === 'air' ? Math.min(0.17, Math.abs(this.rise) * 0.075) : 0) - dip * 0.2 * Math.min(1.2, this.hop.power * 0.7) - low * 0.05 + breath, dt), 0.6, 1.4), wide = 1 / Math.sqrt(long);
    this.ripple *= Math.exp(-dt * 2.1);
    u.uRipple.value = this.ripple;
    u.uRipplePhase.value = t * 15;
    u.uPress.value = press * 0.8;

    /* Eyes first, then the whole of him turns after them. */
    const see = this.attend(ask, view), read = reading && alive, gx = read ? 0.72 : see.x - this.goal.yaw * 0.55, gy = read ? 0.1 + wander(t * 0.9, 5) * 0.12 : see.y;
    this.gaze.x += (clamp(gx, -1, 1) - this.gaze.x) * follow(9, dt);
    this.gaze.y += (clamp(gy, -1, 1) - this.gaze.y) * follow(9, dt);
    const moving = far > 0.13 ? Math.atan2(this.goal.x - this.at.x, 1.1) * 0.8 : 0;
    const yaw = this.turn.to(this.goal.yaw + this.gaze.x * 0.42 + moving, dt), spin = this.spin.to(((ask.spin ?? 0) * Math.PI) / 180 + this.turns * Math.PI * 2, dt), roll = this.rolled.to(((ask.roll ?? 0) * Math.PI) / 180, dt);
    this.at.yaw = yaw;
    const nod = this.nod.to(clamp(-this.gaze.y * 0.26, -0.24, 0.24) + dip * 0.08, dt), tilt = this.tilt.to(((ask.tilt ?? 0) * Math.PI) / 180 - clamp(this.velocity.x * 0.16, -0.2, 0.2) + (ask.still ? 0 : wander(t * 0.35 + p, 6) * 0.03), dt);
    u.uGaze.value.set(this.gaze.x * 0.045 - this.turn.speed * 0.012, this.gaze.y * 0.04);

    /* Jelly: the top is always a little late. */
    const ax = (this.velocity.x - this.before.x) / Math.max(dt, 0.004), az = (this.velocity.z - this.before.z) / Math.max(dt, 0.004), c = Math.cos(yaw + spin), s = Math.sin(yaw + spin);
    this.before.copy(this.velocity);
    const sx = this.swayX.to(clamp(-ax * 0.012 - this.velocity.x * 0.06, -0.16, 0.16), dt), sz = this.swayZ.to(clamp(-az * 0.012, -0.1, 0.1), dt);
    u.uSway.value.set(sx * c - sz * s, sx * s + sz * c);

    /* The face he shows: a short feeling, or what the section asks for. */
    const face = t < this.feel.until ? this.feel.face : ((ask.face as AyamFace | undefined) ?? 'calm');
    this.gel.face(ayamFaces[face] ?? ayamFaces.calm, dt);
    // A thin line stays when the lids meet.
    const shut = ask.still ? 0 : Math.min(0.94, this.blink.at(t));
    u.uShut.value.set(shut, shut);
    if (face === 'dizzy') this.ripple = Math.max(this.ripple, 0.3);

    /* Where he is on the page. */
    const k = this.scale, body = this.body3;
    body.scale.setScalar(k);
    body.position.set(this.spot.x + this.at.x * k, this.floor + (ask.y ?? 0) * k, this.at.z * k);
    body.rotation.set(this.lean(view), 0, 0);
    this.drop.position.set(0, this.high + BASE * U * long, 0);
    this.drop.rotation.set(nod, yaw + spin, tilt + roll + (face === 'dizzy' ? Math.sin(t * 5) * 0.07 : 0), 'YXZ');
    this.drop.scale.set(wide, long, wide);

    /* The hat sits on the skin and follows it a moment later. */
    const on = this.shell.to(ask.outfit === 'hat' ? 1 : 0, dt), there = ramp(0.55, 0.95, this.here);
    u.uHeld.value = clamp(on);
    this.hat.visible = on * there > 0.02;
    if (this.hat.visible) {
      const top = this.gel.point(v1.set(0, 1, 0), v2), lx = this.lidX.to(top.x, dt), lz = this.lidZ.to(top.z, dt), up = 1 - clamp(on);
      this.hat.position.set(lx * 0.7 * U, (0.37 + (top.y - TOP) + up * 0.9 + Math.max(0, long - 1) * 0.08) * U, lz * 0.7 * U + 0.012 * U);
      this.hat.rotation.set(-0.17 + lz * 0.5 + up * 0.5, 0, -lx * 0.5 + up * 0.35);
      this.hat.scale.setScalar(1.035 * U * mix(0.55, 1, clamp(on * 1.3)) * there / Math.sqrt(long) ** 0.5);
    }
    this.dress(ask, dt, long, t);
    body.updateMatrixWorld(true);

    /* His display opens beside him. */
    const shown = clamp(this.open.to(read ? 1 : 0, dt)) * ramp(0.75, 1, this.here);
    this.hologram.root.position.set(U * 1.02, 0.2 + this.high * 0.5, U * 0.55);
    this.hologram.root.rotation.y = -0.42;
    this.hologram.root.scale.setScalar(1.35);
    this.hologram.update(t, dt, shown, 1, this.look, k * 1.35);

    const ground = this.here * this.grounding(view), wideShadow = U * wide * (1.05 + air * 0.15);
    this.shadow.position.set(body.position.x, this.floor, body.position.z);
    this.shadow.rotation.set(-Math.PI / 2, 0, 0);
    this.shadow.scale.set(k * wideShadow, k * wideShadow * 0.72, 1);
    this.shadow.material.uniforms.uPower!.value = 0.85 * ground * (1 - air * 0.5);
    this.pool.position.set(body.position.x + 0.05 * k, this.floor - 0.5, body.position.z);
    this.pool.scale.set(k * wideShadow * 1.35, 1, k * wideShadow * 1.1);
    this.pool.material.uniforms.uPower!.value = 0.42 * ground * (1 - air * 0.35) * clamp(this.look.uKey.value);
    this.end();
  }
  /** Glasses rest on the skin in front of the eyes, the coat hugs the lower half. Both follow the jelly. */
  private dress(ask: Direction, dt: number, long: number, t: number) {
    const w = this.worn, p = this.pieces, lab = ask.outfit === 'scientist' ? 1 : 0, sun = ask.outfit === 'sunglasses' && !this.arriving ? 1 : 0;
    if (sun && !this.shown) { this.shown = t; if (!ask.still) this.act('spin'); }
    if (!sun) this.shown = 0;
    const clear = w.clear.to(lab, dt), dark = w.dark.to(sun, dt), coat = w.coat.to(lab, dt), front = this.gel.point(v1.set(0, 0.02, 1).normalize(), v2), fx = front.x, fz = front.z - 0.991;
    if (wear(p.clear, clear, this.here)) { p.clear.group.position.set(fx * U, (1 - clamp(clear)) * 0.35 * U, fz * U); p.clear.group.rotation.x = (1 - clamp(clear)) * -0.5; }
    // The sunglasses come from nowhere: they fall, turn over once and settle, and light runs across them.
    if (wear(p.dark, dark * 1.6, this.here)) {
      const up = Math.max(0, 1 - dark), landed = t - this.shown;
      p.dark.group.position.set(fx * U, (up * 1.5 + Math.min(0, 1 - dark) * 0.25) * U, (fz + up * 0.25) * U);
      p.dark.group.rotation.set(up * -0.7, 0, up * Math.PI * 2);
      p.dark.glint.value = landed > 0.85 && landed < 2.2 ? (landed - 0.85) * 1.9 - 1 : -9;
    }
    if (wear(p.coat, coat, this.here)) {
      const side = this.gel.point(v1.set(1, -0.55, 0).normalize(), v2), swell = Math.hypot(side.x - this.gel.own.uSway.value.x * 0.05, 0) / this.rest;
      p.coat.group.scale.set(U * swell, U, U * swell);
    }
    p.clear.group.scale.y = p.dark.group.scale.y = U / Math.sqrt(long);
  }
  /** How wide the drop is at the coat when nothing moves. */
  private rest = reach(-0.482) * 0.876;
  override reflect(on: boolean) { super.reflect(on); this.pool.visible = !on; }
}

/** Light that has come through him falls on the floor in his own colour. */
function lightPool() {
  const mesh = new Mesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: AdditiveBlending, uniforms: { uPower: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vP; uniform float uPower; void main() { float d = length(vP), a = uPower * (exp(-d * d * 3.6) * 0.55 + 0.5 * exp(-pow((d - 0.42) / 0.16, 2.0))) * smoothstep(1.0, 0.5, d); gl_FragColor = vec4(vec3(0.95, 0.5, 0.06) * a, 0.0); }',
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}
