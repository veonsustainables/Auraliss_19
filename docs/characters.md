# Ayam and Zyren

Both are real 3D models, written in Three.js code and modelled after the pictures in `references/characters/`. The reference pictures themselves are never shown on the site and never published.

- **Ayam, AI Super Engineer:** a glossy drop of golden gel with two large dark eyes. No body, no mouth. In most scenes he wears his white hard hat.
- **Zyren, Super Admin:** a small, calm figure in a dark hood, with a long open coat, one light and one dark sleeve, and a cape lined in turquoise.

`qa/characters/` holds pictures of both from the front, side, back and at an angle, next to the references (kept out of git, because the references are in them). `node qa/characters.mjs` makes them again.

## What the scroll moves

- Every place where one of them appears is a **moment** in `src/data/moments.ts`: where they stand, what they do beat by beat, their face and what they wear.
- When the page loads, each moment is acted once out of sight and written down as an animation clip (`clip.ts`). On the page the clip is only set to a second. No clock runs it.
- The second comes from `howFar()` in `src/lib/moment.ts`: 0 when the section begins to be held, 1 when the hold ends. The same scroll position always gives the same pose, whether you scrolled slowly, flicked, or pulled the scrollbar.
- `data-pin` marks what is held. It is a plain sticky box in a track that is one screen longer. `placeHolds()` measures the height at which it stops, after fonts and models have loaded, after a change of the window and on every new page.

## What goes on without scrolling

A second, small layer lies on top (`living.ts`). It never starts, stops or replaces an action.

| What | How |
|---|---|
| Breathing, blinking, a slight float and jiggle (Ayam), a gentle sway of the coat (Zyren) | About 1 percent of their height on average. The largest is Ayam's float, 4 percent up and down over a few seconds |
| Eyes | Follow the mouse anywhere on the page. Ayam's eyes slide over his face, under the hat and never off it. Zyren has pupils of their own |
| Head | Follows a little, by 9.6 degrees at most |
| On a phone | The eyes follow a finger, then go back to the middle |
| Closed eyes | Do not follow |

## Zyren's clothes

Coat, overcoat, cape and lab coat are one garment. It hangs on eight chains of three joints each (`cloth.ts`): seven around the hem and one for the narrow panel in front. The chains hang on her chest, so they are pulled along by steps, turns and arms, are blown by fast scrolling, and settle. Her legs push the cloth from inside. Her arms are always outside the coat, and the cloth makes a soft hollow where one lies on it.

## Where they are

| Page | Who | Moments |
|---|---|---|
| Home, Products, Agents | both | four each, nobody on the first screen |
| Ayam | only Ayam, also on the first screen | four |
| Zyren | only Zyren, also on the first screen | five |
| Everything else | nobody, and their models are not loaded | none |

On the Ayam page Zyren's model is not loaded, and the other way round. [placements.md](placements.md) lists every place with the start and end of its hold. [expressions.md](expressions.md) is the table of faces and outfits, written by `npm run cast`. That command also stops with an error if a page has too many moments, if someone is on the wrong page, or if Ayam has his hard hat in less than 70 percent of his.

## Size

Set once, in `src/styles/tokens.css`:

| Value | What |
|---|---|
| `--stature` | Zyren's height. A smaller one for phones |
| `--ayam` | Ayam's box as a share of hers, with the hat. His body is about 40 percent of her height |
| `--floor` | The floor line, from the top of the window |

Only the first screen and the turntable on the Ayam page are larger (`grow`, at most 1.2).

## Where things are

| What | Where |
|---|---|
| What they do on each page | `src/data/moments.ts` |
| How far a moment has come | `src/lib/moment.ts` |
| Their places in the layout | `src/components/Figure.astro` |
| Ayam: body and movement | `src/stage/characters/ayam.ts` |
| Ayam: the gel and the eyes | `gel.ts` |
| Zyren: movement | `zyren.ts` |
| Zyren: body, coat and face | `figure.ts` |
| Zyren: the chains of her clothes | `cloth.ts` |
| What both share: acting a moment, playing the clip, eyes, blinking | `living.ts`, `clip.ts` |
| Light, edge light, shadow | `look.ts` |
| Expressions as numbers | `faces.ts` |
| Hard hat, glasses, lab coat | `hat.ts`, `wear.ts` |

After a change, make the still pictures again: `npm run stills -- ayam zyren`. Then build and run `node qa/scroll.mjs` and `node qa/live.mjs`.
