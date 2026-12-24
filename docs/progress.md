# Progress

If the work stops, start again at the first line that is not done. `git log` shows the same steps.

| Step | State |
|---|---|
| 1. Folder, copy, before pictures, inventory | done |
| 2a. Ayam model, compared with the references | done, see `qa/characters/ayam-*.jpg` (kept out of git) |
| 2b. Zyren model, compared with the references | done, see `qa/characters/zyren-*.jpg` (kept out of git) |
| 3. Movement, expressions, outfits, entrances | done, also for the new product and service pages. The Agents page follows with step 5 |
| 4. Six products, three services, navigation | done. Menu, footer, contact topics and overviews come from `src/data/catalogue.ts` |
| 5. Agents tab | |
| 6. Extra sequences, final check, differences | |

## Decisions made without asking

- **Route for the models:** no `.glb` files and no Blender on this computer, so both are built in Three.js code.
- **Old brief documents and the first character pictures** stay in `Aura Web 2`. They are not needed here.
- **Reference pictures and the comparisons in `qa/characters`** are kept out of git, so they can never be published by accident.
- **Guardian** stands under a white cloth. Every line about it is a placeholder.
- **Old addresses:** `/services/factory-automation` now leads to `/services/automation`, and `/services/digital-twin` to `/products/auraflow`. They are two small pages (`src/layouts/Moved.astro`), because the redirects built into Astro do not work in a subfolder.
- **Eidos looks at a shelf of our own things** (gear, crate, hard hat, bolt, valve, gauge, bearing). The page says that the boxes are drawn by us.
- **All texts about the new products and services are drafts** and say only what the brief says.
- **Nothing is uploaded.** This folder has its own git history and no address to push to yet.
