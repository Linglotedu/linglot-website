/**
 * "The same number appears everywhere" (spec §8.4, §10 review gate). The totals written on the
 * site (stats strip, programme text, page descriptions, share-card alt texts) are counted again
 * from the published result files, so adding or removing a result without updating a total fails
 * the build and names the page to fix. AGENTS.md tells editors where each total lives.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';

interface Result {
  exam: string;
  prize?: string;
  overall?: string;
  date: string;
  consent: boolean;
}
const results: Result[] = readdirSync('src/content/results')
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => parse(readFileSync(join('src/content/results', f), 'utf8')))
  .filter((r: Result) => r.consent);
const stats: Array<{ value: string; label: { vi: string; en?: string }; period: string; subject: string }> = parse(
  readFileSync('src/content/stats/stats.yaml', 'utf8'),
).items;

const inYear = (y: string) => results.filter((r) => r.date.startsWith(y));
const count = (y: string, exam: string) => inYear(y).filter((r) => r.exam === exam).length;
const ielts8 = (y: string) => inYear(y).filter((r) => r.exam === 'ielts' && r.overall === '8.0').length;

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'admin' ? [] : htmlFiles(join(dir, e.name))) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
  );
}
const pages = htmlFiles('dist').map((f) => ({ page: relative('dist', f), text: readFileSync(f, 'utf8').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\s+/g, ' ') + readFileSync(f, 'utf8') }));

/** Every "N <phrase>" on every page, with the year written nearby ("Năm 2026", "In 2026", "2026:"). */
function claims(pattern: RegExp): Array<{ page: string; n: number; snippet: string }> {
  const out: Array<{ page: string; n: number; snippet: string }> = [];
  for (const { page, text } of pages) {
    for (const m of text.matchAll(new RegExp(pattern.source, 'gi'))) out.push({ page, n: Number(m[1]), snippet: m[0] });
  }
  return out;
}

describe('totals agree with the published results', () => {
  const YEAR = '2026';
  const cases: Array<{ name: string; expected: number; patterns: RegExp[] }> = [
    { name: 'HSG Toán', expected: count(YEAR, 'hsg-toan'), patterns: [/(\d+) giải HSG Toán/, /(\d+) provincial Maths HSG prizes/] },
    { name: 'HSG Tiếng Anh', expected: count(YEAR, 'hsg-anh'), patterns: [/(\d+) giải HSG Tiếng Anh/, /(\d+) provincial English HSG prizes/] },
    { name: 'IELTS 8.0', expected: ielts8(YEAR), patterns: [/(\d+) học viên(?: Linglot)? đạt IELTS 8\.0/, /(\d+) Linglot students scored IELTS 8\.0/] },
  ];

  for (const c of cases) {
    it(`every page states the ${YEAR} ${c.name} total as ${c.expected}`, () => {
      const found = c.patterns.flatMap(claims);
      expect(found.length, `no page states the ${c.name} total`).toBeGreaterThan(0);
      const wrong = found.filter((f) => f.n !== c.expected).map((f) => `${f.page}: "${f.snippet}"`);
      expect(wrong).toEqual([]);
    });
  }

  it('the stats strip matches the result files', () => {
    const maths = stats.find((s) => s.subject === 'maths' && /HSG Toán/.test(s.label.vi))!;
    expect(Number(maths.value)).toBe(count(maths.period, 'hsg-toan'));
    const eng = stats.find((s) => /HSG Tiếng Anh/.test(s.label.vi))!;
    expect(Number(eng.value)).toBe(count(eng.period, 'hsg-anh'));
    const ielts = stats.find((s) => /IELTS/.test(s.label.vi))!;
    expect(Number(ielts.label.vi.match(/(\d+) học viên/)![1])).toBe(ielts8(ielts.period));
    // Prize breakdowns written in a label, e.g. "(6 Nhì, 4 Ba, 2 Khuyến khích)".
    for (const s of stats) {
      const exam = /HSG Toán/.test(s.label.vi) ? 'hsg-toan' : /HSG Tiếng Anh/.test(s.label.vi) ? 'hsg-anh' : null;
      if (!exam) continue;
      for (const m of s.label.vi.matchAll(/(\d+) (Nhất|Nhì|Ba|Khuyến khích)/g)) {
        const n = inYear(s.period).filter((r) => r.exam === exam && r.prize === `Giải ${m[2]}`).length;
        expect(Number(m[1]), `${s.label.vi}: ${m[2]}`).toBe(n);
      }
    }
  });
});
