/**
 * Every moment in which Ayam or Zyren is on the stage, page by page. This is the only place to change what they do, feel and wear.
 * Nothing here runs on a clock. Each moment plays while its section holds still, from the first pose to the last, and back (src/lib/moment.ts).
 * Breathing, blinking, the eyes on the mouse and the swing of the coat are laid on top (src/stage/characters).
 * `npm run cast` checks the list against the built pages, counts the hard hats and writes docs/expressions.md.
 */
import type { AyamFace, Outfit, ZyrenFace } from './expressions';

/** Something that begins at a second of the moment. What is not mentioned stays as it was. */
export interface Beat {
  at: number;
  /** Degrees. 0 faces the visitor, positive turns to the visitor's right. */
  yaw?: number;
  /** Where the eyes go: to the right and up, from -1 to 1. Without a mouse this is what is seen. */
  look?: readonly [number, number];
  /** Zyren's arms. `read` takes out her tablet. */
  pose?: 'cross' | 'rest' | 'show' | 'think' | 'point' | 'read' | 'wave' | 'open';
  face?: AyamFace | ZyrenFace;
  /** For him: hop, nod, spin, flip (a roll in the air), squash and wobble. For her: nod, spin and flare (the coat flies open). */
  act?: 'hop' | 'nod' | 'spin' | 'flip' | 'squash' | 'wobble' | 'flare';
  outfit?: Outfit;
  /** Goes to a place: metres from the middle of the mark, or a share of its width (0 is its left edge). z is toward the visitor. `over` is how many seconds it takes. */
  x?: number; z?: number; share?: number; over?: number;
  /** Degrees to the side. He rolls over the floor with it, like a ball. */
  tilt?: number;
}
export interface Moment {
  /** What happens, in one line. */
  does: string;
  /** Where they stand in the first pose, in metres from the middle of the mark: to the right, and toward the visitor. */
  stands?: readonly [number, number];
  /** The same as a share of the width of the mark. */
  start?: number;
  yaw?: number; look?: readonly [number, number]; pose?: Beat['pose']; face: AyamFace | ZyrenFace; outfit?: Outfit;
  beats?: readonly Beat[];
  /** The second at which the last pose is reached. It falls on the end of the hold. */
  ends: number;
}
type Pair = { ayam?: Moment; zyren?: Moment };

/**
 * Zyren's way through her decision. The points are percent of the picture. She walks to the third point, stops at the options, and walks on to the fifth.
 * The page lights the points and moves the picture on phones by the same numbers (src/motion/sequences/products.ts).
 */
export const walkWay = {
  points: [6, 23, 41, 65, 82, 95.5], from: 0.12,
  legs: [{ to: 0.41, at: 0.1, over: 2.7 }, { to: 0.82, at: 5.2, over: 2.6 }],
  /** The options open, one is chosen, and they are gone before she walks on. */
  options: { open: 2.6, choose: 4, gone: 5 },
  /** The light runs on to the last point. */
  yours: [7.9, 8.6],
  ends: 8.8,
} as const;

export const moments = {
  home: {
    about: { zyren: { does: 'Walks up to you, waves and opens her hand', stands: [0.12, -1.15], yaw: -40, look: [-0.4, 0], pose: 'cross', face: 'smirk', beats: [{ at: 0.1, x: 0, z: 0, over: 1.9 }, { at: 1.8, yaw: -10, pose: 'wave', face: 'pleased', look: [0, 0] }, { at: 3.3, pose: 'show', yaw: -28, face: 'proud', look: [-0.3, 0] }, { at: 3.9, act: 'nod' }], ends: 4.7 } },
    automation: {
      ayam: {
        does: 'Hops up to the machine, ducks to look under it, follows the pipes and turns to you with the answer', stands: [0.12, 0], yaw: 14, look: [0.2, 0], face: 'calm', outfit: 'hat',
        beats: [{ at: 0.1, yaw: -50, look: [-0.6, 0.1], face: 'focused', x: -0.12 }, { at: 1.1, act: 'squash', look: [-0.6, -0.6] }, { at: 2.1, face: 'surprised', act: 'hop', look: [-0.6, 0.8], tilt: -12 }, { at: 3, yaw: 26, look: [0.3, 0], face: 'excited', tilt: 0, act: 'spin' }, { at: 4.1, face: 'proud', act: 'nod' }],
        ends: 4.8,
      },
    },
    twin: {
      zyren: {
        does: 'In her lab coat, turns to the motor, checks it on her tablet, thinks, shows you the twin and winks', yaw: -24, look: [-0.2, 0], pose: 'cross', face: 'smirk', outfit: 'scientist',
        beats: [{ at: 0.1, yaw: 44, look: [0.5, 0.25], pose: 'rest', face: 'focused' }, { at: 0.45, pose: 'read', look: [0.1, -0.5], yaw: 26 }, { at: 1.75, pose: 'think', face: 'thinking', look: [0.6, 0.3], yaw: 46 }, { at: 3.0, pose: 'show', face: 'proud', yaw: 18, look: [0.3, 0] }, { at: 3.85, pose: 'cross', face: 'wink', yaw: -10, look: [0, 0] }],
        ends: 4.7,
      },
    },
    showcase: {
      ayam: { does: 'Ducks, rolls through the air, and the sunglasses land on him', yaw: 26, look: [0.3, 0], face: 'calm', outfit: 'none', beats: [{ at: 0.1, act: 'squash' }, { at: 0.9, act: 'flip', face: 'excited' }, { at: 2, outfit: 'sunglasses', act: 'hop' }, { at: 3, face: 'proud', tilt: -16, yaw: 6 }, { at: 3.8, tilt: 0, act: 'hop', yaw: -20 }], ends: 4.7 },
      zyren: { does: 'Turns once around with her coat flying, the sunglasses land on her, and she throws the coat open', yaw: -26, look: [-0.3, 0], pose: 'rest', face: 'smirk', beats: [{ at: 0.1, act: 'spin', pose: 'open' }, { at: 1.9, outfit: 'sunglasses', pose: 'rest' }, { at: 2.6, pose: 'cross', yaw: -14, face: 'proud' }, { at: 3.6, pose: 'open', act: 'flare', yaw: 12 }], ends: 4.6 },
    },
  },

  products: {
    ayam: { ayam: { does: 'Rolls to one side and the other, ducks and rolls through the air for joy', yaw: 34, look: [0.3, 0.1], face: 'calm', outfit: 'hat', beats: [{ at: 0.1, tilt: -26, yaw: 10, face: 'happy' }, { at: 0.9, tilt: 26 }, { at: 1.6, tilt: 0, act: 'squash', yaw: 14, face: 'focused' }, { at: 2.4, act: 'flip', face: 'excited' }, { at: 3.6, act: 'hop', yaw: 28, face: 'proud' }], ends: 4.6 } },
    zyren: { zyren: { does: 'Walks up, lets her coat fly open, crosses her arms and points the way to her page', stands: [0.15, -1.05], yaw: 24, look: [0.2, 0], pose: 'rest', face: 'smirk', beats: [{ at: 0.1, x: 0, z: 0, over: 1.8 }, { at: 1.8, yaw: -6, act: 'flare', pose: 'open', face: 'pleased', look: [0, 0] }, { at: 2.6, pose: 'cross', yaw: 12, face: 'smirk' }, { at: 3.55, pose: 'point', yaw: -26, face: 'proud', look: [-0.4, 0] }], ends: 4.6 } },
    pair: {
      ayam: {
        does: 'Hears the new noise, starts and looks for the part; works out the new settings; says how long each repair takes', yaw: -26, look: [-0.2, 0], face: 'calm', outfit: 'hat',
        beats: [{ at: 0.15, face: 'surprised', act: 'hop' }, { at: 1, face: 'focused', look: [-0.7, 0.1], x: -0.07 }, { at: 1.8, act: 'squash', look: [-0.5, -0.6] }, { at: 2.8, yaw: 6, look: [0.2, 0.4], face: 'puzzled', tilt: 16, x: 0 }, { at: 3.8, tilt: -10, look: [-0.2, -0.3], face: 'serious' }, { at: 4.45, act: 'spin', tilt: 0, face: 'excited', yaw: -20 }, { at: 5.7, face: 'proud', act: 'hop', look: [-0.4, 0.2] }],
        ends: 6.4,
      },
      zyren: {
        does: 'Thinks about what it would delay; moves the plan on her tablet; recommends which goes first', yaw: -10, look: [-0.2, 0], pose: 'cross', face: 'smirk',
        beats: [{ at: 0.4, pose: 'rest', yaw: 16, look: [0.6, 0], face: 'surprised' }, { at: 1.2, pose: 'think', face: 'thinking', yaw: -14, look: [-0.1, 0.5] }, { at: 2.6, pose: 'read', face: 'focused', look: [0, -0.5], yaw: 4 }, { at: 4.4, pose: 'point', yaw: -28, look: [-0.6, 0.1], face: 'serious' }, { at: 5.4, pose: 'show', face: 'proud', yaw: -12, look: [-0.2, 0], act: 'nod' }],
        ends: 6.4,
      },
    },
    talk: {
      ayam: { does: 'Says what he has heard, listens, and knows that the part is there', yaw: 42, look: [0.6, 0.1], face: 'calm', outfit: 'hat', beats: [{ at: 0.2, face: 'serious', act: 'hop', x: 0.08 }, { at: 1, act: 'nod', tilt: 10 }, { at: 1.8, face: 'puzzled', tilt: -14, look: [0.6, 0.3] }, { at: 2.8, face: 'excited', act: 'hop', tilt: 0 }, { at: 3.6, act: 'squash', face: 'focused' }, { at: 4.7, face: 'proud', act: 'hop', yaw: 24 }], ends: 5.5 },
      zyren: { does: 'Listens, weighs it, looks at the plan and answers', yaw: -40, look: [-0.6, 0], pose: 'cross', face: 'smirk', beats: [{ at: 0.4, face: 'focused', pose: 'rest', yaw: -30 }, { at: 1.4, pose: 'think', face: 'thinking', look: [-0.5, -0.2] }, { at: 2.5, pose: 'read', face: 'focused', look: [0, -0.5], yaw: -16 }, { at: 3.7, pose: 'show', face: 'proud', yaw: -38, look: [-0.6, 0] }, { at: 4.6, act: 'nod', pose: 'cross', yaw: -18, look: [-0.2, 0] }], ends: 5.5 },
    },
  },

  ayam: {
    hero: { ayam: { does: 'Greets you: hops closer, rolls to both sides, rolls through the air and lands proudly', yaw: -18, look: [-0.2, 0], face: 'calm', outfit: 'hat', beats: [{ at: 0.05, act: 'hop', face: 'happy', x: -0.22, yaw: -6 }, { at: 1, tilt: -28 }, { at: 1.7, tilt: 28, face: 'excited' }, { at: 2.4, tilt: 0, act: 'squash', x: 0 }, { at: 3.2, act: 'flip', face: 'surprised' }, { at: 4.3, face: 'proud', act: 'hop', yaw: -20 }], ends: 5.1 } },
    table: {
      ayam: {
        does: 'On the turntable: looks closely; goes around it; gets down to the cause; knows', yaw: -34, look: [-0.4, -0.2], face: 'focused', outfit: 'hat',
        beats: [{ at: 0.1, act: 'squash', look: [-0.5, -0.6] }, { at: 1, x: -0.2, look: [-0.5, 0.1], yaw: -44 }, { at: 1.8, face: 'puzzled', act: 'spin', x: 0.16, yaw: 24, look: [0.4, 0.3] }, { at: 3, tilt: 20 }, { at: 3.7, tilt: -14, face: 'serious', yaw: -10, look: [-0.3, -0.4] }, { at: 4.5, tilt: 0, act: 'squash', x: 0, look: [0, -0.6] }, { at: 5.5, act: 'flip', face: 'excited', look: [0, 0] }, { at: 6.5, face: 'proud', act: 'hop', yaw: -20, look: [-0.2, 0.1] }],
        ends: 7.3,
      },
    },
    tree: { ayam: { does: 'In his lab coat, hops from part to part with his eyes and jumps when the last one has its place', yaw: -16, look: [0, 0], face: 'calm', outfit: 'scientist', beats: [{ at: 0.1, yaw: 44, look: [0.6, 0.8], face: 'focused', act: 'hop' }, { at: 1.1, look: [0.7, 0.3], tilt: 12, x: 0.12 }, { at: 1.9, look: [0.7, -0.1], tilt: -18, face: 'puzzled' }, { at: 2.95, act: 'squash', look: [0.7, -0.6], tilt: 0, face: 'focused' }, { at: 3.6, act: 'spin', x: 0, face: 'excited', look: [0.3, 0.2] }, { at: 4.7, act: 'hop', face: 'proud', yaw: 22 }], ends: 5.5 } },
    closing: { ayam: { does: 'Bounces up to the words, rolls over once and winks', stands: [0.1, -0.35], yaw: -36, look: [-0.4, 0.1], face: 'calm', outfit: 'hat', beats: [{ at: 0.1, x: 0, z: 0, act: 'hop', face: 'happy' }, { at: 1.1, tilt: -22, face: 'focused' }, { at: 1.8, tilt: 0, act: 'squash' }, { at: 2.6, act: 'flip', face: 'excited', yaw: -20 }, { at: 3.7, face: 'winking', yaw: -4, tilt: 12, act: 'hop' }], ends: 4.7 } },
  },

  zyren: {
    hero: { zyren: { does: 'Uncrosses her arms, walks over, turns once around with her coat flying, opens her hand and takes out her tablet', yaw: 18, look: [0.2, 0], pose: 'cross', face: 'smirk', beats: [{ at: 0.05, pose: 'rest', x: 0.36, over: 1.3 }, { at: 1.4, act: 'spin', pose: 'open', face: 'pleased', yaw: 8 }, { at: 2.8, pose: 'show', face: 'proud', yaw: 26, look: [0.4, 0] }, { at: 3.65, pose: 'read', face: 'smirk', x: 0.3, yaw: 2, look: [0.1, 0] }], ends: 4.7 } },
    walk: {
      zyren: {
        does: 'Walks through a decision from point to point, stops at the options, and leaves the last point to you', start: walkWay.from, yaw: 24, look: [0.4, -0.1], pose: 'rest', face: 'smirk',
        beats: [
          { at: walkWay.legs[0].at, share: walkWay.legs[0].to, over: walkWay.legs[0].over }, { at: 2.7, pose: 'think', face: 'thinking', look: [0.5, 0] }, { at: walkWay.options.choose, act: 'nod' }, { at: walkWay.options.gone - 0.1, pose: 'rest', face: 'focused', look: [0.4, -0.1] },
          { at: walkWay.legs[1].at, share: walkWay.legs[1].to, over: walkWay.legs[1].over }, { at: 7.7, pose: 'show', face: 'proud', yaw: 18, look: [0.2, 0] },
        ],
        ends: walkWay.ends,
      },
    },
    day: { zyren: { does: 'Takes out her tablet, goes through the list, points at one row and nods', yaw: -8, look: [-0.1, 0], pose: 'cross', face: 'smirk', beats: [{ at: 0.1, pose: 'read', face: 'focused', yaw: -26, look: [0, -0.5] }, { at: 1.4, look: [-0.7, 0.4], face: 'thinking', yaw: -36 }, { at: 2.1, pose: 'point', face: 'serious', look: [-0.7, 0.1] }, { at: 3.1, pose: 'think', look: [-0.4, 0.3], yaw: -18, face: 'thinking' }, { at: 3.9, act: 'nod', pose: 'cross', yaw: -24, face: 'proud', look: [-0.3, 0] }], ends: 4.8 } },
    rule: { zyren: { does: 'Steps up to you, opens her hands, waits for your answer and is pleased with it: the last word is yours', stands: [0.15, -0.95], yaw: -30, look: [-0.4, 0], pose: 'cross', face: 'serious', beats: [{ at: 0.1, x: 0, z: 0, over: 1.7 }, { at: 1.7, yaw: 0, look: [0, 0], pose: 'open', act: 'flare' }, { at: 2.5, pose: 'think', face: 'thinking', yaw: 16, look: [0, 0.1] }, { at: 3.4, pose: 'show', face: 'pleased', yaw: -18, look: [0, 0] }], ends: 4.4 } },
    closing: { zyren: { does: 'Turns once around, waves, shows the way to him and winks', yaw: 28, look: [0.3, 0], pose: 'cross', face: 'smirk', beats: [{ at: 0.1, act: 'spin', pose: 'rest' }, { at: 1.45, pose: 'wave', face: 'proud', yaw: 30, look: [0, 0], x: 0.05 }, { at: 2.6, pose: 'show', face: 'pleased', yaw: 10 }, { at: 3.4, face: 'wink', tilt: 8, pose: 'cross', yaw: 22 }], ends: 4.4 } },
  },

  agents: {
    duo: {
      ayam: { does: 'Hops into the first light, turns around once and rolls through the air', stands: [-0.42, -0.5], yaw: 10, look: [0.3, 0.1], face: 'calm', outfit: 'hat', beats: [{ at: 0.1, x: 0, z: 0, face: 'happy' }, { at: 1.4, act: 'spin', yaw: 24, face: 'surprised', tilt: -10 }, { at: 2.6, act: 'flip', face: 'excited', tilt: 0 }, { at: 3.8, face: 'proud', act: 'hop', yaw: 14, look: [0.4, 0] }], ends: 4.7 },
      zyren: { does: 'Walks into the second light, waves and opens her hand', stands: [0.1, -1.15], yaw: -12, look: [-0.2, 0], pose: 'cross', face: 'smirk', beats: [{ at: 0.3, x: 0, z: 0, over: 1.8 }, { at: 2.1, pose: 'wave', yaw: 0, face: 'pleased', look: [0, 0] }, { at: 3.4, pose: 'show', yaw: -20, look: [-0.5, 0], face: 'proud' }, { at: 4, act: 'nod' }], ends: 4.7 },
    },
    close: {
      ayam: {
        does: 'Hops up to the points of light, ducks to look closer, and finds the one that is wrong', yaw: 24, look: [0.4, 0.1], face: 'happy', outfit: 'hat',
        beats: [{ at: 0.1, x: 0.5, face: 'focused', look: [0.6, 0.1], yaw: 36 }, { at: 1.7, act: 'squash', look: [0.6, -0.3] }, { at: 2.15, tilt: -18, look: [0.6, 0.4], face: 'puzzled' }, { at: 3.4, tilt: 0, face: 'surprised', act: 'flip', look: [0.6, 0.2] }, { at: 4.6, face: 'proud', act: 'hop', yaw: 14 }],
        ends: 5.4,
      },
    },
    far: {
      zyren: {
        does: 'Steps back until she sees the whole floor, looks at the plan, and says what she would do first', yaw: -18, look: [-0.3, 0], pose: 'cross', face: 'proud',
        beats: [{ at: 0.1, z: -0.95, over: 1.8, yaw: -8, pose: 'rest', face: 'focused', look: [0, -0.4] }, { at: 1.9, pose: 'read', look: [0, -0.5] }, { at: 3.1, pose: 'think', face: 'thinking', look: [-0.3, 0.3], yaw: 14 }, { at: 4.1, pose: 'point', face: 'proud', look: [-0.4, 0], yaw: -22 }, { at: 4.8, act: 'nod' }],
        ends: 5.5,
      },
    },
    handoff: {
      ayam: { does: 'Listens to the machine, knows the cause, and sends it across', yaw: -36, look: [-0.7, -0.1], face: 'calm', outfit: 'hat', beats: [{ at: 0.1, face: 'focused', tilt: -16, x: -0.06 }, { at: 0.9, act: 'squash', tilt: 0, look: [-0.7, -0.5] }, { at: 1.8, yaw: 34, look: [0.7, 0.2], act: 'spin', face: 'surprised', x: 0 }, { at: 2.6, act: 'hop', face: 'excited' }, { at: 3.7, tilt: 12, face: 'happy' }, { at: 4.6, tilt: 0, act: 'nod', face: 'proud' }, { at: 5.2, act: 'hop' }], ends: 6 },
      zyren: { does: 'Looks up from her tablet, takes what he sends in her open hand, and ticks off one task after the other', yaw: 14, look: [0, -0.5], pose: 'read', face: 'focused', beats: [{ at: 0.85, yaw: -30, look: [-0.7, 0.1], pose: 'rest', face: 'smirk' }, { at: 2.6, pose: 'show', face: 'surprised' }, { at: 3.8, pose: 'read', face: 'focused', look: [-0.1, -0.5], yaw: -14 }, { at: 5.1, pose: 'cross', yaw: -20, look: [0, 0], act: 'nod', face: 'proud' }], ends: 6 },
    },
  },
} as const satisfies Record<string, Record<string, Pair>>;

/** A moment by its address, such as "home/about". */
export function momentOf(address: string, who: 'ayam' | 'zyren'): Moment | undefined {
  const [page, key] = address.split('/') as [string, string];
  return (moments as Record<string, Record<string, Pair>>)[page]?.[key]?.[who];
}
