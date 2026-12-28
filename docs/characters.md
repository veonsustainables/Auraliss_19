# Ayam and Zyren

Both are real 3D models, written in Three.js code and modelled after the pictures in `references/characters/`. The reference pictures themselves are never shown on the site and never published.

- **Ayam, AI Super Engineer:** a glossy drop of golden gel with two large dark eyes. No body, no mouth. In most scenes he wears his white hard hat.
- **Zyren, Super Admin:** a small, calm figure in a dark hood, with a long open coat, one light and one dark sleeve, and a cape lined in turquoise.

`qa/characters/` holds pictures of both from the front, side, back and at an angle, next to the references (kept out of git, because the references are in them). `node qa/characters.mjs` makes them again.

## They move only with the scroll

- Every scene in which one of them appears is a **moment** in `src/data/moments.ts`: where they come from, what they do, their face and what they wear.
- When the page loads, each moment is acted once out of sight and written down as an animation clip (`clip.ts`). On the page the clip is only set to a second (`mixer.setTime`). No clock runs it.
- The second comes from `howFar()` in `src/lib/moment.ts`. It looks at where the section is on the screen and at nothing else. The same scroll position therefore always gives the same picture, whichever way you reached it.
- A moment begins when its place comes into view and is **finished when its section stands in the middle of the screen**. In a picture that holds still, each step of the text has its own part of the moment.
- Nothing goes on by itself: no breathing, blinking, looking around, sleeping, following the cursor. The background and the machines move on as before.

## Where they are

| Page | Moments |
|---|---|
| Home, Products, Zyren, Agents | four each |
| Ayam | three |
| Everything else | none, and their models are not loaded |

Never on the first screen. They stand beside the words, on one floor line. [expressions.md](expressions.md) is the full table, written by `npm run cast`. That command also stops with an error if a page has more than four moments, or if Ayam has his hard hat in less than 70 percent of his.

## Size

Set once, in `src/styles/tokens.css`:

| Value | What |
|---|---|
| `--stature` | Zyren's height. A smaller one for phones |
| `--ayam` | Ayam's box as a share of hers, with the hat. His body is about 40 percent of her height |
| `--floor` | The floor line, from the top of the window |

Only the turntable on the Ayam page is larger (`grow`, at most 1.2).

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
| What both share: acting a moment, playing the clip | `living.ts`, `clip.ts` |
| Light, edge light, shadow | `look.ts` |
| Expressions as numbers | `faces.ts` |
| Hard hat, glasses, lab coat | `hat.ts`, `wear.ts` |

After a change, make the still pictures again: `npm run stills -- ayam zyren`. Then build and run `node qa/scroll.mjs`.
