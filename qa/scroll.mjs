/**
 * Tests that Ayam and Zyren depend on the scroll position and on nothing else. Real pictures of a real browser are compared, with the background held still.
 *
 *   npm run build && node qa/scroll.mjs              all five pages at 1440 x 900
 *   node qa/scroll.mjs dist 390 844 agents           one size, one page
 *
 * For every moment of src/data/moments.ts:
 *   same     the same place reached slowly, by a jump, from below and after a reload gives the same picture
 *   frozen   two pictures three seconds apart, without scrolling, are the same
 *   done     the action is finished when its section is in the middle of the window, and it has not begun before the section comes in
 *   free     over the whole page nobody stands over words, the header or a panel, or on the first screen
 *
 * Needs Playwright: npm i --no-save playwright. Or set PLAYWRIGHT_FROM to a folder that has it.
 */
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { serve } from './serve.mjs';

const from = createRequire(process.env.PLAYWRIGHT_FROM ? join(resolve(process.env.PLAYWRIGHT_FROM), 'x.js') : import.meta.url), { chromium } = from('playwright'), sharp = createRequire(import.meta.url)('sharp');
const [, , root = 'dist', w = '1440', h = '900', ...only] = process.argv, W = Number(w), H = Number(h), small = W < 600;
const PAGES = { products: '/products', agents: '/agents', home: '/', ayam: '/products/ayam', zyren: '/products/zyren' };
const server = await serve(root), browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });

const total = { same: [0, 0], frozen: [0, 0], done: [0, 0], free: [0, 0], live: [0, 0] }, failed = [];
const say = (kind, ok, text) => { total[kind][ok ? 0 : 1]++; if (!ok) failed.push(`${kind}: ${text}`); };

/** Two pictures count as the same when no point differs by more than two of 255 steps. */
async function differs(a, b) {
  const [x, y] = await Promise.all([a, b].map((s) => sharp(s).removeAlpha().raw().toBuffer()));
  let most = 0, many = 0;
  for (let i = 0; i < x.length; i++) { const d = Math.abs(x[i] - y[i]); if (d > most) most = d; if (d > 2) many++; }
  return { most, many };
}

async function check(name) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, isMobile: small, hasTouch: small, deviceScaleFactor: 1 });
  await page.addInitScript(() => localStorage.setItem('auraliss-sound', 'off'));
  const ready = async () => { await page.waitForFunction(() => window.__stage?.()?.actors.size && !document.documentElement.classList.contains('loading') && [...document.querySelectorAll('[data-moment]')].every((m) => window.__stage().actors.has(m.dataset.actor)), null, { timeout: 40000 }); };
  await page.goto(`${server.url}${PAGES[name]}?stage`);
  await ready();
  await page.waitForTimeout(600);
  const go = (y) => page.evaluate((y) => new Promise((done) => { scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(() => requestAnimationFrame(done)); }), y);
  const walk = (a, z) => page.evaluate(([a, z]) => new Promise((done) => { const n = Math.ceil(Math.abs(z - a) / 120); let i = 0; const next = () => { i++; scrollTo({ top: a + ((z - a) * i) / n, behavior: 'instant' }); if (i < n) requestAnimationFrame(next); else requestAnimationFrame(() => requestAnimationFrame(done)); }; next(); }), [a, z]);
  /** The characters as they are on the screen now: no words, a still background, no machines. */
  const picture = async () => {
    await page.evaluate(() => new Promise((done) => { document.documentElement.classList.add('qa-bare'); window.__stage().hold(true); let n = 0; const next = () => (++n > 3 ? done() : requestAnimationFrame(next)); next(); }));
    const shot = Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data, 'base64');
    await page.evaluate(() => { document.documentElement.classList.remove('qa-bare'); window.__stage().hold(false); });
    return shot;
  };
  const bare = () => page.addStyleTag({ content: '.qa-bare body > *:not(:has(canvas)):not(canvas), .qa-bare .skip { opacity: 0 !important; transition: none !important; } .qa-bare body { background: #000 !important; }' });
  await bare();
  const cdp = await page.context().newCDPSession(page);

  /* Where each moment begins and ends, worked out from the layout alone. */
  const moments = await page.evaluate(() => {
    const most = document.documentElement.scrollHeight - innerHeight, H = innerHeight, found = [], phone = innerWidth < 600;
    for (const m of document.querySelectorAll('[data-moment]')) {
      const steps = m.closest('[data-hold]') ? [...m.closest('.shot').querySelectorAll('[data-steps] > *')] : [], room = m.closest('[data-room], section'), key = `${m.dataset.moment} ${m.dataset.actor}`, y = (el) => el.getBoundingClientRect(), at = (v) => Math.min(most, Math.max(0, v + scrollY));
      const box = y(room), rect = y(m), enters = box.top - H + scrollY;
      if (steps.length > 1) found.push({ key, who: m.dataset.actor, enters, ends: steps.map((s) => at(phone ? y(s).bottom - H : y(s).top + y(s).height / 2 - H / 2)) });
      // On a phone the character has a floor of its own under the words.
      else found.push({ key, who: m.dataset.actor, enters, ends: [at(phone && !m.closest('.seq__hold') ? rect.bottom - H * 0.87 : box.top + box.height / 2 - H / 2)] });
    }
    return { found, most };
  });

  const seen = new Map();
  for (const m of moments.found) {
    const last = m.ends.at(-1), key = `${name} / ${m.key}`;
    // Finished when the section is centred, and not begun before it comes in.
    for (const [i, end] of m.ends.entries()) {
      await go(Math.ceil(end) + 1);
      const s = await page.evaluate((who) => { const a = window.__stage().actors.get(who); return { visible: a.visible, second: a.shown.second, ends: a.shown.moment?.ends }; }, m.who);
      say('done', s.visible && s.second >= s.ends[i] - 0.03, `${key}, part ${i + 1}: ${s.visible ? `${s.second.toFixed(2)} of ${s.ends[i]} seconds` : 'not there'} at ${Math.round(end)}`);
    }
    if (m.enters > H * 0.2) {
      await go(Math.max(0, m.enters - 4));
      const early = await page.evaluate(({ who, key }) => { const a = window.__stage().actors.get(who); return a.visible && a.mark && `${a.mark.el.dataset.moment} ${who}` === key ? a.shown.second : 0; }, m);
      say('done', early < 0.05, `${key} has already begun before its section comes in (${early.toFixed(2)} s)`);
    }
    // Two places: on the way, and at the end.
    for (const [n, y] of [Math.round(last - H * 0.32), Math.min(moments.most, Math.round(last) + 2)].entries()) {
      if (y < H * 0.06) continue;
      const id = `${y}`; if (seen.has(id)) continue; seen.set(id, 1);
      const shots = {};
      await go(Math.max(0, y - H * 1.6)); await walk(Math.max(0, y - H * 1.6), y); shots.slowly = await picture();
      if (n) { await page.waitForTimeout(3000); const later = await picture(), d = await differs(shots.slowly, later); say('frozen', d.many === 0, `${key} at ${y}: ${d.many} values differ, by up to ${d.most}`); }
      await go(n ? 0 : moments.most); await go(y); shots['by a jump'] = await picture();
      const below = Math.min(moments.most, y + H * 1.6); await go(below); await walk(below, y); shots['from below'] = await picture();
      if (n) { await page.reload(); await ready(); await bare(); await go(y); shots['after a reload'] = await picture(); }
      for (const how of Object.keys(shots).slice(1)) { const d = await differs(shots.slowly, shots[how]); say('same', d.many === 0, `${key} at ${y}, ${how}: ${d.many} values differ, by up to ${d.most}`); }
      // The test must be able to see a difference: a little further the picture is another one.
      if (!n) { await go(y + Math.round(H * 0.06)); const d = await differs(shots.slowly, await picture()); say('live', d.many > 400, `${key} at ${y}: nothing moves with the scroll (${d.many})`); }
    }
  }

  /* The whole page: who covers what? The drawn picture of the characters is compared with every line of text. */
  const step = Math.round(H * 0.22);
  for (let y = 0; y <= moments.most; y += step) {
    await go(y);
    const over = await page.evaluate((first) => {
      const stage = window.__stage(), here = ['ayam', 'zyren'].map((n) => stage.actors.get(n)).filter((a) => a?.visible && a.floor + a.height * a.scale > -innerHeight / 2 && a.floor < innerHeight / 2);
      if (!here.length) return [];
      if (first) return [`${here.map((a) => a.mark.el.dataset.moment).join()} on the first screen`];
      stage.hold(true);
      return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const { renderer, layer } = stage, k = layer.width / innerWidth, all = new Uint16Array(layer.width * layer.height * 4), found = [];
        renderer.readRenderTargetPixels(layer, 0, 0, layer.width, layer.height, all);
        stage.hold(false);
        const half = (v) => { const e = (v >> 10) & 31, f = v & 1023; return e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024); };
        const solid = (r) => { let n = 0; for (let y = Math.max(0, r.top); y < Math.min(innerHeight, r.bottom); y += 3) for (let x = Math.max(0, r.left); x < Math.min(innerWidth, r.right); x += 3) if (half(all[((layer.height - 1 - Math.floor(y * k)) * layer.width + Math.floor(x * k)) * 4 + 3]) > 0.5) n++; return n * 9; };
        const words = document.createTreeWalker(document.querySelector('main').parentElement, NodeFilter.SHOW_TEXT), range = document.createRange(), head = document.querySelector('[data-header]').getBoundingClientRect().bottom;
        while (words.nextNode()) {
          const t = words.currentNode, el = t.parentElement;
          if (!t.data.trim() || el.closest('script, style, [data-header], svg, .mark, noscript')) continue;
          range.selectNodeContents(t);
          for (const r of range.getClientRects()) {
            if (r.bottom < head || r.top > innerHeight || r.width < 4) continue;
            let see = 1; for (let e = el; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); see *= Number(c.opacity); if (c.visibility === 'hidden') see = 0; }
            if (see < 0.12) continue;
            const n = solid(r); if (n > 36) { found.push(`"${t.data.trim().slice(0, 30)}" (${n} px, opacity ${see.toFixed(2)})`); break; }
          }
        }
        done(found);
      })));
    }, y === 0);
    say('free', !over.length, `${name} at ${y}: ${over.join(', ')}`);
  }
  await page.close();
}

const names = only.length ? only : Object.keys(PAGES), queue = [...names];
await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => { while (queue.length) await check(queue.shift()); }));
await browser.close();
server.close();
const LABEL = { same: 'same picture however the place is reached', frozen: 'frozen without scrolling', done: 'finished when centred, not begun too early', free: 'nobody over words or on the first screen', live: 'the picture does move with the scroll' };
console.log(`${W} x ${H}, ${names.join(', ')}`);
for (const [k, [ok, bad]] of Object.entries(total)) console.log(`  ${bad ? 'FAILED' : 'passed'}  ${LABEL[k]}: ${ok} of ${ok + bad}`);
if (failed.length) { console.log(failed.map((f) => '    ' + f).join('\n')); process.exitCode = 1; }
