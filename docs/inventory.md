# Inventory before the change

Written before anything was touched (tag `start`, AURALISS v2.2). The new characters have to do everything listed here.

## Scroll sequences

All of them are in [motion-inventory.md](motion-inventory.md). In short:

| Page | Sequences at the start |
|---|---|
| Every page | Heading lines, rise and fade, travelling light, night to day, floor and reflection, dust, closing eclipse, reading line, page change, pointer, panel edge |
| Home | Loader, opening, small monitoring picture, scan to twin, shutter and showcase, testimonials in depth, research title, decoded statement, net of questions, light over the team, the name |
| Services | Half matter half light, motif, three layers, calmer line |
| Factory Automation | From machine to dashboard, sensor signatures, dashboard views, alert and decision |
| Digital Twin | Scan, push the copy, feed, in step, four futures |
| Products | Ayam arrives, Zyren arrives, three moments, conversation, orbits |
| Ayam | One shot of Ayam, open machine, dimension lines, parts tree |
| Zyren | One shot of Zyren, dial, gates |
| Agents | Kiln takes shape, Murmur gathers, workspace, sentence to tool, one signal |
| Research | Staircase of papers, years |
| Blog | Hand of cards, magnetic topics, contents rail (post) |
| Contact | Being watched, system check, packet |
| Page not found | Looking too |

## What the characters could do

| Ability | How it worked at the start | Where it lives |
|---|---|---|
| Stand in the page | Each stands in an empty box in the layout (`Mark`). It scrolls with the page and never sits on text. | `src/stage/actor.ts` |
| Idle | Breathing, weight shifts, ear and antenna twitches, tail and wing follow-through, at irregular times | `ayam.ts`, `zyren.ts` |
| Walk | Ayam: planted feet, one step after the other, from the left or the right. Zyren: gliding flight between two boxes | `walk()`, `travels` |
| Turn | Toward an angle the section asks for, up to about 60 degrees, with steps | `ask.yaw` |
| Gaze | Eyes first, then head, then body. Cursor when it moves, now and then the heading you read, each other, or an element a section names | `Living.attend()` |
| Blink | Real lids, irregular, sometimes twice | `Blink` |
| Scroll paths | Steps of a scene change pose, angle, distance, close-up (`data-cue`), single cues play once (`data-cue-once`) | `src/motion/scenes.ts` |
| Poses | Ayam: stand, arms crossed, check a sensor, point, read his hologram, kneel, sit. Zyren: folded, half open, open, bow, close-up | `ask.pose`, `open`, `pitch`, `zoom` |
| Reactions | `nod`, `blink`, `flare`, `ruffle`. In the conversation each line makes the other one react. On Digital Twin Ayam reacts to the slider. On the open machine he nods at the part you point at | `cue()` |
| Contact form | Both watch the field you are filling in, and answer when the message is checked | `pages/contact.ts` |
| Hologram | Live readings above Ayam's wrist | `hologram.ts` |
| Entrance and exit | Motes of light gather into the body, then a walk or a glide. On leaving a page they become light again | `Living.enter()`, `present()` |
| Light | Key light, turquoise edge light from the aura of the section, contact shadow, mirror in the floor | `fur.ts`, `picture.ts` |
| Sound | One soft chime each when their box comes into view, and small notes per page. Tied to the box, not to the body | `src/audio/sound.ts` |
| Close-ups | Up to about twice the size. On phones they fade out above the words | `zoom`, `limit` |
| Phones | Lighter bodies, no mirror, smaller boxes | `small` |
| Without motion or WebGL | Still pictures | `public/stills` |

## Skills

The website skills I can see, and what I use them for.

| Skill | Use here |
|---|---|
| auraliss-motion-design (project) | Direction of every new scroll sequence |
| auraliss-web-quality, web-design-guidelines (project) | Final review: readability, keyboard, phones |
| gsap-core, gsap-timeline, gsap-scrolltrigger, gsap-utils, gsap-performance (project) | The sequences, their timing and their cost |
| gsap-plugins, gsap-frameworks (project) | SplitText is already in use. Clean-up on page change |
| frontend-design (plugin) | New pages and sections in the existing style |
| dataviz | Waveforms, gauges and readings |
| run, code-review, simplify | Checking the result |
| Synced from claude.ai: built-in-browser, web-audio-api-synthesis, ui-sound-design | Browser checks. The two sound skills are not needed, because the sound is frozen |
| Synced from claude.ai: brand-visual-art-direction, cinematic-image-generation, product-photography-mockup, corporate-poster-design, social-media-graphic-design | Not used. They are for pictures and posts |
