# Progress

## The fix of 29 December 2026

On the branch `fix-characters-hold`, from the tag `before-fix-2`. On this computer only, not pushed.

| Step | State |
|---|---|
| 0. Tag, branch, list of every place | done, see [placements.md](placements.md) |
| 1. Hold, action, move on | done in all 21 moments |
| 2. Small motion, eyes on the mouse | done, see [characters.md](characters.md) |
| 3. Coat, overcoat and cape | done, the cause is in [bugs.md](bugs.md) |
| 4. Ayam and Zyren pages | done |
| 5. Tests | done, see below |

Last run, on the finished build in Chrome:

| Test | Sizes | Result |
|---|---|---|
| `qa/scroll.mjs`: holds, start and end, five poses, same picture however you got there, nobody over words | 1440 x 900 and 390 x 844 | 2,113 checks passed. Also passed at 1920 x 1080 and 1024 x 768 |
| `qa/live.mjs`: flicks and scrollbar jumps, small motion, eyes, touch, who is on which page, new window size | 1440 x 900 and 390 x 844 | 935 checks passed |
| `qa/header.mjs`: header and menus on 19 pages | mouse, tablet, phone | 2,010 checks. All passed, but one of the mouse runs had 5 misses while another test was running, and none when run alone |
| `qa/products.mjs`: six products | 1440, 1024 and 390, also without scripts | 132 checks passed |
| `qa/pages.mjs`: every page | 1440 and 390 | 301 passed, 1 failed, see below |
| `qa/visit.mjs`: clicking through the site, new window sizes | 1440, 1024, 1920 | 99 checks passed |

**The one that failed:** on the Products page on a phone, two small words on the rings in "Different paths, same centre" can cross for a moment ("repairs" and "weighs"). They turn slowly by themselves. It was the same before this fix, and that section was to stay as it is.

Not tested: a real phone, a real touch screen (touch was simulated in Chrome), Safari and Firefox.

Decided on the way:

- The Zyren page has five moments. The rule of four at most is older than this brief.
- Nobody stands on the first screen of Agents. The two begin directly under it.
- The words on the closing of each page still name the other one ("Ayam finds it. Zyren decides when."), because the copy was to stay.

## The fix of 28 December 2026

On the branch `fix-characters-scroll`, from the tag `before-fix`.

| Step | State |
|---|---|
| 0. Tag, branch, bugs reproduced | done, see [bugs.md](bugs.md) |
| 1. Characters move only with the scroll | done, see [characters.md](characters.md) |
| 2. Where they appear | done, the table is [expressions.md](expressions.md) |
| 3. Size and hard hat | done. 10 of 12 moments with the hat (83 percent) |
| 4. Zyren whole from every side | done |
| 5. Header, menus, six products | done |
| 6. Sync and hand-off, no heart monitor | done |
| 7. Guardian | done, all text is draft |
| 8. Scroll audit | done, see [motion-inventory.md](motion-inventory.md) |
| 9. Tests | done, see below |

Last run, on the finished build in Chrome:

| Test | Sizes | Result |
|---|---|---|
| `qa/scroll.mjs`: the characters | 1440, 1920, 1024 and 390 wide | 1,814 checks passed |
| `qa/header.mjs`: header and menus on 19 pages | mouse, tablet, phone | 2,010 checks passed |
| `qa/products.mjs`: six products | 1440, 1024 and 390, also without scripts | 132 checks passed |
| `qa/pages.mjs`: every page | 1920, 1440, 1024 and 390 | 616 checks passed |
| `qa/visit.mjs`: clicking through the site, new window sizes | 1440, 1024, 1920 | 99 checks passed |

Not tested: a real phone, Safari and Firefox, a real touch screen (touch was simulated in Chrome), and how the site sounds.

Decisions made without asking:

- **Four moments per page at most**, so some sections have none: "What he is good at" on Ayam's page, and the list at the end of Agents.
- **The turntable on the Ayam page is a section of its own**, because nobody may stand on a first screen.
- **The line about Guardian on Agents** was changed although the brief says "nothing else there". It said that Guardian is a placeholder.
- **Pictures without a character stay in view longer than one screen** while their words walk past. Nothing stands still there.

# Before that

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
- **Old addresses:** `/services/factory-automation` now leads to `/services/automation`, and `/services/digital-twin` to `/products/auraflow`. They are two small pages (`src/layouts/Moved.astro`), because the redirects built into Astro do not work in a subfolder.
- **Eidos looks at a shelf of our own things** (gear, crate, hard hat, bolt, valve, gauge, bearing). The page says that the boxes are drawn by us.
- **All texts about the new products and services are drafts** and say only what the brief says.
- **Pushed to `veonsustainables/Auraliss_18` on 28 December 2026**, when the user asked for it.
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

- A look at the text about Guardian.
- A look at all new texts. They are drafts.
- What was already open: logo, contact details, quotes, team, research, blog posts, an email service for the form, pictures of the real dashboards.
