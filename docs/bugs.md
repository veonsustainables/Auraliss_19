# Bugs found before the fix (tag `before-fix`)

Each one was reproduced in Chrome on the built site before anything was changed. Sizes are for a window of 1440 x 900.

## 1. The characters live by the clock, not by the scroll

**Seen.** At the same scroll position the picture was different each time. Walk on the Zyren page at 22 percent of the page, a third of a second after arriving:

| Reached | Her place (metres) | Her turn (radians) | How solid |
|---|---|---|---|
| slowly from above | -3.62 | 1.47 | 0.66 |
| by a jump | -1.93 | 0.73 | 1 |
| from below | 1.39 | 0.71 | 0.54 |
| after a reload | -3.24 | 1.40 | 1 |

Three seconds later, without any scrolling, every one of these numbers had changed again (from -3.62 to 0.34 in the first row). Ayam turned by 0.75 radians on the Products page while the page stood still.

**Causes.**

- `living.ts`, `ayam.ts`, `zyren.ts`: every value eases on a spring that is moved by the time since the last frame. The pose depends on how long you have been there.
- Things that start by themselves: `Whim` (steps, turns, reading, wind), `Blink`, `glance`, breathing, hovering, and a random `phase` for each visit.
- The eyes follow the cursor (`attend`).
- `actor.ts`: the entrance starts when the mark is first seen and then runs for about two seconds (`entered`, `trip`). A fast scroll is over before it ends.
- `cast.ts`, `scenes.ts` and the sequences send short cues (`cue('ayam', 'spin')`) when a border is crossed **forwards**. Backwards nothing plays, and a jump over the border skips it.
- `cast.ts`: after 30 seconds he falls asleep, and fast scrolling makes him dizzy.

## 2. They appear early, late, or not at all

**Seen.** In the pairs scene of the Products page they are 30 and 37 percent solid a third of a second after a slow arrival, and still walking in. On the Zyren page she comes from 0.95 metres outside each time you return.

**Causes.**

- Presence (`here`) grows for 1.7 seconds from the first frame in which the mark is seen, wherever the section is by then.
- "Past the first screen" (`past`) has two different limits, one for going down and one for going up, so the same place gives two answers.
- Models of later sections are loaded only after the first screen is ready, and then fade in for another 1.1 seconds (`fresh`).

## 3. They have a different size in each section

**Seen.** Pixels for one metre of Zyren: 133, 137, 179, 183, 289, 389. For Ayam: 130, 148, 212, 371.

**Cause.** `actor.ts` fits each character into the box of its section, so the box decides the size.

## 4. Zyren looks half drawn

**Seen.** For more than a second after each entrance her face, coat and trousers are see-through at the same time, and the background shows through her body. On black her trousers cannot be told from the ground. On white her white coat cannot. A dark spot sits on the back of the cape.

**Causes.**

- `look.ts` (`present`): while she gathers out of light, every part gets an opacity below 1, but still writes its depth. The front part hides the parts behind it, and only the background is left to shine through. The coat is in front of almost everything, so it is the worst part.
- `zyren.ts` (`uLab`) blends the coat to white over time, so a grey coat is seen in between.
- `figure.ts`: the outside of the cape is shaded by the round shapes that stand for her arms, although they are behind the cloth. That is the dark spot.
- The edge light depends on the section (`rim`), and is nearly off in light sections.
- Not the cause: the parts are never culled (`frustumCulled` is off), the cape has two sides and a thickness, the camera does not cut her, and no body part is hidden during the change of coat.

## 5. The menus

**Seen.** Hovering Products or Services showed an empty strip, 18 pixels high, on nine of seventeen pages: the services Automation, Electrical and Application, and all six product pages. Moving down to a link closed it. The keyboard focus opened nothing, on any page.

**Causes.**

- `lists.css` has a class `.drop` for a falling light in a list, with a height of 1.1rem. The submenu in `Header.astro` has the same class name. On every page with such a list the submenu became 18 pixels high and hid its own links.
- The submenu opens only by a script (`pointerenter` and the arrow button). There is no rule for keyboard focus, and nothing opens it if the script has not run.
- Not the cause: the canvas has `pointer-events: none`, the header is above the page (10 over 1), no parent is transformed, and there is no gap between the link and the list.

## 6. The six products

**Seen.** While scrolling through the first scene, panels 2 to 6 are hidden until their turn. Halfway through, three are visible. If the script stopped at that point, the others would never come.

**Cause.** `arrivals()` in `products.ts` starts by setting `visibility: hidden` on every panel, and the scene is 620 percent of the screen high.

## 7. Ayam's small panel

**Seen.** When he reads, a small display covers his left half of the face.

**Cause.** `ayam.ts` puts the display 0.51 metres to his side. His body is 0.5 metres wide on that side, so it overlaps as soon as he turns.

## 8. Lines like a heart monitor

`lib/beats.ts` (Agents), `InStep.astro` (Auraflow), the wave in the hand-off (`HandOff.astro`), the signal in `hologram.ts`, and the small icons for Nimolink and Automation.
