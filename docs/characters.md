# Ayam and Zyren

Both are real 3D models, written in Three.js code and modelled after the pictures in `references/characters/`. There was no `.glb` file and no Blender on the computer, so this was the route the brief asked for. The reference pictures themselves are never shown on the site and never published.

- **Ayam, AI Super Engineer:** a glossy drop of golden gel with two large dark eyes. No body, no mouth. He hovers a little, hops from place to place, and every push runs through him as jelly.
- **Zyren, Super Admin:** a small, calm figure in a dark hood, with a long open coat, one light and one dark sleeve, and a cape lined in turquoise. She plants her feet and walks step by step. The coat and cape arrive a little later than she does.

`qa/characters/` holds pictures of both from the front, side, back and at an angle, next to the references (kept out of git, because the references are in them). `node qa/characters.mjs` makes them again.

## What they do by themselves

| | Ayam | Zyren |
|---|---|---|
| **Eyes** | Follow the cursor, then go back to the heading you read, or to Zyren | The same. The head follows the eyes, the body comes last |
| **Blinks** | At irregular times, sometimes twice | The same |
| **Small life** | Breathes, wobbles, bubbles rise in the gel, now and then a hop or a turn | Breathes, shifts her weight, the hem of the coat swings, now and then a look around |
| **Movement** | Short ways he floats, longer ones he hops | Walks with planted feet, turns all the way round, bends her knees |
| **Poses** | Reads his display, looks at something, rests on the floor | Arms crossed, arms down, thinking, pointing, reading, showing something |
| **Entrance and exit** | Motes of light gather into the body | The same |

An expression blends into the next in about 0.2 seconds. Nothing is a picture that gets swapped.

## When they appear

- Never on the loader and never on the first screen of a page. They come in once most of the first screen is gone, and leave when you scroll back up. The code is in `src/stage/index.ts` (`past`) and `actor.ts`.
- They stand in empty boxes of the layout, so they never sit on text or buttons. On phones the boxes are smaller.
- They turn toward what they react to.
- After 30 seconds without input Ayam gets sleepy. After a second of very fast scrolling he gets dizzy.

## Expressions and outfits

13 expressions for Ayam, 8 for Zyren, and four outfits: none, hard hat (Ayam only), lab coat with glasses, sunglasses. `src/data/cast.ts` says which section asks for what. [expressions.md](expressions.md) is the full table, written by `npm run cast`.

Rules the code keeps by itself: sunglasses at most once per page, one special outfit at a time, and most sections without any.

## Where things are

| What | Where |
|---|---|
| Ayam: movement and life | `src/stage/characters/ayam.ts` |
| Ayam: the gel and the eyes | `gel.ts` |
| Zyren: movement and life | `zyren.ts` |
| Zyren: body, coat and face | `figure.ts` |
| What both share: attention, blinking, arriving | `living.ts` |
| Light, motes, reflection | `look.ts` |
| Expressions as numbers | `faces.ts` |
| Hard hat, glasses, lab coat | `hat.ts`, `wear.ts` |
| Ayam's display | `hologram.ts` |

After a change, make the still pictures again: `npm run stills -- ayam zyren`.
