# The third fix, 29 December 2026

Compared with the tag `before-fix-3`. Copy, colours, fonts, header, sound, the design and size of both characters and the pages they are on are as they were. Mouse-following eyes, breathing, blinking and the moving coat too.

| Page | Difference |
|---|---|
| Home, Products, Ayam, Zyren, Agents | Nothing is held for a character. They stand beside the block that is being read, scroll with it, and walk or bounce to the next one. One calm action for each block instead of several in a row |
| Every page | Sections follow each other more closely, because every step of the mouse wheel has to bring something new. All pages together are about a third shorter. The longest ones lose the most, blog posts only a little, and Contact is as it was ([progress.md](progress.md) has the numbers) |
| Every page with drawings | Drawings that stood still for a screen without new words now move while they scroll past. Seven sections still stand still, because their text changes at each step ([holds.md](holds.md)) |
| Home, "The work and the decision, in one place" | The second and third line stand on the right. Zyren stands under the first one, and the last one comes later, beside both of them, so that the scroll goes on bringing words. The letters are smaller in low windows |
| Products, "Same moment, two points of view" | The two copies of the machine stand side by side before they become one, instead of lying on each other |
| Guardian | The picture is a little smaller, so that the note under it is free |
| Phones, Home and Zyren page | In two sections Zyren stands between the heading and the text instead of below both |
| Phones, Agents, Products and Ayam page | The words beside a picture stand right under the feet of the characters, not at the lower edge of the window. Sections have less empty space above and below |

---

# The fix of 29 December 2026

Compared with the tag `before-fix-2`. Copy, colours, fonts, header, sound, and the size and design of both characters are as they were.

| Page | Difference |
|---|---|
| Home, Products, Ayam, Zyren, Agents | Every section with a character is held for one screen while the character acts. So these pages are longer, with a little more room between two places of the same character, so that nobody has to be in two places at once |
| Both characters | Livelier actions: rolls, flips, hops, squashes, spins, waving, pointing, a tablet. Eyes that follow the mouse. Breathing, blinking, floating, a swinging coat |
| Zyren | Her resting arms hang slightly further out, outside the coat |
| Ayam page | Ayam is on the first screen, right of the heading. No Zyren |
| Zyren page | Zyren is on the first screen, left of the heading. No Ayam |
| Agents | The two come in directly under the first screen, with the heading "One goes close, one keeps the distance" beside them |
| "What she keeps an eye on" and the hand-off on Agents | The heading stays in view while the section is held |
| Phones | Where several steps belong to one picture, they take turns in one place, so that words and character are seen together |
| Every other page | No change |

---

# The fix of 28 December 2026

Compared with the tag `before-fix`. Colours, fonts, sound and the design of both characters are as they were. The light on the characters is new (an edge light and a shadow on the floor). Text sizes are the same with one exception: where several steps share one screen beside a character, their headings and texts are a little smaller on low windows, so that they fit.

| Page | Difference |
|---|---|
| Every page | Products and Services open by hover, keyboard and tap. The menu, the links and the brand can be reached at every scroll position. Held pictures are one screen long at most, so the pages are shorter. |
| Services (all four), Research, Blog, posts, Contact, page not found, Nimolink, Eidos, Guardian, Auraflow | No characters. Their models are not loaded. |
| Home, Products, Ayam, Zyren, Agents | Three or four moments each, one size, one floor line, moved only by the scroll. |
| Home | Zyren welcomes alone, Ayam looks after the machine, Zyren compares the twin, both wear sunglasses in the showcase. |
| Products | All six products stay in view. |
| Agents | The movement of the hand-off: points of light that become ticked-off tasks. The line about Guardian in the list, because the old one was a placeholder. |
| Auraflow | "Until both move as one": two machines that come to overlap. |
| Guardian | A real page with a picture of its own. All text is draft. New text on its cards on Home and Products. |
| Services | "What a calmer week looks like" shows columns, not a jagged line. |
| Icons of Nimolink and Automation, the unit on Automation, the cabinet, the layers | No zigzag lines. |
| Still pictures | Ayam wears his hard hat in the picture for visitors without motion. |
| Without motion | Pairs stand side by side on one floor line, and never on the first screen. |
| Blog posts, window about 1024 wide | The list of contents no longer runs into the text. |

Frames per second while scrolling, before / now. 60 is the most.

| | Home | Products | Agents |
|---|---|---|---|
| Desktop | 56 / 60 | 56 / 60 | 59 / 60 |
| Simulated phone with a quarter of this computer's speed | 44 / 48 | 56 / 58 | 57 / 52 |

---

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
