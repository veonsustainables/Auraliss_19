/**
 * What Ayam and Zyren feel and wear at every heading of the site. This is the only place to change it.
 * `kinds` is the table from the brief. `sections` says which kind each heading is, page by page. The key is the data-mood of the section.
 * `npm run cast` checks that every heading has an entry and writes the table to docs/expressions.md.
 */
import type { AyamFace, Outfit, ZyrenFace } from './expressions';

export interface Mood { ayam: AyamFace; zyren: ZyrenFace; outfit: Outfit; /** A short feeling first, before the lasting one. */ first?: { ayam?: AyamFace; zyren?: ZyrenFace } }

export const kinds = {
  welcome: { is: 'Welcome', ayam: 'happy', zyren: 'smirk', outfit: 'none' },
  problem: { is: 'A problem being described', ayam: 'puzzled', zyren: 'thinking', outfit: 'none' },
  engineering: { is: 'Engineering, motors, electrical', ayam: 'focused', zyren: 'focused', outfit: 'hat' },
  research: { is: 'Research, computer vision, digital twin', ayam: 'focused', zyren: 'thinking', outfit: 'scientist' },
  reveal: { is: 'Product reveal', ayam: 'excited', zyren: 'proud', outfit: 'none' },
  wow: { is: 'A real "wow" moment', ayam: 'proud', zyren: 'smirk', outfit: 'sunglasses' },
  alert: { is: 'Alert or protection', ayam: 'serious', zyren: 'serious', outfit: 'none', first: { ayam: 'surprised' } },
  compare: { is: 'Old way compared with ours', ayam: 'skeptical', zyren: 'focused', outfit: 'none' },
  farewell: { is: 'Contact and footer', ayam: 'winking', zyren: 'wink', outfit: 'none' },
  idle: { is: 'Visitor idle for 30 seconds', ayam: 'sleepy', zyren: 'smirk', outfit: 'none' },
  rush: { is: 'Very fast scrolling (1 second)', ayam: 'dizzy', zyren: 'surprised', outfit: 'none' },
  // Added, because these headings are in none of the groups above.
  people: { is: 'People, clients and stories (added)', ayam: 'happy', zyren: 'pleased', outfit: 'none' },
  explain: { is: 'How something works (added)', ayam: 'focused', zyren: 'focused', outfit: 'none' },
  decide: { is: 'A decision or a result (added)', ayam: 'proud', zyren: 'proud', outfit: 'none' },
} as const satisfies Record<string, Mood & { is: string }>;
export type Kind = keyof typeof kinds;

/** A heading: its kind, and what differs from it. */
type Entry = Kind | ({ kind: Kind } & Partial<Mood>);

export const sections: Record<string, Record<string, Entry>> = {
  /** On every page. */
  all: { closing: 'farewell', footer: 'farewell', top: 'welcome' },
  home: {
    about: 'welcome',
    automation: 'engineering',
    twin: 'research',
    needs: { kind: 'problem', ayam: 'sad' },
    showcase: 'wow',
    quotes: 'people',
    research: { kind: 'research', outfit: 'none' },
    net: { kind: 'problem', zyren: 'thinking' },
    blog: 'people',
    team: 'people',
    name: 'decide',
  },
  research: { question1: 'problem', question2: { kind: 'research', ayam: 'puzzled', outfit: 'none' }, question3: { kind: 'problem', ayam: 'skeptical' }, papers: 'research', helix: 'explain', years: { kind: 'research', outfit: 'none' } },
  blog: { latest: 'people', list: { kind: 'problem', zyren: 'smirk' }, deck: { kind: 'people', ayam: 'excited' }, topics: 'explain' },
  post: { text: 'explain', next: 'people' },
  contact: { form: 'farewell' },
  missing: {},
};

/** The mood of a heading. Everything unknown is a friendly welcome. */
export function moodOf(page: string, key: string): Mood & { kind: Kind } {
  const entry = sections[page]?.[key] ?? sections.all![key] ?? 'welcome', kind = typeof entry === 'string' ? entry : entry.kind;
  const { is: _is, ...base } = kinds[kind] as Mood & { is: string };
  return { ...base, ...(typeof entry === 'string' ? {} : entry), kind };
}
