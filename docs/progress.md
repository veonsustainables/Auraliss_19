# Progress

If the work stops, start again at the first line that is not done. `git log` shows the same steps.

| Step | State |
|---|---|
| 1. Folder, copy, before pictures, inventory | done |
| 2a. Ayam model, compared with the references | done, see `qa/characters/ayam-*.jpg` (kept out of git) |
| 2b. Zyren model, compared with the references | done, see `qa/characters/zyren-*.jpg` (kept out of git) |
| 3. Movement, expressions, outfits, entrances | done on every page. The table is [expressions.md](expressions.md) |
| 4. Six products, three services, navigation | done. Menu, footer, contact topics and overviews come from `src/data/catalogue.ts` |
| 5. Agents tab | done. What was there before is in [agents-tab-before.md](agents-tab-before.md) |
| 6. A sequence for every section that only faded | done, listed in [motion-inventory.md](motion-inventory.md) |
| 7. Final check, differences | done, see [differences.md](differences.md) |

## Decisions made without asking

- **Route for the models:** no `.glb` files and no Blender on this computer, so both are built in Three.js code.
- **Old brief documents and the first character pictures** stay in `Aura Web 2`. They are not needed here.
- **Reference pictures and the comparisons in `qa/characters`** are kept out of git, so they can never be published by accident.
- **Guardian** stands under a white cloth. Every line about it is a placeholder.
- **Old addresses:** `/services/factory-automation` now leads to `/services/automation`, and `/services/digital-twin` to `/products/auraflow`. They are two small pages (`src/layouts/Moved.astro`), because the redirects built into Astro do not work in a subfolder.
- **Eidos looks at a shelf of our own things** (gear, crate, hard hat, bolt, valve, gauge, bearing). The page says that the boxes are drawn by us.
- **All texts about the new products and services are drafts** and say only what the brief says.
- **Published on 25 December 2026**, when the user asked for it, to `veonsustainables/Auraliss_17`. The pictures in `references/`, the comparisons in `qa/characters/` and the brief documents stay on this computer.
- **Expression table:** three rows were added to the one in the brief (people and stories, how something works, a decision or a result), because some headings fit none of its groups.
- **First screens:** the characters also left the first screens of Home, Contact and the page-not-found page. On short pages they come in at the footer.
- **Agents:** the software agents Kiln and Murmur, their workspace and "One signal" were replaced, because Ayam and Zyren are the agents now. How they work with each product is a draft.
- **Home** has one new section, "Nine blocks, one floor", so that all six products and three services can be found from there.
- **Lab coat and glasses** have no reference picture. They are my own design in the style of the hard hat.
- **Left without a new sequence:** first screens (frozen), "Papers and results" on Research (one sentence that leads into the staircase), Contact and page not found.

## Checked at the end

- Every page at 1440, 1024 and 390 pixels: no errors, no character on a loader or first screen, no words covered by a character, standing or walking in.
- Quick jumps through every page on desktop and phone leave nothing behind on the screen.
- All links and files, at the root address and in a subfolder.
- Text, places, fonts and colours compared with the start: [differences.md](differences.md).

## Not tested

- A real phone, Safari and Firefox. Phone sizes were checked in Chrome.
- How the site sounds. The sound code is the same.

## Still needed from you

- What Guardian does.
- A look at all new texts. They are drafts.
- What was already open: logo, contact details, quotes, team, research, blog posts, an email service for the form, pictures of the real dashboards.
