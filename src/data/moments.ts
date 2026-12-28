/**
 * Every moment in which Ayam or Zyren is on the stage, page by page. This is the only place to change what they do, feel and wear.
 * Nothing here runs on a clock. The scroll moves each moment from its beginning to its end and back (src/lib/moment.ts).
 * `npm run cast` checks the list against the built pages, counts the hard hats and writes docs/expressions.md.
 */
import type { AyamFace, Outfit, ZyrenFace } from './expressions';

/** Something that changes at a second of the moment. What is not mentioned stays as it was. */
export interface Beat {
  at: number;
  /** Degrees. 0 faces the visitor, positive turns to the visitor's right. */
  yaw?: number;
  /** Where the eyes go: to the right and up, from -1 to 1. */
  look?: readonly [number, number];
  /** Zyren's arms. */
  pose?: 'cross' | 'rest' | 'show' | 'think' | 'point';
  face?: AyamFace | ZyrenFace;
  /** Short things: hop, nod and spin for him, nod and flare for her, blink for both. */
  act?: 'hop' | 'nod' | 'spin' | 'flare' | 'blink';
  outfit?: Outfit;
  /** Walks to a place: metres from the middle of the mark, or a share of its width (0 is its left edge). z is toward the visitor. `over` is how many seconds it takes. */
  x?: number; z?: number; share?: number; over?: number;
  tilt?: number;
}
export interface Moment {
  /** What happens, in one line. */
  does: string;
  /** Where they come from. Without it they already stand there. `far`: from outside the window. */
  from?: 'left' | 'right' | 'above';
  far?: boolean;
  /** Seconds before they set off. */
  wait?: number;
  /** The place they start from, as a share of the width of the mark. */
  start?: number;
  yaw?: number; look?: readonly [number, number]; pose?: Beat['pose']; face: AyamFace | ZyrenFace; outfit?: Outfit;
  beats?: readonly Beat[];
  /** The second at which each part is finished. One number, or one for each step of the text beside it. */
  ends: readonly number[];
}
type Pair = { ayam?: Moment; zyren?: Moment };

/**
 * Zyren's way through her decision. The points are percent of the picture. She walks to the third point, stops at the options, and walks on to the fifth.
 * The page lights the points and moves the picture on phones by the same numbers (src/motion/sequences/products.ts).
 */
export const walkWay = {
  points: [6, 23, 41, 65, 82, 95.5], from: -0.05,
  legs: [{ to: 0.41, at: 0.1, over: 3.8 }, { to: 0.82, at: 6.4, over: 2.9 }],
  /** The options open, one is chosen, and they are gone before she walks on. */
  options: { open: 3.7, choose: 5.1, gone: 6.1 },
  ends: 10,
} as const;

export const moments = {
  home: {
    about: { zyren: { does: 'Walks in and opens her hand to welcome you', from: 'right', yaw: -22, look: [-0.2, 0], pose: 'rest', face: 'smirk', beats: [{ at: 1.5, pose: 'show', face: 'pleased' }], ends: [3] } },
    automation: { ayam: { does: 'Drops in beside the machine, looks along the pipes and nods', from: 'above', yaw: -48, look: [-0.5, 0.2], face: 'calm', outfit: 'hat', beats: [{ at: 1.2, face: 'focused', look: [-0.8, 0.5] }, { at: 2.1, act: 'nod' }], ends: [3] } },
    twin: { zyren: { does: 'In her lab coat, turns to the motor and compares it with its twin', yaw: 4, look: [0, 0], pose: 'rest', face: 'smirk', outfit: 'scientist', beats: [{ at: 0.5, yaw: 42, look: [0.5, 0.25] }, { at: 1.4, pose: 'think', face: 'thinking' }, { at: 2.3, act: 'nod', face: 'proud' }], ends: [3.4] } },
    showcase: {
      ayam: { does: 'The sunglasses land on him', from: 'left', yaw: 24, look: [0.3, 0], face: 'calm', outfit: 'none', beats: [{ at: 1.4, outfit: 'sunglasses', act: 'hop', face: 'proud' }], ends: [3.4] },
      zyren: { does: 'The sunglasses land on her, and her coat opens', from: 'right', yaw: -24, look: [-0.3, 0], pose: 'rest', face: 'smirk', beats: [{ at: 1.5, outfit: 'sunglasses', act: 'flare', pose: 'cross' }], ends: [3.4] },
    },
  },

  products: {
    ayam: { ayam: { does: 'Comes in and jumps for joy', from: 'left', yaw: 26, look: [0.3, 0.1], face: 'calm', outfit: 'hat', beats: [{ at: 1.4, face: 'excited', act: 'hop' }], ends: [3] } },
    zyren: { zyren: { does: 'Walks in and shows you the way to her page', from: 'right', yaw: -22, look: [-0.3, 0], pose: 'rest', face: 'smirk', beats: [{ at: 1.4, pose: 'show', act: 'flare', face: 'proud' }], ends: [3.2] } },
    pair: {
      ayam: {
        does: 'Hears the new noise, starts, and looks for the part; works out the new settings; says how long each repair takes', from: 'right', yaw: -28, look: [-0.2, 0], face: 'calm', outfit: 'hat',
        beats: [{ at: 1.3, face: 'surprised', act: 'hop' }, { at: 2.2, face: 'focused', look: [-0.6, 0.1] }, { at: 3.3, yaw: -14, look: [0.1, -0.5], act: 'nod' }, { at: 4.9, yaw: -24, look: [-0.5, 0.4], face: 'happy', act: 'hop' }],
        ends: [3.2, 4.8, 6.4],
      },
      zyren: {
        does: 'Thinks about what it would delay; moves the plan; recommends which goes first', from: 'right', yaw: -16, look: [-0.2, 0], pose: 'rest', face: 'smirk',
        beats: [{ at: 1.4, pose: 'think', face: 'thinking' }, { at: 3.3, pose: 'point', face: 'focused' }, { at: 4.9, pose: 'cross', face: 'proud', act: 'nod' }],
        ends: [3.2, 4.8, 6.4],
      },
    },
    talk: {
      ayam: { does: 'Says what he has heard', from: 'left', yaw: 40, look: [0.6, 0.15], face: 'calm', outfit: 'hat', beats: [{ at: 1.2, face: 'serious', act: 'nod' }, { at: 2.4, face: 'happy' }], ends: [3.4] },
      zyren: { does: 'Listens, weighs it and answers', from: 'right', yaw: -36, look: [-0.6, -0.1], pose: 'rest', face: 'smirk', beats: [{ at: 1.3, pose: 'think', face: 'thinking' }, { at: 2.3, pose: 'show', face: 'pleased' }], ends: [3.4] },
    },
  },

  ayam: {
    table: {
      ayam: {
        does: 'Hops onto the turntable and looks closely; goes around it; gets down to the cause; knows', from: 'right', yaw: -22, look: [-0.2, 0], face: 'calm', outfit: 'hat',
        beats: [{ at: 1.4, face: 'focused', look: [-0.4, -0.2] }, { at: 2.6, face: 'puzzled', act: 'spin', look: [0.4, 0.2], yaw: 10 }, { at: 4.4, face: 'serious', yaw: -14, look: [-0.3, -0.1], tilt: -5 }, { at: 6, face: 'proud', act: 'hop', yaw: -20, look: [-0.2, 0.1], tilt: 0 }],
        ends: [2.4, 4.2, 5.8, 7.6],
      },
    },
    tree: { ayam: { does: 'In his lab coat, looks from part to part and nods when the last one has its place', from: 'left', yaw: 40, look: [0.6, 0.6], face: 'focused', outfit: 'scientist', beats: [{ at: 1.6, look: [0.7, 0.1] }, { at: 2.2, look: [0.7, -0.1] }, { at: 2.6, act: 'nod', face: 'proud' }], ends: [3.6] } },
    closing: { zyren: { does: 'The other half of the pair comes in and winks', from: 'right', yaw: -28, look: [-0.4, 0], pose: 'rest', face: 'smirk', beats: [{ at: 1.4, pose: 'cross' }, { at: 1.9, face: 'wink' }], ends: [3] } },
  },

  zyren: {
    walk: {
      zyren: {
        does: 'Walks through a decision from point to point, stops at the options, and leaves the last point to you', start: walkWay.from, yaw: 24, look: [0.4, -0.1], pose: 'rest', face: 'smirk',
        beats: [
          { at: walkWay.legs[0].at, share: walkWay.legs[0].to, over: walkWay.legs[0].over }, { at: 3.7, pose: 'think', face: 'thinking', look: [0.5, 0] }, { at: walkWay.options.choose, act: 'nod' }, { at: walkWay.options.gone, pose: 'rest', face: 'focused', look: [0.4, -0.1] },
          { at: walkWay.legs[1].at, share: walkWay.legs[1].to, over: walkWay.legs[1].over }, { at: 8.9, pose: 'show', face: 'proud', yaw: 18, look: [0.2, 0] },
        ],
        ends: [walkWay.ends],
      },
    },
    day: { ayam: { does: 'Reports for work', from: 'right', yaw: -34, look: [-0.5, 0.2], face: 'focused', outfit: 'hat', beats: [{ at: 1.5, face: 'happy', act: 'hop' }], ends: [3] } },
    rule: { zyren: { does: 'Opens her hand: the last word is yours', from: 'right', yaw: -22, look: [-0.2, 0], pose: 'cross', face: 'serious', beats: [{ at: 1.7, pose: 'show', face: 'pleased' }], ends: [3.2] } },
    closing: { ayam: { does: 'The other half of the pair comes in and winks', from: 'left', yaw: 26, look: [0.3, 0], face: 'calm', outfit: 'hat', beats: [{ at: 1.4, act: 'hop' }, { at: 1.9, face: 'winking' }], ends: [3] } },
  },

  agents: {
    duo: {
      ayam: { does: 'Drops into the first light', from: 'above', yaw: 22, look: [0.5, 0.1], face: 'surprised', outfit: 'hat', beats: [{ at: 1.5, face: 'happy', yaw: 0, look: [0, 0] }], ends: [3] },
      zyren: { does: 'Walks into the second light and opens her hand', from: 'right', far: true, yaw: -22, look: [-0.5, -0.1], pose: 'rest', face: 'smirk', beats: [{ at: 1.8, pose: 'show', yaw: -8, look: [0, 0] }], ends: [3] },
    },
    close: {
      ayam: {
        does: 'Comes in, goes up to the points of light, and finds the one that is wrong', from: 'left', yaw: 24, look: [0.4, 0.1], face: 'happy', outfit: 'hat',
        beats: [{ at: 1.7, x: 0.5, face: 'focused', look: [0.5, 0.1], yaw: 34 }, { at: 3.6, face: 'surprised', act: 'hop', look: [0.6, 0.2] }],
        ends: [3.4, 5],
      },
    },
    far: {
      zyren: {
        does: 'Comes in and steps back until she sees the whole floor, then says what she would do first', from: 'right', yaw: -18, look: [-0.3, 0], pose: 'cross', face: 'proud',
        beats: [{ at: 1.6, z: -0.8, over: 1.5, yaw: -8, pose: 'rest', face: 'focused' }, { at: 2.6, pose: 'think', face: 'thinking', look: [0, -0.4] }, { at: 4, pose: 'show', face: 'proud', look: [-0.2, 0] }],
        ends: [3.7, 5.4],
      },
    },
    handoff: {
      ayam: { does: 'Listens to the machine, knows the cause, and sends it across', from: 'left', yaw: -34, look: [-0.7, -0.1], face: 'focused', outfit: 'hat', beats: [{ at: 1.9, yaw: 32, look: [0.7, 0.2], act: 'spin' }, { at: 3.2, act: 'nod', face: 'happy' }], ends: [6] },
      zyren: { does: 'Comes in, takes what he sends in her open hand, and ticks off one task after the other', from: 'right', far: true, wait: 2, yaw: -28, look: [-0.6, 0.1], pose: 'rest', face: 'smirk', beats: [{ at: 3.6, pose: 'show', face: 'focused' }, { at: 5.3, yaw: -14, look: [0, 0], act: 'nod', face: 'pleased' }], ends: [6] },
    },
  },
} as const satisfies Record<string, Record<string, Pair>>;

/** A moment by its address, such as "home/about". */
export function momentOf(address: string, who: 'ayam' | 'zyren'): Moment | undefined {
  const [page, key] = address.split('/') as [string, string];
  return (moments as Record<string, Record<string, Pair>>)[page]?.[key]?.[who];
}
