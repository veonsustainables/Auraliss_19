/** The names of every expression and outfit. What each section of the site asks for is in src/data/cast.ts. */
export const ayamFace = ['calm', 'happy', 'focused', 'surprised', 'puzzled', 'serious', 'sleepy', 'excited', 'winking', 'sad', 'skeptical', 'dizzy', 'proud'] as const;
export const zyrenFace = ['smirk', 'focused', 'pleased', 'surprised', 'serious', 'thinking', 'proud', 'wink'] as const;
/** hat: Ayam's hard hat. scientist: lab coat and glasses. sunglasses: once per page at most. */
export const outfits = ['none', 'hat', 'scientist', 'sunglasses'] as const;
export type AyamFace = (typeof ayamFace)[number];
export type ZyrenFace = (typeof zyrenFace)[number];
export type Outfit = (typeof outfits)[number];
