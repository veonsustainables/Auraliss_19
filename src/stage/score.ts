/**
 * The link between pages and the stage. Pages describe what they want in plain values, the stage reads them.
 * Nothing here loads Three.js, so pages work the same when the stage is off.
 */
export type ActorName = 'zyren' | 'ayam' | 'motor' | 'twin' | 'goods' | 'veil';

/** What a scene asks of an actor. Every value eases toward its target, so it can change at any time. */
export interface Direction {
  /** Degrees. 0 faces the visitor, positive turns to the visitor's right. */
  yaw?: number;
  /** Metres from the middle of the mark. */
  x?: number; y?: number; z?: number;
  /** Characters: walk to stand under this element. A selector. */
  to?: string;
  /** A selector, or "cursor", "other" (the other character) or "ahead". */
  look?: string;
  /** Brings the actor closer. 1 is the size of the mark. The face stays in the middle of the mark. */
  zoom?: number;
  /** What they do. Ayam reads his display (read, check). Zyren crosses her arms, lets them hang (stand), thinks (check), points, or reads. */
  pose?: 'stand' | 'cross' | 'check' | 'point' | 'read';
  /** The expression and the outfit. Names are in src/data/expressions.ts, and what each section asks for in src/data/cast.ts. */
  face?: string; outfit?: string;
  /** Full turns around the upright axis, and rolling over, in degrees. Unlike yaw they may go all the way round. */
  spin?: number; roll?: number;
  /** True: holds completely still, for pictures. */
  still?: boolean;
  /** 1: the character has become light and left the stage. */
  away?: number;
  /** Characters. `open` above 0.45: Zyren shows something. `sit` and `crouch`: Ayam rests on the floor, Zyren bends her knees. */
  open?: number; pitch?: number; sit?: number; crouch?: number; tilt?: number; ears?: number; light?: number; pace?: number;
  /** Machines and agents: how far apart, how far built, which step, how fast. */
  apart?: number;
  /** A sheet of light across a machine, 0 to 1. The twin exists only where it has passed. */
  scan?: number;
  /** 1: the motor and its twin share one place. Each is shown on its own side of the sheet. */
  split?: number;
  /** Motor: 0 to 1, the sensor comes down and closes around it. */
  clamp?: number;
  step?: number; speed?: number; shape?: number; focus?: number; strain?: number;
}

const live = new Map<ActorName, Direction>(), scenes = new Map<ActorName, Map<Element, Direction>>();
/**
 * Directions on top of what the mark asks for. They are forgotten when the page changes.
 * With `by`, an element of a scene, they count only while the actor stands in that scene. So two scenes that are both in view never argue.
 */
export const direct = (who: ActorName, direction: Direction, by?: Element) => {
  const scene = by?.closest('[data-scene]');
  if (!scene) { live.set(who, { ...live.get(who), ...direction }); return; }
  const mine = scenes.get(who) ?? new Map<Element, Direction>();
  scenes.set(who, mine.set(scene, { ...mine.get(scene), ...direction }));
};
export const release = (who: ActorName, by: Element) => { const scene = by.closest('[data-scene]'); if (scene) scenes.get(who)?.delete(scene); };
export const directionOf = (who: ActorName, scene?: Element): Direction => ({ ...live.get(who), ...(scene && scenes.get(who)?.get(scene)) });

/** Short performances: blink, nod, spin and any expression for both, hop and wobble for Ayam, flare and ruffle for Zyren. */
type Cue = { who: ActorName; act: string };
const cues: Cue[] = [];
export const cue = (who: ActorName, act: string) => { if (cues.length < 12) cues.push({ who, act }); };
export const takeCue = (who: ActorName) => { const i = cues.findIndex((c) => c.who === who); return i < 0 ? null : cues.splice(i, 1)[0]!.act; };

/** `dark` sinks the light while a page changes. */
export const mood = { dark: 0 };

/** Where Eidos sees each thing, in pixels of the window. The stage writes it, the page draws the boxes. */
export const seen: { x: number; y: number; w: number; h: number }[] = [];

let watched: Element | null = null;
/** The characters look at this element before anything else. Used by the contact form. */
export const watch = (el: Element | null) => { watched = el; };
export const watching = () => watched;

export function resetScore() {
  live.clear();
  scenes.clear();
  cues.length = 0;
  watched = null;
}
