/**
 * Ayam, the Super Engineer: a drop of golden gel with two large dark eyes. No body, no mouth. Everything he feels is in his eyes and in how he moves.
 * He hovers a little above the floor, hops from place to place, rolls like a ball, and every push runs through him as jelly.
 */
import { Euler, Group, Quaternion, Vector3, type Texture } from 'three';
import type { AyamFace } from '../../data/expressions';
import type { Moment } from '../../data/moments';
import type { View } from '../actor';
import { clamp, follow, mix, Spring, wander } from '../shared/motion';
import { rests } from '../shared/rest';
import { channels, Clip } from './clip';
import { ayamFaces, EYE_KEYS, gelRow } from './faces';
import { BASE, Gel, reach, TOP } from './gel';
import { hardHat } from './hat';
import { Living, Part, ramp, type Room } from './living';
import { makeLook } from './look';
import { glasses, labCoat, type Piece } from './wear';

/** Half his width in metres, how high he hovers, and gravity for his hops. */
const U = 0.5, HOVER = 0.1, FALL = 9.5;
/** Everything the scroll can set. After these come the numbers of his face. */
const C = channels('x', 'z', 'high', 'yaw', 'nod', 'tilt', 'flip', 'long', 'swayX', 'swayZ', 'ripple', 'phase', 'press', 'gazeX', 'gazeY', 'hatX', 'hatZ', 'sun', 'glint');
/** How far his eyes slide over the skin: to the side, up and down. Under the hat there is less room above, and in his glasses all around. */
const ROAM = { x: 0.27, up: 0.17, down: 0.24, hat: 0.075, glass: 0.1 }, ARC = EYE_KEYS.indexOf('arc');
const FACE = Object.keys(C).length, WIDE = FACE + gelRow(ayamFaces.calm).length;
const v1 = new Vector3(), v2 = new Vector3(), turned = new Euler(), way = new Quaternion();

export class AyamActor extends Living {
  protected readonly now = new Float32Array(WIDE);
  private gel: Gel;
  private hat: Group;
  private pieces: { clear: Piece; dark: Piece; coat: Piece };
  /** Moves up and down, stretches and rolls. Its middle is the middle of the drop. */
  private drop = new Group();
  /** Jelly that answers to the scroll and settles by itself. */
  private wobble = { long: new Spring(0, 12, 0.16), side: new Spring(0, 10, 0.16) };

  constructor(env: Texture, small: boolean) {
    const look = makeLook();
    // Light that has come through him falls on the floor in his own colour.
    super('ayam', look, 1.36, 1.16, 'vec3(0.95, 0.5, 0.06) * (exp(-d * d * 3.6) * 0.55 + 0.5 * exp(-pow((d - 0.42) / 0.16, 2.0)))');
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
    this.body3.add(this.drop);
  }

  protected record(moment: Moment, room: Room) {
    const part = new Part(moment, room), { now } = part, turnTo = () => clamp(now.yaw * 0.8, -70, 70) * (Math.PI / 180), rad = Math.PI / 180;
    const spring = (value: number, stiff: number, damp: number) => new Spring(value, stiff, damp);
    const squash = spring(1, 17, 0.3), hover = spring(HOVER, 6, 0.8), swayX = spring(0, 13, 0.22), swayZ = spring(0, 13, 0.22), turn = spring(turnTo(), 7, 0.72), nod = spring(0, 7, 0.6), tilt = spring(0, 6.4, 0.55), roll = spring(0, 6.4, 0.7), spin = spring(0, 5.2, 0.9), hatX = spring(0, 12, 0.4), hatZ = spring(0, 12, 0.4), sun = spring(0, 5.4, 0.66);
    const at = { ...part.way.at }, speed = { x: 0, z: 0 }, gaze = { x: clamp(now.look[0], -1, 1), y: clamp(now.look[1], -1, 1) }, face = gelRow(ayamFaces[now.face as AyamFace]), waiting: { power: number; spin?: boolean; flip?: boolean }[] = [];
    const last = { x: 0, z: 0 };
    let state: 'none' | 'dip' | 'air' | 'land' = 'none', since = 0, go: (typeof waiting)[number] = { power: 0 }, high = HOVER, rise = 0, ripple = 0, turns = 0, flips = 0, flown = 0, flight = 1, low = -9, worn = -9;

    return Clip.record(moment.ends, WIDE, (t, dt, out) => {
      for (const b of part.begin(t)) {
        if (b.act === 'nod') waiting.push({ power: 0.95 });
        if (b.act === 'hop') waiting.push({ power: 1.85 });
        if (b.act === 'spin') waiting.push({ power: 2.1, spin: true });
        if (b.act === 'flip') waiting.push({ power: 2.75, flip: true });
        if (b.act === 'squash') low = t;
        if (b.act === 'wobble') { ripple = 1; squash.speed -= 2.6; }
        if (b.outfit === 'sunglasses') worn = t;
      }

      /* One hop after the other until he is there. Short ways he simply floats. */
      const goal = part.way.goal, dx = goal.x - at.x, dz = goal.z - at.z, far = Math.hypot(dx, dz), down = t - low, crouch = ramp(0, 0.16, down) * (down < 0.5 ? 1 : 0);
      // Down on the floor he presses himself together, and springs up again.
      if (down >= 0.5 && down < 0.5 + dt) { squash.speed += 5.2; ripple = Math.max(ripple, 0.7); if (state === 'none') rise = 0; }
      if (state === 'none' && t > 0.06 && down > 0.5) {
        if (far > 0.13) { state = 'dip'; since = t; go = { power: clamp(1.25 + far * 0.9, 1.35, 2) }; }
        else if (waiting.length) { state = 'dip'; since = t; go = waiting.shift()!; }
      }
      if (state === 'dip' && t - since > 0.13) {
        state = 'air';
        rise = go.power;
        flown = 0;
        if (go.spin) turns += 1;
        // The hop is as long as it takes to come down again, and never goes past the goal.
        flight = (go.power + Math.sqrt(go.power ** 2 + 2 * FALL * high)) / FALL;
        const way = far > 0.02 ? Math.min(far, 0.5) / far / flight : 0;
        speed.x = dx * way; speed.z = dz * way;
        squash.speed += 3.8;
      } else if (state === 'air') {
        rise -= FALL * dt;
        high += rise * dt;
        flown += dt;
        if (high <= 0.012 && rise < 0) {
          const hit = Math.min(2.9, -rise);
          high = 0.012;
          squash.speed -= hit * 3.5;
          ripple = Math.min(1, ripple + hit * 0.34);
          rise = 0;
          speed.x *= 0.12; speed.z *= 0.12;
          if (go.flip) flips += 1;
          state = 'land';
          since = t;
        }
      } else if (state === 'land' && t - since > (far > 0.13 || waiting.length ? 0.09 : 0.2)) { state = 'none'; hover.set(high); }
      if (state === 'none') { speed.x += (clamp(dx * 2.4, -0.5, 0.5) - speed.x) * follow(6, dt); speed.z += (clamp(dz * 2.4, -0.5, 0.5) - speed.z) * follow(6, dt); high = Math.max(0.004, hover.to(crouch > 0 ? 0.004 : HOVER, dt)); }
      const ox = speed.x, oz = speed.z;
      at.x += speed.x * dt; at.z += speed.z * dt;

      /* Stretched on the way up, squashed on the way down, and always the same volume. */
      const dip = state === 'dip' ? ramp(0, 0.13, t - since) : 0, flipping = state === 'air' && go.flip, long = clamp(squash.to(1 + (state === 'air' && !flipping ? Math.min(0.2, Math.abs(rise) * 0.085) : 0) - dip * 0.24 * Math.min(1.2, go.power * 0.7) - crouch * 0.3, dt), 0.6, 1.4);
      ripple *= Math.exp(-dt * 2.4);

      /* Eyes first, then the whole of him turns after them. */
      const base = turnTo(), moving = far > 0.13 ? Math.atan2(dx, 1.1) * 0.8 : 0;
      gaze.x += (clamp(now.look[0] - base * 0.4, -1, 1) - gaze.x) * follow(9, dt);
      gaze.y += (clamp(now.look[1], -1, 1) - gaze.y) * follow(9, dt);
      const yaw = turn.to(base + gaze.x * 0.36 + moving, dt), whirl = spin.to(turns * Math.PI * 2, dt), c = Math.cos(yaw + whirl), s = Math.sin(yaw + whirl);

      /* Jelly: the top is always a little late. */
      const sx = swayX.to(clamp(-(ox - last.x) / dt * 0.014 - ox * 0.07, -0.2, 0.2) - roll.speed * 0.035, dt), sz = swayZ.to(clamp(-(oz - last.z) / dt * 0.014, -0.12, 0.12), dt), wayX = sx * c - sz * s, wayZ = sx * s + sz * c;
      last.x = ox; last.z = oz;
      const goalFace = gelRow(ayamFaces[now.face as AyamFace]), quick = follow(13, dt);
      face.forEach((v, i) => { face[i] = v + (goalFace[i]! - v) * quick; });
      const fallen = t - worn, leaned = roll.to(now.tilt * rad, dt);

      // A ball that rolls to the side goes to the side.
      out[C.x] = at.x - leaned * U * 0.85; out[C.z] = at.z; out[C.high] = high; out[C.yaw] = yaw + whirl;
      out[C.nod] = nod.to(clamp(-gaze.y * 0.26, -0.24, 0.24) + dip * 0.08 + crouch * 0.06, dt);
      out[C.tilt] = leaned + tilt.to(-clamp(ox * 0.18, -0.24, 0.24), dt);
      // The roll through the air is over when he lands. All the way around, so he comes down on his feet.
      out[C.flip] = (flips + (flipping ? ramp(0.04, 0.94, flown / flight) : 0)) * Math.PI * 2;
      out[C.long] = long; out[C.swayX] = wayX; out[C.swayZ] = wayZ;
      out[C.ripple] = ripple; out[C.phase] = t * 15; out[C.press] = clamp(1 - high / 0.05) * 0.8;
      out[C.gazeX] = clamp(gaze.x * 0.8 - turn.speed * 0.09, -1, 1); out[C.gazeY] = gaze.y;
      out[C.hatX] = hatX.to(wayX, dt); out[C.hatZ] = hatZ.to(wayZ, dt);
      out[C.sun] = sun.to(now.sunglasses ? 1 : 0, dt);
      out[C.glint] = fallen > 0.7 && fallen < 2 ? (fallen - 0.7) * 2.4 - 1 : -9;
      out.set(face, FACE);
    });
  }

  protected show(moment: Moment, view: View) {
    const n = this.now, u = this.gel.own, k = this.scale, body = this.body3, scientist = moment.outfit === 'scientist', hat = moment.outfit === 'hat', live = this.live, t = live.time;
    /* He breathes and floats, and the scroll makes him jiggle a little. */
    let long = n[C.long]!, high = n[C.high]!, swayX = n[C.swayX]!, ripple = n[C.ripple]!;
    if (!live.still) {
      const { wobble } = this, free = clamp(high / HOVER), pull = clamp(view.flow / Math.max(live.dt, 0.004) / view.H, -3, 3) * 0.03;
      if (live.jump) { wobble.long.set(0); wobble.side.set(0); }
      long *= 1 + Math.sin(t * 1.9) * 0.011 + clamp(wobble.long.to(pull, live.dt), -0.07, 0.07);
      swayX += Math.sin(t * 2.3) * 0.01 + clamp(wobble.side.to(pull * 0.8 * Math.sin(t * 5), live.dt), -0.05, 0.05);
      ripple += 0.05 + live.gust * 0.12;
      high += (0.012 + Math.sin(t * 1.5) * 0.016 + wander(t * 0.6, 2) * 0.008) * free;
    }
    const wide = 1 / Math.sqrt(long);
    this.watch(view, n[C.x]!, high + BASE * U * long, n[C.yaw]!);
    u.uRipple.value = ripple; u.uRipplePhase.value = n[C.phase]! + (live.still ? 0 : t * 3); u.uPress.value = n[C.press]!;
    /* The eyes slide over the skin, to where the action or the mouse has them. A closed eye stays where it is. */
    const on = live.still ? 0 : live.on, ex = mix(n[C.gazeX]!, live.eyeX, on) * (scientist ? ROAM.glass : ROAM.x), ey = mix(n[C.gazeY]!, live.eyeY, on), up = scientist ? ROAM.glass * 0.6 : hat ? ROAM.hat : ROAM.up, down = scientist ? ROAM.glass * 0.6 : ROAM.down;
    u.uRoam.value.forEach((v, i) => { const open = 1 - n[FACE + i * EYE_KEYS.length + ARC]!; v.set(ex * open, (ey > 0 ? ey * up : ey * down) * open); });
    u.uSway.value.set(swayX, n[C.swayZ]!);
    const shut = live.still ? 0 : Math.min(0.88, live.shut);
    u.uShut.value.set(shut, shut);
    u.uHeld.value = hat ? 1 : 0;
    this.gel.face(n, FACE);

    /* Where he is on the page. */
    body.scale.setScalar(k);
    body.position.set(this.spot.x + n[C.x]! * k, this.floor, n[C.z]! * k);
    body.rotation.set(this.lean(view), 0, 0);
    this.drop.position.set(0, high + BASE * U * long, 0);
    // The roll is seen from the front, whichever way he looks.
    this.drop.quaternion.setFromEuler(turned.set(0, 0, n[C.flip]!)).multiply(way.setFromEuler(turned.set(n[C.nod]! - (live.still ? 0 : live.headY), n[C.yaw]! + (live.still ? 0 : live.headX), n[C.tilt]!, 'YXZ')));
    this.drop.scale.set(wide, long, wide);

    /* The hat sits on the skin and follows it a moment later. */
    this.hat.visible = hat;
    if (hat) {
      const top = this.gel.point(v1.set(0, 1, 0), v2), lx = n[C.hatX]!, lz = n[C.hatZ]!;
      this.hat.position.set(lx * 0.7 * U, (0.37 + (top.y - TOP) + Math.max(0, long - 1) * 0.08) * U, lz * 0.7 * U + 0.012 * U);
      this.hat.rotation.set(-0.17 + lz * 0.5, 0, -lx * 0.5);
      this.hat.scale.setScalar((1.035 * U) / Math.sqrt(long) ** 0.5);
    }

    /* Glasses rest on the skin in front of the eyes, the coat hugs the lower half. Both follow the jelly. */
    const { clear, dark, coat } = this.pieces, front = this.gel.point(v1.set(0, 0.02, 1).normalize(), v2), fx = front.x, fz = front.z - 0.991, sun = n[C.sun]!;
    clear.group.visible = coat.group.visible = scientist;
    dark.group.visible = sun > 0.02;
    if (scientist) {
      clear.group.position.set(fx * U, 0, fz * U);
      const side = this.gel.point(v1.set(1, -0.55, 0).normalize(), v2), swell = Math.hypot(side.x - swayX * 0.05, 0) / this.rest;
      coat.group.scale.set(U * swell, U, U * swell);
    }
    if (dark.group.visible) {
      // The sunglasses fall into the picture, turn over once and settle, and light runs across them.
      const up = Math.max(0, 1 - sun), size = U * ramp(0, 0.3, sun);
      dark.group.position.set(fx * U, (up * 1.5 + Math.min(0, 1 - sun) * 0.25) * U, (fz + up * 0.25) * U);
      dark.group.rotation.set(up * -0.7, 0, up * Math.PI * 2);
      dark.group.scale.setScalar(size);
      dark.glint.value = n[C.glint]!;
    }
    clear.group.scale.y = U / Math.sqrt(long);
    body.updateMatrixWorld(true);

    const ground = this.grounding(view), air = clamp(high / 0.35), spread = U * wide * (1.05 + air * 0.15);
    this.shadow.position.set(body.position.x, this.floor, body.position.z);
    this.shadow.rotation.set(-Math.PI / 2, 0, 0);
    this.shadow.scale.set(k * spread, k * spread * 0.72, 1);
    this.shadow.material.uniforms.uPower!.value = 0.85 * ground * (1 - air * 0.5);
    this.pool.position.set(body.position.x + 0.05 * k, this.floor - 0.5, body.position.z);
    this.pool.scale.set(k * spread * 1.35, 1, k * spread * 1.1);
    this.pool.material.uniforms.uPower!.value = mix(0.42, 0.2, view.day) * ground * (1 - air * 0.35);
  }
  /** How wide the drop is at the coat when nothing moves. */
  private rest = reach(-0.482) * 0.876;
}
