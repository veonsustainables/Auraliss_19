/**
 * Checks src/data/moments.ts against the built pages: every moment has a place, every place has a moment, no page has more than four (five on the pages where the character is also on the first screen),
 * only Ayam is on his page and only Zyren on hers, and Ayam wears his hard hat in at least 70 % of his. Writes the table to docs/expressions.md.
 *   npm run build && npm run cast
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { moments } from '../src/data/moments.ts';

const FILES = { home: 'index.html', products: 'products/index.html', ayam: 'products/ayam/index.html', zyren: 'products/zyren/index.html', agents: 'agents/index.html' }, NAMES = { home: 'Home', products: 'Products', ayam: 'Ayam', zyren: 'Zyren', agents: 'Agents' };
const WEAR = { none: 'as he is, without the hat', hat: 'hard hat', scientist: 'lab coat and glasses', sunglasses: 'sunglasses' }, wrong = [], rows = [];
const marks = (file) => [...readFileSync(`dist/${file}`, 'utf8').matchAll(/<[^>]*data-actor="(ayam|zyren)"[^>]*>/g)].map((m) => `${m[0].match(/data-moment="([^"]*)"/)?.[1] ?? 'without a moment'} ${m[1]}`);

if (!existsSync('dist')) { console.error('Run npm run build first.'); process.exit(1); }
for (const file of readdirSync('dist', { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.html') && !Object.values(FILES).includes(f))) if (marks(file).length) wrong.push(`${file}: nobody belongs on this page`);
for (const [page, list] of Object.entries(moments)) {
  const there = marks(FILES[page]), known = Object.entries(list).flatMap(([key, pair]) => Object.keys(pair).map((who) => `${page}/${key} ${who}`));
  known.filter((k) => there.filter((t) => t === k).length !== 1).forEach((k) => wrong.push(`${k}: ${there.filter((t) => t === k).length} places on the page`));
  there.filter((t) => !known.includes(t)).forEach((t) => wrong.push(`${FILES[page]}: ${t} is not in src/data/moments.ts`));
  const most = page === 'ayam' || page === 'zyren' ? 5 : 4;
  if (Object.keys(list).length > most) wrong.push(`${page}: ${Object.keys(list).length} moments, ${most} at most`);
  if (page === 'ayam' || page === 'zyren') for (const t of there) if (!t.endsWith(` ${page}`)) wrong.push(`${FILES[page]}: ${t} does not belong on this page`);
  for (const [key, pair] of Object.entries(list)) for (const [who, m] of Object.entries(pair)) {
    const faces = [m.face, ...(m.beats ?? []).map((b) => b.face)].filter(Boolean), outfits = [m.outfit ?? 'none', ...(m.beats ?? []).map((b) => b.outfit)].filter(Boolean);
    rows.push({ page, key, who, does: m.does, faces: faces.filter((f, i) => f !== faces[i - 1]), outfits });
  }
}
const his = rows.filter((r) => r.who === 'ayam'), hats = his.filter((r) => r.outfits[0] === 'hat'), share = Math.round((hats.length / his.length) * 100);
if (share < 70) wrong.push(`the hard hat is on in only ${share} % of Ayam's moments`);
const wears = (r) => (r.who === 'zyren' ? r.outfits.map((o) => (o === 'none' ? 'overcoat' : o === 'scientist' ? 'overcoat turned white, glasses' : WEAR[o])) : r.outfits.map((o) => WEAR[o])).join(', then ');
let text = `# Moments, expressions and outfits\n\nWritten by \`npm run cast\` from [src/data/moments.ts](../src/data/moments.ts). Change it there, not here.\n\nAyam wears his hard hat in **${hats.length} of his ${his.length} moments (${share} %)**. Without it: ${his.filter((r) => !hats.includes(r)).map((r) => `${NAMES[r.page]}, "${r.key}" (${wears(r)})`).join('; ')}.\n`;
for (const page of Object.keys(moments)) text += `\n## ${NAMES[page]}: ${Object.keys(moments[page]).length} moments\n\n| Moment | Who | What happens | Face | Wears |\n|---|---|---|---|---|\n${rows.filter((r) => r.page === page).map((r) => `| ${r.key} | ${NAMES[r.who]} | ${r.does} | ${r.faces.join(', then ')} | ${wears(r)} |`).join('\n')}\n`;
writeFileSync('docs/expressions.md', text);
console.log(`${rows.length} parts in ${Object.values(moments).reduce((n, l) => n + Object.keys(l).length, 0)} moments on ${Object.keys(moments).length} pages. Hard hat: ${hats.length} of ${his.length} (${share} %).`);
if (wrong.length) { console.error('  ' + wrong.join('\n  ')); process.exitCode = 1; }
