// Draws Ayam and Zyren from the front, side, back and above, and every expression, next to the reference pictures.
// Needs the dev server (npm run dev -- --port 4331) and Playwright. PLAYWRIGHT_FROM=<folder with playwright> node qa/characters.mjs
import { createRequire } from 'node:module';
import { existsSync, mkdirSync } from 'node:fs';
const from = createRequire(process.env.PLAYWRIGHT_FROM ? process.env.PLAYWRIGHT_FROM + '/x.js' : import.meta.url), { chromium } = from('playwright'), sharp = createRequire(import.meta.url)('sharp');
const REF = 'references/characters/', OUT = 'qa/characters/', H = 640, base = process.env.BASE ?? 'http://localhost:4331';
mkdirSync(OUT, { recursive: true });
const day = { rim: 0.12 }, night = { rim: 0.85, key: 0.95, ground: [0.035, 0.05, 0.055] };
const a = (o) => ({ who: 'ayam', w: 700, h: 640, box: [0.02, 0.0, 0.96, 1.0], ...day, ...o }), z = (o) => ({ who: 'zyren', w: 520, h: 835, box: [0, 0, 1, 0.976], ...night, ...o });
const hat = { outfit: 'hat' };
const sheets = {
  'ayam-views': [['Reference, front', REF + 'ayam/ayam-front.png'], ['Model, front', a({ ask: hat })], ['Model, side', a({ ask: hat, around: 90 })], ['Model, back', a({ ask: hat, around: 180 })], ['Model, isometric', a({ ask: hat, around: 35, above: 28 })], ['Reference, without hat', REF + 'ayam/ayam-expr-03-surprised.png'], ['Model, without hat', a({ ask: { face: 'surprised' } })], ['Side', a({ around: 90 })], ['Back', a({ around: 180 })], ['Isometric', a({ around: 35, above: 28 })]],
  'ayam-expressions': ['happy', 'focused', 'surprised', 'puzzled', 'serious', 'sleepy', 'excited', 'winking', 'sad', 'skeptical', 'dizzy', 'proud'].flatMap((face, i) => [[`Reference: ${face}`, `${REF}ayam/ayam-expr-${String(i + 1).padStart(2, '0')}-${face}.png`], [`Model: ${face}`, a({ ask: { face } })]]),
  'zyren-views': [['front', 0, 0], ['left', -62, 0], ['right', 62, 0], ['back', 180, 0], ['isometric', 35, 22], ['top', 0, 52]].flatMap(([n, around, above]) => [[`Reference, ${n}`, `${REF}zyren/zyren-view-${n}.png`], [`Model, ${n}`, z({ around, above })]]),
  'zyren-expressions': [['Reference, front', REF + 'zyren/zyren-front.png'], ...['smirk', 'focused', 'pleased', 'surprised', 'serious', 'thinking', 'proud', 'wink'].map((face) => [face, z({ ask: { face }, w: 720, h: 640, box: [-0.05, 0.05, 1.1, 2.3], ...day, rim: 0.7, ground: undefined })])],
};
const per = { 'ayam-views': 5, 'ayam-expressions': 6, 'zyren-views': 6, 'zyren-expressions': 3 }, only = process.argv[2];
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await browser.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message));
// No live reload while the pictures are taken.
await page.addInitScript(() => { window.WebSocket = class extends EventTarget { constructor() { super(); this.readyState = 3; } send() {} close() {} }; });
// An empty page of the site, so that nothing but the character is drawn.
await page.route('**/qa-lab', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en"><body></body></html>' }));
await page.goto(base + '/qa-lab');
await page.addScriptTag({ type: 'module', url: '/qa/lab.ts' });
await page.waitForFunction(() => window.lab);
const label = (text, w) => sharp({ text: { text: `<span foreground="#ffffff" background="#222222"> ${text} </span>`, rgba: true, dpi: 110, width: w } }).png().toBuffer();
let warm = false;
for (const [name, cells] of Object.entries(sheets)) {
  if (only && !name.startsWith(only)) continue;
  const row = [];
  for (const [text, what] of cells) {
    let img;
    if (typeof what === 'string') img = existsSync(what) ? await sharp(what).resize({ height: H }).png().toBuffer() : null;
    else {
      await page.setViewportSize({ width: what.w, height: what.h });
      for (let k = warm ? 1 : 0; k < 2; k++) { await page.evaluate((q) => window.lab(q), what); await page.evaluate(() => new Promise((d) => requestAnimationFrame(() => requestAnimationFrame(d)))); if (!warm) await page.waitForTimeout(900); }
      warm = true;
      img = await sharp(await page.screenshot()).resize({ height: H }).png().toBuffer();
    }
    if (img) row.push({ img, text, width: (await sharp(img).metadata()).width });
  }
  const put = [], n = per[name];
  let x = 0, y = 0, wide = 0;
  for (const [i, c] of row.entries()) { if (i && i % n === 0) { x = 0; y += H + 8; } put.push({ input: c.img, left: x, top: y }, { input: await label(c.text, c.width - 20), left: x + 10, top: y + 10 }); x += c.width + 8; wide = Math.max(wide, x); }
  await sharp({ create: { width: wide, height: y + H, channels: 3, background: '#808080' } }).composite(put).jpeg({ quality: 90 }).toFile(`${OUT}${name}.jpg`);
  console.log(OUT + name + '.jpg');
}
console.log(errors.length ? [...new Set(errors)].join('\n') : 'No errors.');
await browser.close();
