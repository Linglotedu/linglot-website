/**
 * "The same number appears everywhere" (spec §8.4, §10 review gate). Every total written on a built
 * page (stats strip, programme text, page descriptions, share-card alt texts) is checked against a
 * count of the published result files for the year written next to it ("Năm 2026", "In 2026",
 * "Linglot 2026:"), or, with no year nearby, the period of the matching stats item. Adding or
 * removing a result without updating a hand-written total fails the build and names the page.
 * Sentences in page templates are counted at build time (src/content/totals.ts), so only content
 * files ever need editing. AGENTS.md, section 5, lists where totals are written.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';

interface Result {
  exam: string;
  label: { vi: string };
  prize?: string;
  overall?: string;
  date: string;
  consent: boolean;
}
const results: Result[] = readdirSync('src/content/results')
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => parse(readFileSync(join('src/content/results', f), 'utf8')))
  .filter((r: Result) => r.consent);
type Stat = { value: string; label: { vi: string; en?: string }; period: string; subject: string; key?: string };
const stats: Stat[] = parse(readFileSync('src/content/stats/stats.yaml', 'utf8')).items;
const statFor = (key: string) => stats.find((s) => s.key === key);

const provincial = (exam: string, year: string, prize?: string) =>
  results.filter((r) => r.exam === exam && r.date.startsWith(year) && r.label.vi.includes('cấp tỉnh') && (!prize || r.prize === prize)).length;
const ieltsAt = (band: string, year: string) => results.filter((r) => r.exam === 'ielts' && r.overall === band && r.date.startsWith(year)).length;

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'admin' ? [] : htmlFiles(join(dir, e.name))) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
  );
}
/** Visible text and attribute values (descriptions, alt texts) of each page, as one string. */
const pages = htmlFiles('dist').map((f) => {
  const html = readFileSync(f, 'utf8');
  const attrs = [...html.matchAll(/\s(?:content|alt|aria-label|title)="([^"]*)"/g)].map((m) => m[1]).join(' . ');
  const text = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
  return { page: relative('dist', f), text: `${text} . ${attrs}`.replace(/&nbsp;|\s+/g, ' ') };
});

/** The year written just before a match, if any. */
function nearbyYear(text: string, at: number): string | null {
  const before = text.slice(Math.max(0, at - 90), at);
  const m = [...before.matchAll(/(?:Năm|năm|In|in|Linglot|results)\s+(\d{4})\b/g)].at(-1);
  return m ? m[1] : null;
}

interface Claim {
  page: string;
  n: number;
  year: string;
  snippet: string;
}
function claims(pattern: RegExp, key: string): Claim[] {
  const fallback = statFor(key)?.period.slice(0, 4) ?? '';
  return pages.flatMap(({ page, text }) =>
    [...text.matchAll(new RegExp(pattern.source, 'g'))].map((m) => ({
      page,
      n: Number(m[1]),
      year: nearbyYear(text, m.index!) ?? fallback,
      snippet: m[0],
    })),
  );
}

describe('totals agree with the published results', () => {
  const cases = [
    {
      name: 'HSG Toán',
      key: 'hsg-toan',
      count: (y: string) => provincial('hsg-toan', y),
      patterns: [/(\d+) giải HSG Toán cấp tỉnh/, /(\d+) provincial Maths HSG prizes/],
    },
    {
      name: 'HSG Tiếng Anh',
      key: 'hsg-anh',
      count: (y: string) => provincial('hsg-anh', y),
      patterns: [/(\d+) giải HSG Tiếng Anh cấp tỉnh/, /(\d+) provincial English HSG prizes/, /(\d+) học viên Linglot đạt giải HSG Tiếng Anh/, /(\d+) Linglot students won provincial English/],
    },
    {
      name: 'IELTS 8.0',
      key: 'ielts',
      count: (y: string) => ieltsAt('8.0', y),
      patterns: [/(\d+) học viên(?: Linglot)? đạt IELTS 8\.0/, /(\d+) Linglot students scored IELTS 8\.0/],
    },
  ];

  for (const c of cases) {
    it(`every page states the ${c.name} total for the year it names`, () => {
      const found = c.patterns.flatMap((p) => claims(p, c.key));
      expect(found.length, `no page states the ${c.name} total`).toBeGreaterThan(0);
      const wrong = found.filter((f) => f.n !== c.count(f.year)).map((f) => `${f.page}: "${f.snippet}" (${f.year}: ${c.count(f.year)})`);
      expect(wrong).toEqual([]);
    });
  }

  it('prize breakdowns ("2 giải Nhì, 2 giải Ba", "6 second prizes") match the result files', () => {
    const PRIZES: Record<string, string> = { Nhất: 'Giải Nhất', Nhì: 'Giải Nhì', Ba: 'Giải Ba', 'Khuyến khích': 'Giải Khuyến khích', first: 'Giải Nhất', second: 'Giải Nhì', third: 'Giải Ba', 'honourable mention': 'Giải Khuyến khích' };
    const wrong: string[] = [];
    for (const { page, text } of pages) {
      for (const m of text.matchAll(/HSG (Toán|Tiếng Anh) cấp tỉnh[^.:]{0,12}:\s*([^.]*)|provincial (Maths|English) HSG prizes:\s*([^.]*)/g)) {
        const exam = (m[1] ?? m[3]) === 'Toán' || m[3] === 'Maths' ? 'hsg-toan' : 'hsg-anh';
        const year = nearbyYear(text, m.index!) ?? statFor(exam)?.period.slice(0, 4) ?? '';
        for (const b of (m[2] ?? m[4]).matchAll(/(\d+) (?:giải )?(Nhất|Nhì|Ba|Khuyến khích|first|second|third|honourable mention)/g)) {
          const n = provincial(exam, year, PRIZES[b[2]]);
          if (Number(b[1]) !== n) wrong.push(`${page}: "${b[0]}" (${year}: ${n})`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it('the stats strip matches the result files', () => {
    for (const s of stats) {
      if (!s.key) continue;
      const y = s.period.slice(0, 4);
      if (s.key === 'ielts') {
        const m = s.label.vi.match(/(\d+) học viên/);
        expect(m, `the IELTS stat label should say how many students: "${s.label.vi}"`).not.toBeNull();
        expect(Number(m![1]), s.label.vi).toBe(ieltsAt(s.value, y));
      } else {
        expect(Number(s.value), s.label.vi).toBe(provincial(s.key, y));
        for (const m of s.label.vi.matchAll(/(\d+) (Nhất|Nhì|Ba|Khuyến khích)/g)) {
          expect(Number(m[1]), `${s.label.vi}: ${m[2]}`).toBe(provincial(s.key, y, `Giải ${m[2]}`));
        }
        const EN: Record<string, string> = { first: 'Nhất', second: 'Nhì', third: 'Ba', 'honourable mention': 'Khuyến khích' };
        for (const m of (s.label.en ?? '').matchAll(/(\d+) (first|second|third|honourable mention)/g)) {
          expect(Number(m[1]), `${s.label.en}: ${m[2]}`).toBe(provincial(s.key, y, `Giải ${EN[m[2]]}`));
        }
      }
    }
  });
});
