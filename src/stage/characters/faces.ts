/**
 * The expressions of Ayam and Zyren, as numbers. The eyes blend from one to the next, so no picture is ever swapped.
 * Lengths are shares of half the width of Ayam's body, and of half the width of Zyren's face.
 */
import type { AyamFace, ZyrenFace } from '../../data/expressions';

/** One of Ayam's eyes. `slant` is above 0 when the outer end of the lid is higher. */
export interface GelEye { sx: number; sy: number; up: number; square: number; top: number; slant: number; low: number; bulge: number; arc: number; dir: number; thick: number; line: number; white: number; spiral: number; star: number; tear: number }
export const EYE_KEYS = ['sx', 'sy', 'up', 'square', 'top', 'slant', 'low', 'bulge', 'arc', 'dir', 'thick', 'line', 'white', 'spiral', 'star', 'tear'] as const satisfies readonly (keyof GelEye)[];
const open: GelEye = { sx: 0.208, sy: 0.258, up: 0, square: 0, top: 0.42, slant: 0, low: -0.42, bulge: 0, arc: 0, dir: 1, thick: 0.05, line: 0, white: 0, spiral: 0, star: 0, tear: 0 };
/** `eyes`: his right one (on the left when he faces you) and his left one. `side` moves the irises when the white of the eye shows. */
export interface GelFace { eyes: [GelEye, GelEye]; blush: number; side: number; ridge: number }
const both = (e: Partial<GelEye>, blush: number, rest: Partial<GelFace> = {}): GelFace => ({ eyes: [{ ...open, ...e }, { ...open, ...e }], blush, side: 0, ridge: 0, ...rest });

export const ayamFaces: Record<AyamFace, GelFace> = {
  calm: both({}, 0.5),
  happy: both({ arc: 1, dir: 1, sx: 0.176, sy: 0.15, thick: 0.074 }, 1),
  focused: both({ sx: 0.218, square: 1, top: 0.062, slant: 0.1, low: -0.172 }, 0.12, { ridge: 1 }),
  surprised: both({ sx: 0.222, sy: 0.278, up: 0.012 }, 0.25),
  puzzled: { eyes: [{ ...open, sx: 0.214, square: 0.6, top: 0.062, slant: -0.18, low: -0.2, bulge: 0.025 }, { ...open, sx: 0.19, sy: 0.254, up: 0.05 }], blush: 0.62, side: 0, ridge: 0.8 },
  serious: both({ sx: 0.212, sy: 0.246, top: 0.052, slant: 0.37 }, 0.5, { ridge: 1 }),
  sleepy: both({ arc: 1, dir: -1, sx: 0.186, sy: 0.1, thick: 0.038, up: -0.125 }, 0.75),
  excited: both({ sx: 0.214, sy: 0.262, low: -0.196, bulge: 0.055, star: 1 }, 1.05),
  winking: { eyes: [{ ...open, arc: 1, dir: 1, sx: 0.182, sy: 0.092, thick: 0.045, up: -0.005 }, { ...open, sx: 0.19, sy: 0.25 }], blush: 0.9, side: 0, ridge: 0 },
  sad: both({ sx: 0.212, sy: 0.27, top: 0.125, slant: -0.42, low: -0.2, bulge: 0.035, tear: 1 }, 0.62, { ridge: 0.9 }),
  skeptical: both({ sx: 0.232, square: 1, top: 0.034, slant: 0.03, low: -0.178, bulge: 0.012, line: 1, white: 1 }, 0.55, { side: 0.1, ridge: 0.35 }),
  dizzy: both({ sx: 0.215, sy: 0.215, spiral: 1 }, 0.4),
  proud: both({ sx: 0.214, sy: 0.212, top: 0.05, line: 1 }, 0.6, { ridge: 0.15 }),
};

/** Zyren: the stroke over the eye, the eye under it and the small mouth. One set for each side, her right first. */
export interface InkEye { /** Height of the eye below the stroke. */ open: number; /** The stroke: height, how far the inner end is lower, how round it is. */ lift: number; slant: number; curve: number; /** 1 is an arc instead of an eye: a wink or a smile. */ arc: number; size: number }
export const INK_KEYS = ['open', 'lift', 'slant', 'curve', 'arc', 'size'] as const satisfies readonly (keyof InkEye)[];
/** The mouth: half its width, how far the corners rise, how far it sits to the side, and how much one corner is higher. */
export interface InkFace { eyes: [InkEye, InkEye]; mouth: { wide: number; smile: number; side: number; tilt: number; open: number } }
const ink: InkEye = { open: 0.11, lift: 0, slant: 0.018, curve: 0.026, arc: 0, size: 1.05 }, lips = { wide: 0.084, smile: 0.025, side: 0.006, tilt: 0.004, open: 0 };
const pair = (e: Partial<InkEye>, mouth: Partial<InkFace['mouth']> = {}): InkFace => ({ eyes: [{ ...ink, ...e }, { ...ink, ...e }], mouth: { ...lips, ...mouth } });
export const zyrenFaces: Record<ZyrenFace, InkFace> = {
  smirk: pair({}),
  focused: pair({ open: 0.082, lift: -0.012, slant: 0.075, curve: 0.01 }, { wide: 0.056, smile: 0.004, tilt: 0 }),
  pleased: pair({ arc: 1, lift: 0.01, slant: 0.02, curve: 0.05 }, { wide: 0.092, smile: 0.04, tilt: 0 }),
  surprised: pair({ open: 0.17, lift: 0.085, slant: -0.05, curve: 0.05, size: 1.08 }, { wide: 0.03, smile: 0, side: 0.01, tilt: 0, open: 1 }),
  serious: pair({ open: 0.094, lift: -0.004, slant: 0.1, curve: 0.004 }, { wide: 0.06, smile: -0.01, side: 0, tilt: 0 }),
  thinking: { eyes: [{ ...ink, open: 0.08, lift: -0.012, slant: 0.06 }, { ...ink, open: 0.12, lift: 0.05, slant: 0.01, curve: 0.04 }], mouth: { ...lips, wide: 0.046, smile: 0.004, side: 0.055, tilt: 0.012 } },
  proud: pair({ open: 0.07, lift: 0.012, slant: 0.035, curve: 0.03 }, { wide: 0.094, smile: 0.034, tilt: 0.012 }),
  wink: { eyes: [{ ...ink, open: 0.115, lift: 0.014, slant: 0.04 }, { ...ink, arc: 1, lift: -0.004, slant: 0.035, curve: 0.012 }], mouth: { ...lips, wide: 0.088, smile: 0.034, tilt: 0.014, side: 0.04 } },
};

/** The faces as rows of numbers, so that they can be blended and written down. */
export const gelRow = ({ eyes, blush, side, ridge }: GelFace) => [...eyes.flatMap((e) => EYE_KEYS.map((k) => e[k])), blush, side, ridge];
export const inkRow = ({ eyes, mouth }: InkFace) => [...eyes.flatMap((e) => INK_KEYS.map((k) => e[k])), mouth.wide, mouth.smile, mouth.side, mouth.tilt, mouth.open];
