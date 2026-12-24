# What looks different after this update

Compared with the start of this folder (the site as published in v2.2), on every page, at 1440, 1024 and 390 pixels wide. `node qa/shoot.mjs after dist` takes the pictures and `node qa/compare.mjs before after` lists every changed text, place, size, font and colour.

**Unchanged:** all colours, design tokens, fonts, text sizes, spacing, the header, the logo space, the sound and its button, and every sequence that is not named below. The machine comparison finds no changed font, text size or colour on any page.

## Every page

| What | Why |
|---|---|
| Services menu: three services with their new names | Brief, products and services |
| Products menu: six products | Brief |
| Footer: the same names, so it is 34 pixels taller on a wide screen | It lists everything |
| The new Ayam and Zyren in every place where the wolf and the moth stood | Brief, characters |
| No character on the first screen | Brief, when they appear |

## Page by page

| Page | Difference |
|---|---|
| Home | The first screen has no characters any more. New names in the two service sections and under "Where does it hurt?", whose lines now mend. New section "Nine blocks, one floor". The notes open like covers. Same places for the characters, but smaller boxes, because the new figures are wider and lower. |
| Services | Summary, three service sections with a sign that draws itself, "Which one first?" gets sorted, has two rows more and names all offers. One old row was replaced. The summary is one line longer, so the button below it is 21 pixels lower. |
| Automation as a Service | New name and address (`/services/automation`). Content as in v2.2. "What we connect" and "How a project runs" move now. |
| Electrical and Instrumentation, Application as a Service | New pages |
| Products | Opens with the six products arriving, then Ayam and Zyren as before. "Same moment, two points of view" comes together from two sides. |
| Ayam | New text, because he has no legs, ears or tail any more. He turns 360 degrees. The list of his skills passes under a lens. |
| Zyren | New text. She walks through her decision graph. Two lists move. |
| Nimolink, Eidos, Guardian | New pages. Guardian is a placeholder. |
| Auraflow | The former Digital Twin page, with a new name, address (`/products/auraflow`) and opening |
| Agents | New from top to bottom. [agents-tab-before.md](agents-tab-before.md) lists what was there. |
| Research | A pen circles the questions |
| Blog | The latest note rolls out, earlier notes come in like typed lines. In a post, the corner of "Read next" lifts. |
| Contact | No characters beside the heading. They watch from the footer. On a phone the form is therefore 360 pixels higher. The list of topics has the new names. |
| Page not found | No character on the first screen |

## Repaired on the way

- Services on a phone: the label "Since you can see the machine" ran off the screen. It wraps now.

## Not visible

- The old addresses `/services/factory-automation` and `/services/digital-twin` lead to the new pages.
- The code of the wolf, the moth, Kiln and Murmur is gone.
- `src/audio/config.ts` has seven lines for the new page names. They use the values the old pages had, or values close to them.

## Speed

Frames per second while scrolling Home on this computer. 60 is the most a normal screen shows.

| | Before | Now |
|---|---|---|
| Desktop | 58 | 55 |
| Simulated phone with a quarter of this computer's speed | 48 | 39 |

The other pages measured on a desktop (Products, Zyren, Nimolink, Agents, Automation, Application) run at 58 to 60. Home is slower because the characters now stand in most of its sections. On a device that stays slow, the 3D picture lowers its own resolution.
