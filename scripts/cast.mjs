/**
 * Checks that every heading of the built site has an expression, and writes the table to docs/expressions.md.
 *   npm run build && npm run cast
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { kinds, moodOf, sections } from '../src/data/cast.ts';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const files = readdirSync('dist', { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.html')).sort((a, b) => a.length - b.length);
const rows = [], missing = [], used = new Set();
const plain = (s) => s.replace(/<[^>]*>/g, ' ').replace(/&#39;|&rsquo;/g, '’').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

for (const file of files) {
  const html = readFileSync(`dist/${file}`, 'utf8').replace(/<(script|style|template|svg)\b[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, ''), stack = [], page = html.match(/<main[^>]*data-page="([^"]*)"/)?.[1];
  if (!page) continue; // a redirect
  const path = '/' + file.replace(/index\.html$/, '').replace(/\/$/, '');
  for (const m of html.matchAll(/<(\/?)([a-z][a-z0-9]*)\b([^>]*)>/g)) {
    const [, close, tag, attributes] = m;
    if (close) { const i = stack.findLastIndex((s) => s.tag === tag); if (i >= 0) stack.length = i; continue; }
    const key = attributes.match(/data-mood="([^"]*)"/)?.[1];
    if (/^h[123]$/.test(tag) && stack.some((s) => s.tag === 'main' || s.tag === 'footer')) {
      const text = plain(html.slice(m.index + m[0].length, html.indexOf(`</${tag}>`, m.index))), mood = key ?? stack.findLast((s) => s.key)?.key ?? (tag === 'h1' ? 'top' : null);
      if (!mood) missing.push(`${path}: ${text}`);
      else if (!rows.some((r) => r.page === page && r.text === text)) { rows.push({ path, page, tag, text, key: mood, ...moodOf(page, mood) }); used.add(`${page}/${mood}`); if (!sections[page]?.[mood] && !sections.all[mood]) missing.push(`${path}: no entry "${mood}" in src/data/cast.ts`); }
    }
    if (!VOID.has(tag) && !attributes.endsWith('/')) stack.push({ tag, key });
  }
}
const wear = { none: 'default', hat: 'Ayam hard hat', scientist: 'lab coat and glasses', sunglasses: 'sunglasses' }, main = rows.filter((r) => r.tag !== 'h3'), special = main.filter((r) => r.outfit !== 'none').length;
let text = `# Expressions and outfits\n\nWritten by \`npm run cast\` from [src/data/cast.ts](../src/data/cast.ts). Change it there, not here.\n\n## By content\n\n| Content | Ayam | Zyren | Outfit |\n|---|---|---|---|\n`;
for (const k of Object.values(kinds)) text += `| ${k.is} | ${k.first?.ayam ? `${k.first.ayam}, then ` : ''}${k.ayam} | ${k.zyren === 'smirk' ? 'calm smirk' : k.zyren} | ${wear[k.outfit]} |\n`;
text += `\nThe rows marked "added" cover headings that fit none of the groups in the brief.\n\n## By heading\n\nOn the first screen of a page neither of them is there, so its large heading only counts for the moment they come in. Smaller headings inside a section share its expression. ${special} of ${main.length} headings ask for a special outfit. Sunglasses are worn once per page at most.\n`;
for (const page of [...new Set(rows.map((r) => r.page))]) {
  text += `\n### ${rows.find((r) => r.page === page).path === '/' ? 'Home' : rows.find((r) => r.page === page).path}\n\n| Heading | Content | Ayam | Zyren | Outfit |\n|---|---|---|---|---|\n`;
  for (const r of main.filter((r) => r.page === page)) text += `| ${r.text.replaceAll('|', '/')} | ${kinds[r.kind].is.replace(' (added)', '')} | ${r.first?.ayam ? `${r.first.ayam}, then ` : ''}${r.ayam} | ${r.zyren === 'smirk' ? 'calm smirk' : r.zyren} | ${wear[r.outfit]} |\n`;
}
writeFileSync('docs/expressions.md', text);
console.log(`${main.length} headings on ${new Set(rows.map((r) => r.page)).size} kinds of page, ${special} with a special outfit.`);
if (missing.length) { console.error(`Without an expression:\n  ${missing.join('\n  ')}`); process.exitCode = 1; }
