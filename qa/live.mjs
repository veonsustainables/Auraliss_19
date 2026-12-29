/**
 * Tests what lives on top of the scroll-driven actions, and who is allowed where.
 *
 *   npm run build && node qa/live.mjs                every part, on a desktop and on a phone
 *   node qa/live.mjs dist flick eyes                 only these parts
 *
 *   flick    wheel flicks and scrollbar jumps: in every single frame the pose belongs to the scroll position of that frame
 *   quiet    when the scroll stops the action stops with it. Only small motion goes on, and it does go on
 *   eyes     the mouse in each corner: the eyes follow, the head turns by 10 degrees at most, and the action does not change
 *   touch    on a phone the eyes follow a finger and go back to the middle after it
 *   first    who is on the first screen: Ayam on his page and Zyren on hers, in the first pose, after a click in the menu and after a reload. Nobody on the others
 *   alone    the Ayam page never shows or loads Zyren, and the other way round
 *   resize   after a change of the window everything is held where a fresh page holds it
 *
 * Needs Playwright: npm i --no-save playwright. Or set PLAYWRIGHT_FROM to a folder that has it.
 */
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { serve } from './serve.mjs';

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ? join(resolve(process.env.PLAYWRIGHT_FROM), 'x.js') : import.meta.url)('playwright');
const PAGES = { home: '/', products: '/products', ayam: '/products/ayam', zyren: '/products/zyren', agents: '/agents' }, [, , root = 'dist', ...only] = process.argv;
const server = await serve(root), browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
const total = {}, failed = [], notes = [];
const say = (kind, ok, text) => { (total[kind] ??= [0, 0])[ok ? 0 : 1]++; if (!ok) failed.push(`${kind}: ${text}`); };

const ready = (p) => p.waitForFunction(() => window.__stage?.()?.actors && !document.documentElement.classList.contains('loading') && [...document.querySelectorAll('[data-moment]')].every((m) => window.__stage().actors.has(m.dataset.actor)), null, { timeout: 40000 });
async function open(path, w = 1440, h = 900) {
  const small = w < 600, context = await browser.newContext({ viewport: { width: w, height: h }, isMobile: small, hasTouch: small, deviceScaleFactor: 1 }), page = await context.newPage(), name = `${path} ${w}`, loaded = [];
  await page.addInitScript(() => localStorage.setItem('auraliss-sound', 'off'));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && say('console', false, `${name}: ${m.text().slice(0, 160)}`));
  page.on('pageerror', (e) => say('console', false, `${name}: ${e.message.slice(0, 160)}`));
  page.on('request', (r) => loaded.push(r.url()));
  await page.goto(`${server.url}${path}?stage`);
  await ready(page);
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    /** Every hold of the page, from the layout alone. */
    window.holds = () => [...document.querySelectorAll('[data-moment]')].map((m) => { const pin = m.closest('[data-pin]'), t = pin.parentElement.getBoundingClientRect(), rest = parseFloat(getComputedStyle(pin).top) || 0; return { key: `${m.dataset.moment} ${m.dataset.actor}`, who: m.dataset.actor, start: Math.round(t.top + scrollY - rest), room: Math.round(t.height - pin.offsetHeight) }; });
    window.go = (y) => new Promise((done) => { scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(() => requestAnimationFrame(done)); });
    window.here = () => [...window.__stage().actors].filter(([, a]) => a.visible && a.floor < innerHeight / 2 + 4 && a.floor + a.height * a.scale > -innerHeight / 2).map(([n, a]) => ({ who: n, key: `${a.mark.el.dataset.moment} ${n}`, second: a.shown.second, top: innerHeight / 2 - a.floor - a.height * a.scale, feet: innerHeight / 2 - a.floor }));
  });
  return { page, loaded, close: () => context.close() };
}

const PARTS = {
  async flick(name, w, h) {
    const { page, close } = await open(PAGES[name], w, h);
    // After the page has drawn a frame, the pose is compared with the place the page stands at.
    await page.evaluate(() => {
      const log = (window.log = { frames: 0, moved: 0, late: 0, worst: 0, run: true });
      let y = scrollY;
      const look = () => {
        if (!log.run) return;
        const stage = window.__stage();
        log.frames++; if (scrollY !== y) log.moved++; y = scrollY;
        // A jump that came after this frame was drawn belongs to the next one.
        if (window.jumped) return;
        for (const [n, a] of stage.actors) if (n !== 'machine' && a.shown && a.visible && a.mark) { const off = Math.abs(a.shown.far - stage.howFar(a.mark.el)); log.worst = Math.max(log.worst, off); if (off > 0.002) log.late++; }
      };
      // A message comes after everything that was drawn in this frame.
      const wire = new MessageChannel(); wire.port1.onmessage = look;
      const next = () => { window.jumped = false; wire.port2.postMessage(0); if (log.run) requestAnimationFrame(next); }; next();
    });
    await page.mouse.move(w / 2, h / 2);
    if (w >= 600) for (const [n, d] of [[6, 700], [3, -1500], [8, 420], [2, 4000], [4, -900]]) { for (let i = 0; i < n; i++) { await page.mouse.wheel(0, d); await page.waitForTimeout(30); } await page.waitForTimeout(180); }
    else { const cdp = await page.context().newCDPSession(page); for (const d of [-900, -1500, 1100, -2400, 800]) await cdp.send('Input.synthesizeScrollGesture', { x: w / 2, y: h / 2, yDistance: d, speed: 6000, preventFling: false }); }
    const most = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (const f of [0.9, 0.1, 0.62, 0.35, 0.8, 0.5, 0, 1]) { await page.evaluate((y) => { window.jumped = true; scrollTo({ top: y, behavior: 'instant' }); }, most * f); await page.waitForTimeout(90); }
    const log = await page.evaluate(() => { window.log.run = false; return window.log; });
    say('flick', log.late === 0 && log.moved > 20, `${name} ${w}: ${log.late} of ${log.frames} frames show another pose, by up to ${log.worst.toFixed(3)} (${log.moved} frames moved)`);
    // Each hold, by one jump: right in the next frame. A flick that is still running out would move the page on, so it has to end first.
    await page.evaluate(async () => { let y = -1, n = 0; while (n < 20) { n = scrollY === y ? n + 1 : 0; y = scrollY; await new Promise((d) => requestAnimationFrame(d)); } });
    for (const m of await page.evaluate(() => holds())) for (const f of [0.8, 0.2]) { const far = await page.evaluate(async ({ who, start, room, f }) => { await go(f > 0.5 ? 0 : document.documentElement.scrollHeight); await go(start + room * f); return window.__stage().actors.get(who).shown.far; }, { ...m, f }); say('flick', Math.abs(far - f) < 0.01, `${name} ${w} ${m.key}: ${far.toFixed(3)} instead of ${f} after a jump`); }
    await close();
  },

  async quiet(name, w, h) {
    const { page, close } = await open(PAGES[name], w, h);
    for (const m of await page.evaluate(() => holds())) for (const f of [0.45, 1]) {
      await page.evaluate(({ start, room, f }) => go(start + room * f), { ...m, f });
      await page.waitForTimeout(1200);
      const run = await page.evaluate(async ({ who }) => {
        const a = window.__stage().actors.get(who), list = [], t = performance.now();
        while (performance.now() - t < 350) { list.push([a.shown.second, a.live.gust, a.spot.x, a.floor]); await new Promise((d) => requestAnimationFrame(d)); }
        const wide = (i) => Math.max(...list.map((l) => l[i])) - Math.min(...list.map((l) => l[i]));
        return { second: wide(0), x: wide(2), floor: wide(3), gust: Math.max(...list.map((l) => l[1])), live: !a.live.still };
      }, m);
      say('quiet', run.second === 0 && run.x === 0 && run.floor === 0 && run.gust < 0.02, `${name} ${w} ${m.key} at ${f}: the action goes on without scroll (${JSON.stringify(run)})`);
      // How far the outline of the character goes in that time, and how many points inside it change: something moves, and never far.
      const small = await page.evaluate(({ who }) => {
        const stage = window.__stage(), a = stage.actors.get(who), { renderer, layer } = stage, { width: W, height: H } = layer, k = W / innerWidth, tall = a.height * a.scale * k, others = [...stage.actors].some(([n, o]) => n !== who && o.visible);
        // With two of them on the screen each one is looked at in its own half.
        const mid = (a.spot.x + innerWidth / 2) * k, x0 = others ? Math.max(0, Math.floor(mid - tall * 0.45)) : 0, w = (others ? Math.min(W, Math.floor(mid + tall * 0.45)) : W) - x0, y0 = Math.max(0, Math.floor((a.floor + innerHeight / 2) * k - tall * 0.03)), h = Math.min(H - y0, Math.ceil(tall * 1.12)), px = new Uint16Array(w * h * 4);
        const half = (v) => { const e = (v >> 10) & 31, f = v & 1023; return e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024); };
        /** The shape of the character, pixel by pixel, and how bright it is. */
        const look = () => { renderer.readRenderTargetPixels(layer, x0, y0, w, h, px); const on = new Uint8Array(w * h); let sum = 0, n = 0; for (let i = 0; i < w * h; i++) if (half(px[i * 4 + 3]) > 0.5) { on[i] = 1; sum += half(px[i * 4]); n++; } return { on, light: sum / Math.max(1, n) }; };
        const list = [];
        return new Promise((done) => { const t = performance.now(); let next = 0; const go = () => { const now = performance.now() - t; if (now >= next) { list.push(look()); next += 170; } if (list.length < 7) return requestAnimationFrame(go);
          // The edge: the area that changes, divided by the length of the outline. The ends: the highest, lowest and outermost points. (Row by row would be wrong: where an edge lies almost level, the smallest step up looks like a long way to the side.)
          let changed = 0, long = 0; const ends = list.map(() => [h, 0, w, 0]);
          for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; let sum = 0; for (let l = 0; l < list.length; l++) if (list[l].on[i]) { sum++; const e = ends[l]; if (y < e[0]) e[0] = y; if (y > e[1]) e[1] = y; if (x < e[2]) e[2] = x; if (x > e[3]) e[3] = x; } if (sum && sum < list.length) changed++; const o = list[0].on; if (o[i] && !(o[i - 1] && o[i + 1] && o[i - w] && o[i + w])) long++; }
          const far = [0, 1, 2, 3].map((i) => Math.max(...ends.map((e) => e[i])) - Math.min(...ends.map((e) => e[i])));
          done({ edge: changed / Math.max(1, long) / tall, top: Math.max(...far) / tall, light: Math.max(...list.map((l) => l.light)) - Math.min(...list.map((l) => l.light)) }); }; requestAnimationFrame(go); });
      }, m);
      notes.push(Math.max(small.edge, small.top));
      say('quiet', run.live && small.light > 0 && small.edge < 0.035 && small.top < 0.035, `${name} ${w} ${m.key} at ${f}: the outline moves by ${(small.edge * 100).toFixed(1)} %, its ends by ${(small.top * 100).toFixed(1)} % of the height${small.light ? '' : ', and nothing lives'}`);
    }
    await close();
  },

  async eyes(name, w, h) {
    const { page, close } = await open(PAGES[name], w, h);
    for (const m of await page.evaluate(() => holds())) for (const f of [0, 0.5, 1]) {
      await page.evaluate(({ start, room, f }) => go(start + room * f), { ...m, f });
      const seen = {};
      for (const [corner, x, y] of [['tl', 3, 3], ['tr', w - 3, 3], ['br', w - 3, h - 3], ['bl', 3, h - 3]]) {
        await page.mouse.move(x, y, { steps: 3 });
        await page.waitForTimeout(480);
        seen[corner] = await page.evaluate(({ who }) => { const a = window.__stage().actors.get(who), l = a.live, d = 180 / Math.PI; return { x: l.eyeX, y: l.eyeY, head: Math.hypot(l.headX * d, l.headY * d), on: l.on, far: a.shown.far }; }, m);
      }
      const { tl, tr, br, bl } = seen, all = Object.values(seen), away = all[0].on < 0.3;
      // Who turns the back to the mouse in this pose does not look around.
      if (!away) say('eyes', tr.x > tl.x + 0.25 && br.x > bl.x + 0.25 && tl.y > bl.y + 0.6 && tr.y > br.y + 0.6, `${name} ${m.key} at ${f}: the eyes do not follow (${all.map((s) => `${s.x.toFixed(2)} ${s.y.toFixed(2)}`).join(', ')})`);
      say('eyes', all.every((s) => s.head <= 10 && Math.abs(s.x) <= 1 && Math.abs(s.y) <= 1), `${name} ${m.key} at ${f}: the head turns by ${Math.max(...all.map((s) => s.head)).toFixed(1)} degrees`);
      say('eyes', all.every((s) => Math.abs(s.far - f) < 0.01), `${name} ${m.key} at ${f}: the mouse changes the action`);
    }
    await close();
  },

  async touch(name, w, h) {
    if (w >= 600) return;
    const { page, close } = await open(PAGES[name], w, h), cdp = await page.context().newCDPSession(page), m = (await page.evaluate(() => holds()))[0];
    await page.evaluate(({ start, room }) => go(start + room * 0.5), m);
    const look = () => page.evaluate(({ who }) => { const l = window.__stage().actors.get(who).live; return { on: l.on, x: l.eyeX }; }, m), got = [];
    for (const x of [6, w - 6]) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: h * 0.4 }] });
      await page.waitForTimeout(700); got.push(await look());
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await page.waitForTimeout(3600);
    const after = await look();
    say('touch', got.every((g) => g.on > 0.8) && got[1].x > got[0].x + 0.25, `${name}: the eyes do not follow a finger (${JSON.stringify(got)})`);
    say('touch', after.on < 0.05, `${name}: the eyes do not go back to the middle (${after.on.toFixed(2)})`);
    await close();
  },

  async first(name, w, h) {
    const want = { ayam: ['ayam'], zyren: ['zyren'] }[name] ?? [], { page, close } = await open(PAGES[name], w, h);
    const look = async (how) => {
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(200);
      const all = await page.evaluate(() => here());
      say('first', all.map((a) => a.who).join() === want.join(), `${name} ${w} ${how}: ${all.map((a) => a.who).join(' and ') || 'nobody'} on the first screen`);
      for (const a of all) say('first', a.second < 0.02 && a.top > 40 && a.feet < h, `${name} ${w} ${how}: from ${Math.round(a.top)} to ${Math.round(a.feet)}, at ${a.second.toFixed(2)} s`);
    };
    await look('when it is opened');
    await page.reload(); await ready(page); await page.waitForTimeout(400);
    await page.evaluate(() => { window.here = () => [...window.__stage().actors].filter(([, a]) => a.visible && a.floor < innerHeight / 2 + 4 && a.floor + a.height * a.scale > -innerHeight / 2).map(([n, a]) => ({ who: n, second: a.shown.second, top: innerHeight / 2 - a.floor - a.height * a.scale, feet: innerHeight / 2 - a.floor })); });
    await look('after a reload');
    await close();
  },

  async alone(name, w, h) {
    if (name !== 'ayam' && name !== 'zyren') return;
    const other = name === 'ayam' ? 'zyren' : 'ayam', model = new RegExp(`/${other}\\.[^/]*\\.js`);
    /** All the way down, in small steps: who is there? */
    const walk = (page) => page.evaluate(async (other) => { const found = [], most = document.documentElement.scrollHeight - innerHeight; let me = 0; for (let y = 0; y <= most; y += innerHeight * 0.2) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((d) => requestAnimationFrame(() => requestAnimationFrame(d))); for (const [n, a] of window.__stage().actors) if (a.visible) { if (n === other) found.push(Math.round(y)); else me++; } } return { found, me, marks: document.querySelectorAll(`[data-actor="${other}"]`).length, cast: window.__stage().actors.has(other) }; }, other);
    const direct = await open(PAGES[name], w, h);
    let s = await walk(direct.page);
    say('alone', !s.found.length && !s.marks && !s.cast && s.me > 5, `${name} ${w}, opened: ${other} at ${s.found.join()} (${s.marks} marks)`);
    say('alone', !direct.loaded.some((u) => model.test(u)), `${name} ${w}, opened: the model of ${other} was loaded`);
    direct.loaded.length = 0; await direct.page.reload(); await ready(direct.page); s = await walk(direct.page);
    say('alone', !s.found.length && !s.cast && !direct.loaded.some((u) => model.test(u)), `${name} ${w}, after a reload: ${other} is there`);
    await direct.close();
    // From a page where both of them have just been, through the menu.
    const { page, close } = await open('/products', w, h);
    await page.evaluate(async () => { const m = holds().find((x) => x.key.startsWith('products/pair')); await go(m.start + m.room / 2); window.stayed = true; });
    await page.evaluate((path) => [...document.querySelectorAll('[data-header] a[href]')].find((a) => new URL(a.href).pathname.replace(/\/$/, '') === path).click(), PAGES[name]);
    // From the first frame that is drawn for the new page. The page can be changed right after a frame is drawn, when the characters have already gone dark with the old one.
    const flash = await page.evaluate(async ({ path, other, name }) => { const t = performance.now(), wire = new MessageChannel(); let bad = 0, mine = 0, drawn = 0; while (performance.now() - t < 2600) { let there = false; const is = () => location.pathname.replace(/\/$/, '') === path && !document.querySelector(`[data-actor="${other}"]`); await new Promise((d) => { wire.port1.onmessage = d; requestAnimationFrame(() => { there = is(); wire.port2.postMessage(0); }); }); if (!there) continue; if (!drawn++) continue; if (location.pathname.replace(/\/$/, '') !== path || document.querySelector(`[data-actor="${other}"]`)) continue; const a = window.__stage()?.actors; if (a?.get(other)?.visible) bad++; if (a?.get(name)?.visible) mine ||= performance.now() - t; } return { bad, mine: Math.round(mine), stayed: window.stayed, y: scrollY }; }, { path: PAGES[name], other, name });
    say('alone', flash.bad === 0, `${name} ${w}, from the menu: ${other} for ${flash.bad} frames`);
    say('first', flash.mine > 0 && flash.y === 0 && flash.stayed, `${name} ${w}, from the menu: not on the first screen (${JSON.stringify(flash)})`);
    s = await walk(page);
    say('alone', !s.found.length && !s.marks, `${name} ${w}, from the menu: ${other} at ${s.found.join()}`);
    await close();
  },

  async resize(name, w, h) {
    if (w < 600) return;
    const { page, close } = await open(PAGES[name], w, h);
    for (const [W, H] of [[1100, 820], [390, 844], [1440, 900]]) {
      await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(900);
      const now = await page.evaluate(() => holds()), other = await open(PAGES[name], W, H), then = await other.page.evaluate(() => holds());
      now.forEach((m, i) => say('resize', Math.abs(m.start - then[i].start) <= 2 && Math.abs(m.room - then[i].room) <= 1, `${name} ${m.key} at ${W} x ${H}: held from ${m.start} for ${m.room}, a fresh page from ${then[i].start} for ${then[i].room}`));
      await other.close();
    }
    await close();
  },
};

const parts = only.filter((o) => PARTS[o]).length ? only.filter((o) => PARTS[o]) : Object.keys(PARTS), names = only.filter((o) => PAGES[o]).length ? only.filter((o) => PAGES[o]) : Object.keys(PAGES);
const jobs = parts.flatMap((part) => names.flatMap((name) => [[1440, 900], [390, 844]].map(([w, h]) => ({ part, name, w, h }))));
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) { const { part, name, w, h } = jobs.shift(); await PARTS[part](name, w, h).catch((e) => failed.push(`${part} ${name} ${w}: ${e.message.slice(0, 300)}`)); } }));
await browser.close();
server.close();
total.console ??= [1, 0];
for (const [kind, [ok, bad]] of Object.entries(total)) console.log(`  ${bad ? 'FAILED' : 'passed'}  ${kind}: ${ok} of ${ok + bad}`);
if (notes.length) console.log(`  Small motion without scroll: the outline of a character moves by ${(Math.max(...notes) * 100).toFixed(1)} % of the height at most, ${((notes.reduce((a, b) => a + b, 0) / notes.length) * 100).toFixed(1)} % on average`);
if (failed.length) { console.log([...new Set(failed)].slice(0, 60).map((f) => '    ' + f).join('\n')); process.exitCode = 1; }
