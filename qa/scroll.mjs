/**
 * Tests that every action of Ayam and Zyren is played by the scroll, and only while its section is held. Real pictures of a real browser are compared, with the background held still.
 *
 *   npm run build && node qa/scroll.mjs              all five pages at 1440 x 900
 *   node qa/scroll.mjs dist 390 844 agents           one size, one page
 *
 * For every moment of src/data/moments.ts:
 *   held     the section stands still for one screen of scrolling, with the whole character in the window
 *   start    before the hold the character is in the first pose
 *   end      the last pose comes at the very end of the hold, not before, and stays after it
 *   poses    the pictures at the start, 25 %, 50 %, 75 % and the end are clearly different. They are kept in qa/poses/
 *   same     the same place reached slowly, by a jump, from below and after a reload gives the same picture
 *   free     over the whole page nobody stands over words, the header or a panel
 *
 * Small motion, eyes, flicks and first screens are tested in qa/live.mjs.
 * Needs Playwright: npm i --no-save playwright. Or set PLAYWRIGHT_FROM to a folder that has it.
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { serve } from './serve.mjs';

const from = createRequire(process.env.PLAYWRIGHT_FROM ? join(resolve(process.env.PLAYWRIGHT_FROM), 'x.js') : import.meta.url), { chromium } = from('playwright'), sharp = createRequire(import.meta.url)('sharp');
const [, , root = 'dist', w = '1440', h = '900', ...only] = process.argv, W = Number(w), H = Number(h), small = W < 600;
const PAGES = { products: '/products', agents: '/agents', home: '/', ayam: '/products/ayam', zyren: '/products/zyren' };
const server = await serve(root), browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });

const total = { held: [0, 0], start: [0, 0], end: [0, 0], poses: [0, 0], same: [0, 0], free: [0, 0] }, failed = [], changes = [];
mkdirSync('qa/poses', { recursive: true });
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

  /* Where each hold begins and ends, worked out from the layout alone. */
  const moments = await page.evaluate(() => ({
    most: document.documentElement.scrollHeight - innerHeight,
    found: [...document.querySelectorAll('[data-moment]')].map((m) => {
      const pin = m.closest('[data-pin]'), track = pin.parentElement.getBoundingClientRect(), rest = parseFloat(getComputedStyle(pin).top) || 0;
      return { key: `${m.dataset.moment} ${m.dataset.actor}`, who: m.dataset.actor, start: track.top + scrollY - rest, room: track.height - pin.offsetHeight };
    }),
  }));
  const at = (m) => page.evaluate(({ who, key }) => {
    const a = window.__stage().actors.get(who), mark = a.mark && `${a.mark.el.dataset.moment} ${who}` === key ? a.mark : null, box = mark?.el.getBoundingClientRect();
    return { there: a.visible && !!mark, second: a.shown.second, ends: mark?.moment.ends, top: innerHeight / 2 - a.floor - a.height * a.scale, feet: innerHeight / 2 - a.floor, box: box && [box.left, box.top].map((v) => Math.round(v * 2) / 2).join() };
  }, m);

  /** How much of a character has changed since the last call: a share of all the points that belong to it in one of the two pictures. Read from the layer the characters are drawn on, without the background. */
  const change = (who) => page.evaluate((who) => {
    const stage = window.__stage(), a = stage.actors.get(who), others = [...stage.actors].some(([n, o]) => n !== who && o.visible);
    stage.hold(true);
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
      const { renderer, layer } = stage, { width: w, height: h } = layer, k = w / innerWidth, gap = Math.max(2, Math.round(3 * k)), all = new Uint16Array(w * h * 4), now = [];
      renderer.readRenderTargetPixels(layer, 0, 0, w, h, all);
      stage.hold(false);
      const half = (v) => { const e = (v >> 10) & 31, f = v & 1023; return e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024); }, see = (v) => Math.sqrt(v / (1 + v));
      // With two of them on the screen each one is looked at in its own half.
      const x0 = a.spot.x + innerWidth / 2, wide = (a.height * a.scale) * 0.5;
      for (let y = 0; y < h; y += gap) for (let x = 0; x < w; x += gap) { const i = (y * w + x) * 4, on = half(all[i + 3]) > 0.5 && (!others || Math.abs(x / k - x0) < wide); now.push(on ? [see(half(all[i])), see(half(all[i + 1])), see(half(all[i + 2]))] : null); }
      const last = window.qaLast; window.qaLast = now;
      if (!last || last.length !== now.length) return done(1);
      let is = 0, other = 0;
      now.forEach((p, i) => { const q = last[i]; if (!p && !q) return; is++; if (!p || !q || Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 0.16) other++; });
      done(other / Math.max(1, is));
    })));
  }, who);

  const strips = [];
  for (const m of moments.found) {
    const key = `${name} / ${m.key}`, y = (f) => m.start + m.room * f;
    say('held', Math.abs(m.room / H - 1) < 0.011, `${key}: held for ${(m.room / H).toFixed(2)} screens`);

    // Before, during and after the hold.
    for (const before of [0.3, 0.12, 0.004]) { const from = m.start - H * before; if (from < 0) continue; await go(Math.floor(from)); const s = await at(m); if (s.there) say('start', s.second < 0.02, `${key}: at ${s.second.toFixed(2)} s, ${before} screens before the hold`); }
    const stands = new Set();
    let last = -1;
    for (const f of [0, 0.25, 0.5, 0.75, 0.97, 1]) {
      await go(f === 0 ? Math.ceil(y(0)) : f === 1 ? Math.ceil(y(1)) + 1 : Math.round(y(f)));
      const s = await at(m);
      // On a phone the path of the walk slides along under her feet. It still stands at the same height.
      if (f > 0 && f < 1) stands.add(small && m.key.startsWith('zyren/walk') ? s.box?.split(',')[1] : s.box);
      say('held', s.there && s.top > -2 && s.feet < H + 2, `${key} at ${f}: ${s.there ? `from ${Math.round(s.top)} to ${Math.round(s.feet)}` : 'not there'}`);
      if (f === 0) say('start', s.second < 0.03, `${key}: the hold begins at ${s.second.toFixed(2)} s`);
      if (f === 0.97) say('end', s.second < s.ends - 0.02, `${key}: the last pose is there before the end of the hold`);
      if (f === 1) say('end', s.second >= s.ends - 0.03, `${key}: ${s.second.toFixed(2)} of ${s.ends} s at the end of the hold`);
      say('end', s.second >= last, `${key} at ${f}: goes back`);
      last = s.second;
    }
    say('held', stands.size === 1, `${key} moves while it is held: ${[...stands].join(' / ')}`);
    await go(Math.min(moments.most, y(1) + H * 0.15));
    const after = await at(m);
    if (after.there) say('end', after.second >= after.ends - 0.001, `${key}: not in the last pose after the hold`);

    // Five pictures. Each is clearly another one than the picture before it.
    const steps = [], pages = [];
    await page.evaluate(() => { window.qaLast = null; });
    for (const f of [0, 0.25, 0.5, 0.75, 1]) { await go(f === 1 ? Math.ceil(y(1)) + 1 : Math.ceil(y(f))); await page.waitForTimeout(260); pages.push(await sharp(Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 })).data, 'base64')).resize({ width: small ? 260 : 480 }).toBuffer()); steps.push(await change(m.who)); }
    steps.shift();
    changes.push(`${key.padEnd(34)} ${steps.map((v) => `${Math.round(v * 100)} %`.padStart(5)).join(' ')}`);
    say('poses', Math.min(...steps) > 0.12, `${key}: hardly changes (${steps.map((v) => Math.round(v * 100)).join(', ')} %)`);
    if (!strips.some((s) => s.start === m.start)) strips.push({ start: m.start, pages });

    // Two places, reached in four ways: in the middle of the action, and at its end.
    for (const [n, f] of [0.37, 1].entries()) {
      const to = Math.min(moments.most, Math.round(y(f)) + n), shots = {};
      await go(Math.max(0, to - H * 1.6)); await walk(Math.max(0, to - H * 1.6), to); shots.slowly = await picture();
      await go(n ? 0 : moments.most); await go(to); shots['by a jump'] = await picture();
      const below = Math.min(moments.most, to + H * 1.6); await go(below); await walk(below, to); shots['from below'] = await picture();
      if (n) { await page.reload(); await ready(); await bare(); await go(to); shots['after a reload'] = await picture(); }
      for (const how of Object.keys(shots).slice(1)) { const d = await differs(shots.slowly, shots[how]); say('same', d.many === 0, `${key} at ${f}, ${how}: ${d.many} values differ, by up to ${d.most}`); }
    }
  }
  // One sheet for each page: a row for each hold.
  const [cw, ch] = small ? [260, Math.round((260 * H) / W)] : [480, Math.round((480 * H) / W)];
  if (strips.length) await sharp({ create: { width: 5 * (cw + 6) - 6, height: strips.length * (ch + 10) - 10, channels: 3, background: '#808080' } }).composite(strips.flatMap((s, r) => s.pages.map((input, c) => ({ input, left: c * (cw + 6), top: r * (ch + 10) })))).jpeg({ quality: 86 }).toFile(`qa/poses/${name}-${W}x${H}.jpg`);

  /* The whole page: who covers what? The drawn picture of the characters is compared with every line of text. */
  const step = Math.round(H * 0.22);
  for (let y = 0; y <= moments.most; y += step) {
    await go(y);
    const over = await page.evaluate(() => {
      const stage = window.__stage(), here = ['ayam', 'zyren'].map((n) => stage.actors.get(n)).filter((a) => a?.visible && a.floor + a.height * a.scale > -innerHeight / 2 && a.floor < innerHeight / 2);
      if (!here.length) return [];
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
    });
    say('free', !over.length, `${name} at ${y}: ${over.join(', ')}`);
  }
  await page.close();
}

const names = only.length ? only : Object.keys(PAGES), queue = [...names];
await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => { while (queue.length) await check(queue.shift()); }));
await browser.close();
server.close();
const LABEL = { held: 'held for one screen, with the whole character in view', start: 'in the first pose until the hold begins', end: 'in the last pose at the very end, not before', poses: 'five clearly different poses', same: 'same picture however the place is reached', free: 'nobody over words' };
console.log(`${W} x ${H}, ${names.join(', ')}`);
for (const [k, [ok, bad]] of Object.entries(total)) console.log(`  ${bad ? 'FAILED' : 'passed'}  ${LABEL[k]}: ${ok} of ${ok + bad}`);
if (failed.length) { console.log(failed.map((f) => '    ' + f).join('\n')); process.exitCode = 1; }
console.log(`  How much of the character changes from one picture to the next:\n${changes.map((c) => '    ' + c).join('\n')}`);
