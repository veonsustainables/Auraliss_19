/** Guardian: something tall under a white cloth. Nobody has said yet what it is, so nothing of it is shown. */
import { Color, Group, Mesh, type Texture } from 'three';
import { Machine, type View } from '../actor';
import { dress, skin } from '../characters/form';
import type { V3 } from '../characters/look';
import type { Direction } from '../score';
import { glowColor, makeSurroundings, surface } from '../shared/materials';
import { clamp, follow, mix, smooth, Spring } from '../shared/motion';
import { partLight } from './parts';

const TALL = 1.12, HALF = 0.29, BEND = 0.07;
/** Folds hang from the edge and grow on the way down. Each corner gathers a deep one. Also gives how far a point is out in the light. */
function fold(u: number, v: number) {
  const a = u * Math.PI * 2, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), edge = HALF / (c ** 5 + s ** 5) ** (1 / 5), corner = Math.max(0, 1 - Math.abs(c - s) * 1.7), flat = edge - BEND, long = flat + BEND * 1.571 + TALL - BEND, far = v * long, d = clamp((far - flat - BEND * 1.571) / (TALL - BEND));
  const wave = (n: number, p: number, from: number) => (0.5 + 0.5 * Math.cos(a * n + p + 0.5 * Math.sin(d * 2.4 + n * 1.7))) ** 1.5 * smooth((d - from) / 0.45);
  const sum = 0.5 * wave(7, 0.7, 0) + 0.32 * wave(12, 2.1, 0.12) + 0.2 * wave(21, 4.4, 0.3) + corner * 0.55 * smooth(d / 0.6);
  return { a, edge, flat, far, d, sum };
}
function cloth(u: number, v: number): V3 {
  const { a, edge, flat, far, d, sum } = fold(u, v), dome = 0.022 * Math.cos(clamp(far / edge) * 1.571);
  if (far <= flat) return [Math.cos(a) * far, TALL + dome, Math.sin(a) * far];
  const bend = clamp((far - flat) / (BEND * 1.571)) * 1.571, r0 = flat + Math.sin(bend) * BEND, y0 = TALL + dome - (1 - Math.cos(bend)) * BEND;
  const r = r0 + d * 0.045 + sum * 0.15 * d ** 0.7 + 0.07 * smooth((d - 0.88) / 0.12);
  return [Math.cos(a) * r, Math.max(0.003, y0 - d * (TALL - BEND) + 0.016 * sum * smooth((d - 0.86) / 0.14)), Math.sin(a) * r];
}
/** Deep between the folds it is dark. */
const lit = (u: number, v: number) => { const { d, sum } = fold(u, v); return mix(1, clamp(0.36 + sum * 0.95), smooth(d / 0.35)); };

export class VeilActor extends Machine {
  private body = new Group();
  private light = partLight();
  private under = { value: 0 };
  private spin = new Spring(0, 2, 1);

  constructor(env: Texture, small: boolean) {
    const around = makeSurroundings();
    super('veil', [around], 1.3, 1.15);
    const material = surface(around, env, { color: new Color(0.47, 0.51, 0.51), roughness: 0.62, metalness: 0, sheen: 0.35, sheenColor: new Color(0.5, 0.75, 0.72), sheenRoughness: 0.5 }, {
      uniforms: { ...this.light, uUnder: this.under }, declare: 'uniform float uScan, uSpot, uUnder;',
      glow: `
        float sheet = abs(vAcross - uSpot - uScan);
        glow = ${glowColor(0.9)} * exp(-sheet * sheet * 700.0) + ${glowColor(0.3)} * exp(-sheet * 7.0) * step(-8.0, uScan);
        glow += ${glowColor(1.6)} * exp(-vLocal.y * 15.0) * uUnder;`,
    });
    const nu = small ? 240 : 420, nv = small ? 80 : 130, geometry = skin(cloth, nu, nv, true), mesh = new Mesh(dress(geometry, (_x, _y, _z, i) => lit(Math.floor(i / (nv + 1)) / nu, (i % (nv + 1)) / nv)), material);
    mesh.frustumCulled = false;
    this.body.add(mesh);
    this.root.add(this.body);
  }
  enter() { this.spin.set(this.ask.yaw ?? 0); this.under.value = 0; }

  perform(ask: Direction, { dt, time, pointer, W }: View) {
    const s = this.scale, g = this.body, u = this.around[0]!;
    u.uTime.value = time;
    g.scale.setScalar(s);
    g.position.set(this.spot.x, this.floor, 0);
    g.rotation.set(0.05, (this.spin.to((ask.yaw ?? 0) + (pointer.x / W - 0.5) * pointer.on * 10, dt) * Math.PI) / 180 + time * 0.03, 0);
    this.under.value += ((ask.light ?? 0.4) * (0.75 + 0.25 * Math.sin(time * 1.1)) - this.under.value) * follow(2, dt);
    this.light.uScan.value = ask.scan === undefined ? -9 : mix(-0.95, 0.95, ask.scan);
    this.light.uSpot.value = this.spot.x / s;
    this.shadow.position.set(g.position.x, this.floor + 1, 0);
    this.shadow.rotation.set(-Math.PI / 2, 0, 0);
    this.shadow.scale.set(s * 0.85, s * 0.45, 1);
    this.shadow.material.uniforms.uPower!.value = 0.7;
  }
  protected override get turned() { return this.body; }
}
