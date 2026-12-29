/**
 * Scrolls through every page in single mouse-wheel steps (100 px) and asks after each one what is new.
 *   words    a line of text came into the window, appeared, or changed
 *   picture  part of a picture, a drawing, a card or a machine came into the window
 *   none     nothing new
 * While a section holds still, nothing comes in from below, so there a step only counts when its words change (fix brief 3, section 1).
 *
 *   node qa/steps.mjs [folder of the built site] [page ...] [--size 1440x900] [--json file] [--quiet]
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pagesOf, serve } from './serve.mjs';
const { chromium } = createRequire(`${process.env.PLAYWRIGHT_FROM ?? process.cwd()}/`)('playwright');

const args = process.argv.slice(2), value = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const [W, H] = (value('--size') ?? '1440x900').split('x').map(Number), json = value('--json'), quiet = args.includes('--quiet'), [folder = 'dist', ...only] = args.filter((a) => !a.startsWith('--'));
const site = await serve(folder), pages = pagesOf(folder).filter((p) => !only.length || only.includes(p === '/' ? 'home' : p.slice(1))), small = W < 500, STEP = 100;

// Only words and boxes are measured, so the 3D stage is not needed.
const browser = await chromium.launch({ args: ['--disable-3d-apis'] }), results = {}, queue = [...pages];
async function one() {
  const context = await browser.newContext({ viewport: { width: W, height: H }, isMobile: small, hasTouch: small });
  await context.addInitScript(() => localStorage.setItem('auraliss-sound', 'off'));
  const page = await context.newPage();
  for (let path; (path = queue.shift()); ) {
    await page.goto(site.url + path);
    await page.waitForFunction(() => !document.documentElement.classList.contains('loading'));
    await page.addStyleTag({ content: '*{transition-duration:0s!important}' });
    await page.waitForTimeout(500);
    results[path] = await page.evaluate(async ({ STEP }) => {
      const H = innerHeight, head = document.querySelector('[data-header]')?.getBoundingClientRect().bottom ?? 0, wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const leaves = [...document.querySelectorAll('main *, footer *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !e.closest('[aria-hidden="true"]:not(svg):not(svg *)') && !['SCRIPT', 'STYLE'].includes(e.tagName));
      const art = [...document.querySelectorAll('main svg, main img, main .card, main .mark:not(.figure), main canvas, main video, main input, main textarea, main .frame')];
      const strong = (e) => { let o = 1; for (let n = e; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (s.visibility === 'hidden' && n === e) return 0; o *= Number(s.opacity); if (o < 0.05) return 0; } return o; };
      // What can be seen now: each line of text, and each picture in slices of one step, so that a tall picture counts while it comes in.
      const look = () => {
        const seen = new Set();
        for (const [i, e] of leaves.entries()) { const r = e.getBoundingClientRect(); if (!r.width || r.bottom < head + 6 || r.top > H - 8 || r.right < 4 || r.left > innerWidth - 4) continue; if (strong(e) < 0.3) continue; const line = parseFloat(getComputedStyle(e).lineHeight) || r.height; for (let y = r.top, k = 0; y < r.bottom - 4 && k < 40; y += line, k++) if (y > head - line * 0.5 && y < H - line * 0.6) seen.add(`w${i}.${k}.${e.textContent.trim().slice(0, 40)}`); }
        for (const [i, e] of art.entries()) { const r = e.getBoundingClientRect(); if (r.width < 24 || r.height < 24 || r.bottom < head || r.top > H || r.right < 4 || r.left > innerWidth - 4) continue; if (strong(e) < 0.1) continue; for (let y = r.top, k = 0; y < r.bottom; y += STEP * 0.9, k++) if (y > head - STEP && y < H - 30) seen.add(`p${i}.${k}`); }
        return seen;
      };
      const pins = [...document.querySelectorAll('.seq__hold, .shot__hold, [data-pin]')].filter((e) => getComputedStyle(e).position === 'sticky').map((e) => ({ e, track: e.parentElement, text: (e.closest('section')?.querySelector('h1,h2,h3')?.getAttribute('aria-label') ?? e.closest('section')?.querySelector('h1,h2,h3')?.textContent ?? '').trim().slice(0, 40), cls: (e.closest('section')?.className ?? '').replace(/astro-\S+/g, '').trim() }));
      const max = document.documentElement.scrollHeight - H, steps = [], ever = new Set();
      scrollTo(0, 0); await wait(900);
      let last = look(); last.forEach((s) => ever.add(s));
      for (let y = STEP; y < max + STEP; y += STEP) {
        const now = Math.min(y, max); scrollTo(0, now); await wait(130);
        const seen = look(), fresh = [...seen].filter((s) => !last.has(s)), words = fresh.filter((s) => s[0] === 'w').length, pictures = fresh.filter((s) => s[0] === 'p').length;
        // Held: a sticky part that fills the window and has not moved, with nothing scrolling beside it.
        const held = pins.find(({ e, track }) => { const r = e.getBoundingClientRect(), t = track.getBoundingClientRect(); return r.height > H * 0.9 && Math.abs(r.top - (parseFloat(getComputedStyle(e).top) || 0)) < 1.5 && t.top < r.top - STEP * 0.5 && t.bottom > r.bottom + 1 && !e.closest('.shot:not(.shot--turns)')?.querySelector('[data-steps]'); });
        steps.push({ y: now, words, pictures, held: held ? pins.indexOf(held) : -1 });
        last = seen;
      }
      return { height: max + H, steps, pins: pins.map(({ text, cls }) => ({ text, cls })) };
    }, { STEP });
  }
  await context.close();
}
await Promise.all(Array.from({ length: 7 }, one));
await browser.close(); site.close();

let failed = 0;
for (const path of pages) {
  const { steps, pins, height } = results[path], kind = (s) => (s.words ? 'words' : s.pictures && s.held < 0 ? 'picture' : 'none'), count = { words: 0, picture: 0, none: 0 };
  let run = 0, longest = 0, where = 0;
  for (const s of steps) { const k = kind(s); count[k]++; run = k === 'none' ? run + 1 : 0; if (run > longest) { longest = run; where = s.y; } }
  const holds = pins.map((p, i) => { const mine = steps.filter((s) => s.held === i); return { ...p, steps: mine.length, still: mine.filter((s) => !s.words).length }; }).filter((h) => h.steps), bad = longest > 2;
  if (bad) failed++;
  console.log(`${bad ? 'FAIL' : 'ok  '} ${path.padEnd(38)} ${String(height).padStart(6)} px  ${steps.length} steps: ${count.words} words, ${count.picture} pictures, ${count.none} nothing, longest run of nothing ${longest}${longest ? ` (to y ${where})` : ''}`);
  if (!quiet) for (const h of holds) console.log(`       held ${String(h.steps).padStart(2)} steps, ${h.steps - h.still} with new words: ${h.cls} "${h.text}"`);
}
if (json) writeFileSync(json, JSON.stringify(results));
console.log(failed ? `${failed} pages have a stretch of more than 2 steps with nothing new` : 'every page: never more than 2 steps in a row without something new');
process.exitCode = failed ? 1 : 0;
