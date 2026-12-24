/** Nimolink: a small sensor with two arms that close around the housing of a motor. Drawn in code, in metres. */
import { ExtrudeGeometry, Group, Mesh, Shape, TorusGeometry, type Texture } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { glowColor, surface, type Surroundings } from '../shared/materials';
import { clamp, mix, smooth } from '../shared/motion';
import { finish, openTo, partLight } from './parts';

/** The housing is a cylinder of this radius, and the sensor sits at this place along the shaft. */
const R = 0.402, PLACE = -0.13, REACH = 1.75;

export function makeSensor(around: Surroundings, env: Texture) {
  const light = partLight(), power = { value: 0 }, white = finish('white', around, env, light), black = finish('black', around, env, light), steel = finish('steel', around, env, light);
  const lamp = surface(around, env, { color: 0x000000, roughness: 0.6 }, { uniforms: { uLamp: power }, declare: 'uniform float uLamp;', glow: `glow = ${glowColor(6)} * uLamp;` });
  const whole = new Group(), body = new Group(), arms = [new Group(), new Group()];
  const add = (to: Group, geometry: Parameters<typeof openTo>[0], material: typeof white, at: [number, number, number] = [0, 0, 0]) => { const m = new Mesh(openTo(geometry), material); m.position.set(...at); m.frustumCulled = false; to.add(m); return m; };
  // The housing of the sensor: a dark foot that fits the curve, a white shell, and a ring of light on top.
  add(body, new RoundedBoxGeometry(0.235, 0.07, 0.25, 4, 0.03), black, [0, 0.035, 0]);
  add(body, new RoundedBoxGeometry(0.215, 0.115, 0.23, 6, 0.05), white, [0, 0.112, 0]);
  add(body, new TorusGeometry(0.066, 0.0075, 10, 48).rotateX(Math.PI / 2), lamp, [0, 0.169, 0]);
  add(body, new RoundedBoxGeometry(0.03, 0.012, 0.03, 3, 0.006), steel, [0, 0.17, 0]);
  // Two arms, each a strip bent to the radius of the housing. They turn around a pin beside the shell.
  const strip = new Shape(), from = Math.PI / 2 - 0.24, to = from - REACH, out = R + 0.024;
  strip.absarc(0, 0, out, from, to, true);
  strip.absarc(0, 0, R + 0.002, to, from, false);
  strip.closePath();
  const bent = new ExtrudeGeometry(strip, { depth: 0.1, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 40 });
  bent.translate(0, 0, -0.05);
  const pin = { z: Math.cos(from) * (R + 0.01), y: Math.sin(from) * (R + 0.01) };
  arms.forEach((arm, i) => {
    const side = i ? -1 : 1, g = bent.clone();
    // Drawn in the plane across the shaft: x of the drawing becomes z of the machine.
    g.rotateY(-Math.PI / 2);
    if (side < 0) g.rotateY(Math.PI);
    g.translate(0, -pin.y, -pin.z * side);
    add(arm, g, black);
    const tip = new RoundedBoxGeometry(0.13, 0.05, 0.05, 3, 0.018), end = { y: Math.sin(to) * (R + 0.02) - pin.y, z: (Math.cos(to) * (R + 0.02) - pin.z) * side };
    add(arm, tip, steel, [0, end.y, end.z]);
    add(arm, new RoundedBoxGeometry(0.14, 0.04, 0.04, 3, 0.016), steel);
    arm.position.set(0, pin.y, pin.z * side);
    whole.add(arm);
  });
  body.position.y = R - 0.012;
  whole.add(body);
  whole.position.x = PLACE;

  return {
    group: whole, light,
    /** `k` from 0, far above and open, to 1, closed around the housing. `beat` lights the ring. */
    place(k: number, beat: number) {
      const come = smooth(clamp(k / 0.72)), close = clamp((k - 0.66) / 0.34), snap = 1 - (1 - close) ** 3;
      whole.visible = k > 0.004;
      whole.scale.setScalar(mix(0.6, 1, smooth(clamp(k / 0.4))));
      // It turns as it comes down, and leans a little toward the visitor in the end.
      whole.rotation.set(0.62, 0, 0);
      const high = (1 - come) * 0.85 + (1 - snap) * 0.05;
      whole.position.set(PLACE, high * Math.cos(0.62) + (1 - come) * 0.12, high * Math.sin(0.62));
      whole.rotation.y = (1 - come) * 1.5;
      arms.forEach((arm, i) => { arm.rotation.x = (i ? 1 : -1) * mix(0.95, 0, snap); });
      power.value = mix(0.12, 0.35 + beat, clamp((k - 0.9) / 0.1));
    },
  };
}
export type Sensor = ReturnType<typeof makeSensor>;
