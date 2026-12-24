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
import { CLASS_FORMAT_SIZES } from '../../src/lib/classes';

interface Result {
  exam: string;
  label: { vi: string };
  prize?: string;
  overall?: string;
  scores?: { R: number };
  date: string;
  consent: boolean;
}
const results: Result[] = readdirSync('src/content/results')
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => parse(readFileSync(join('src/content/results', f), 'utf8')))
  .filter((r: Result) => r.consent);
type Stat = { value: string; label: { vi: string; en?: string }; detail?: { vi: string; en?: string }; period: string; subject: string; key?: string };
const stats: Stat[] = parse(readFileSync('src/content/stats/stats.yaml', 'utf8')).items;
const statFor = (key: string) => stats.find((s) => s.key === key);

const provincial = (exam: string, year: string, prize?: string) =>
  results.filter((r) => r.exam === exam && r.date.startsWith(year) && r.label.vi.includes('cấp tỉnh') && (!prize || r.prize === prize)).length;
const ieltsAt = (band: string, year: string) => results.filter((r) => r.exam === 'ielts' && r.overall === band && r.date.startsWith(year)).length;
const readingAt = (band: string, year: string, reading: string) =>
  results.filter((r) => r.exam === 'ielts' && r.overall === band && r.date.startsWith(year) && r.scores?.R === Number(reading)).length;

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'admin' ? [] : htmlFiles(join(dir, e.name))) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
  );
}
/** Visible text and attribute values (descriptions, alt texts) of each page, as one string. */
const pages = htmlFiles('dist').map((f) => {
  const html = readFileSync(f, 'utf8');
  const attrs = [...html.matchAll(/\s(?:content|alt|aria-label|title)="([^"]*)"/g)].map((m) => m[1]).join(' . ');
  // A block that states its year in markup (data-year="2026" on a stats-strip fact or a results
  // group) gets an invisible year marker, so the count inside it is checked against that year.
  const text = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]*\sdata-year="(\d{4})"[^>]*>/g, ' ⟦year $1⟧ ')
    .replace(/<[^>]+>/g, ' ');
  return { page: relative('dist', f).replace(/\\/g, '/'), html, text: `${text} . ${attrs}`.replace(/\u2060/g, '').replace(/&nbsp;|\s+/g, ' ') };
});

/** The year written just before a match, if any. */
function nearbyYear(text: string, at: number): string | null {
  const before = text.slice(Math.max(0, at - 90), at);
  const m = [...before.matchAll(/(?:Năm|năm|In|in|Linglot|results|⟦year)\s+(\d{4})\b/g)].at(-1);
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

const band = statFor('ielts')?.value ?? '8.0';
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('totals agree with the published results', () => {
  const cases = [
    {
      name: 'HSG Toán',
      key: 'hsg-toan',
      count: (y: string) => provincial('hsg-toan', y),
      patterns: [/(\d+) giải HSG Toán (?:cấp tỉnh|tỉnh Nghệ An)/, /(\d+) (?:Nghệ An )?provincial Maths prizes?/],
    },
    {
      name: 'HSG Tiếng Anh',
      key: 'hsg-anh',
      count: (y: string) => provincial('hsg-anh', y),
      patterns: [
        /(\d+) giải HSG Tiếng Anh (?:cấp tỉnh|tỉnh Nghệ An)/,
        /(\d+) (?:Nghệ An )?provincial English prizes?/,
        /(\d+) học (?:viên|sinh) Linglot đạt giải HSG Tiếng Anh/,
        /(\d+) Linglot students won (?:Nghệ An )?provincial English/,
      ],
    },
    {
      // The band is the stats item's figure (src/content/totals.ts), not a fixed 8.0 (CONTENT-2-2).
      name: `IELTS ${band}`,
      key: 'ielts',
      count: (y: string) => ieltsAt(band, y),
      patterns: [
        new RegExp(`(\\d+) học (?:viên|sinh)(?: Linglot)? đạt IELTS ${esc(band)}`),
        new RegExp(`(\\d+) Linglot students scored IELTS ${esc(band)}`),
        new RegExp(`(\\d+) students with IELTS ${esc(band)}`),
      ],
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
      for (const m of text.matchAll(/HSG (Toán|Tiếng Anh) (?:cấp tỉnh|tỉnh Nghệ An)[^.:]{0,12}:\s*([^.]*)|provincial (Maths|English) prizes?:\s*([^.]*)/g)) {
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

  it('breakdowns in the stats strip and the results groups (data-breakdown) match the result files', () => {
    const PRIZES: Record<string, string> = { Nhất: 'Giải Nhất', Nhì: 'Giải Nhì', Ba: 'Giải Ba', 'Khuyến khích': 'Giải Khuyến khích', first: 'Giải Nhất', second: 'Giải Nhì', third: 'Giải Ba', 'honourable mention': 'Giải Khuyến khích' };
    const wrong: string[] = [];
    const seen = new Set<string>();
    for (const { page, html } of pages) {
      for (const m of html.matchAll(/<(\w+)[^>]*\sdata-breakdown="([\w-]+)"[^>]*\sdata-year="(\d{4})"[^>]*>([\s\S]*?)<\/\1>/g)) {
        const [, , exam, year, inner] = m;
        const t = inner.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\s+/g, ' ');
        seen.add(`${page} ${exam}`);
        if (exam === 'ielts') {
          for (const r of t.matchAll(/(\d+|one) (?:bạn đạt|with) (\d\.\d) (?:kỹ năng Đọc|in Reading)/g)) {
            const band = statFor('ielts')?.value ?? '8.0';
            if ((r[1] === 'one' ? 1 : Number(r[1])) !== readingAt(band, year, r[2])) wrong.push(`${page}: "${r[0]}"`);
          }
          continue;
        }
        const found = [...t.matchAll(/(\d+) (?:giải )?(Nhất|Nhì|Ba|Khuyến khích|first|second|third|honourable mention)/g)];
        if (!found.length) wrong.push(`${page}: empty ${exam} breakdown "${t.trim()}"`);
        for (const b of found) {
          const n = provincial(exam, year, PRIZES[b[2]]);
          if (Number(b[1]) !== n) wrong.push(`${page}: ${exam} "${b[0]}" (${year}: ${n})`);
        }
      }
    }
    expect(wrong).toEqual([]);
    // The strip on both home pages and the Maths group on both results pages carry a checked breakdown.
    for (const p of ['index.html', 'en.html', 'thanh-tich.html', 'en/results.html']) expect(seen, p).toContain(`${p} hsg-toan`);
  });

  it('every Reading score a page states ("9.0 kỹ năng Đọc", "with 9.0 in Reading") belongs to a published IELTS result of that year (CONTENT-3-1)', () => {
    const fallback = statFor('ielts')?.period.slice(0, 4) ?? '';
    const wrong: string[] = [];
    for (const { page, text } of pages) {
      for (const m of text.matchAll(/(\d\.\d) kỹ năng Đọc|with (\d\.\d) in Reading/g)) {
        const score = Number(m[1] ?? m[2]);
        const year = nearbyYear(text, m.index!) ?? fallback;
        if (!results.some((r) => r.exam === 'ielts' && r.date.startsWith(year) && r.scores?.R === score)) wrong.push(`${page}: "${m[0]}" (${year})`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('the Maths class size written on the Maths pages and in answers equals the programme\'s "Số học sinh mỗi lớp", or is one of the class formats while it is empty (CONTENT-3-4, D-053)', () => {
    const maths = readdirSync('src/content/programmes')
      .map((f) => parse(/^---\n([\s\S]*?)\n---/.exec(readFileSync(join('src/content/programmes', f), 'utf8'))?.[1] ?? '{}'))
      .find((d) => d?.subject === 'maths');
    const size = String(maths?.groupSize ?? '').trim();
    const wrong: string[] = [];
    for (const { page, text } of pages) {
      const onMaths = page === 'toan.html' || page === 'en/maths.html';
      const re = onMaths
        ? /(\d+–\d+) (?:học sinh|bạn|students)|classes of (\d+–\d+)/g
        : /Lớp Toán(?::| có) (\d+–\d+)|Maths(?::| classes have| classes of) (\d+–\d+)/g;
      for (const m of text.matchAll(re)) {
        const n = m[1] ?? m[2];
        if (size ? n !== size : !(CLASS_FORMAT_SIZES as readonly string[]).includes(n)) wrong.push(`${page}: "${m[0]}" (Số học sinh mỗi lớp: "${size}")`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('every class size a page states ("3–5 học sinh", "3–5 students") is a programme\'s "Số học sinh mỗi lớp" or one of the class formats (D-043, D-053)', () => {
    const sizes = new Set<string>([
      ...CLASS_FORMAT_SIZES,
      ...readdirSync('src/content/programmes')
        .map((f) => parse(/^---\n([\s\S]*?)\n---/.exec(readFileSync(join('src/content/programmes', f), 'utf8').replace(/\r\n/g, '\n'))?.[1] ?? '{}'))
        .filter((d) => d && d.draft !== true && d.groupSize)
        .map((d) => String(d.groupSize).trim()),
    ]);
    const wrong: string[] = [];
    for (const { page, text } of pages) {
      for (const m of text.matchAll(/(\d+–\d+) (?:học sinh|bạn|students)\b|(?:classes|groups) of (\d+–\d+)/g)) {
        if (!sizes.has(m[1] ?? m[2])) wrong.push(`${page}: "${m[0]}" (Số học sinh mỗi lớp: ${[...sizes].join(', ') || 'none'})`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('no page says every class has the same size: Linglot runs one-to-one, small groups and larger classes (D-053)', () => {
    const wrong: string[] = [];
    for (const { page, text } of pages) {
      for (const m of text.matchAll(/(?:Mỗi lớp(?: Toán và Tiếng Anh)? có|mỗi lớp|Lớp chỉ|Every class has|in classes of|classes have) \d+–\d+/g)) wrong.push(`${page}: "${m[0]}"`);
    }
    expect(wrong).toEqual([]);
  });

  it('the stats strip matches the result files', () => {
    for (const s of stats) {
      if (!s.key) continue;
      const y = s.period.slice(0, 4);
      if (s.key === 'ielts') {
        const m = s.label.vi.match(/(\d+) học (?:viên|sinh)/);
        expect(m, `the IELTS stat label should say how many students: "${s.label.vi}"`).not.toBeNull();
        expect(Number(m![1]), s.label.vi).toBe(ieltsAt(s.value, y));
        for (const t of [s.label.vi, s.label.en ?? '', s.detail?.vi ?? '', s.detail?.en ?? '']) {
          for (const r of t.matchAll(/(\d+|one) (?:bạn đạt|with) (\d\.\d) (?:kỹ năng Đọc|in Reading)/g)) {
            expect(r[1] === 'one' ? 1 : Number(r[1]), t).toBe(readingAt(s.value, y, r[2]));
          }
        }
      } else {
        expect(Number(s.value), s.label.vi).toBe(provincial(s.key, y));
        for (const t of [s.label.vi, s.detail?.vi ?? '']) {
          for (const m of t.matchAll(/(\d+) (Nhất|Nhì|Ba|Khuyến khích)/g)) {
            expect(Number(m[1]), `${t}: ${m[2]}`).toBe(provincial(s.key, y, `Giải ${m[2]}`));
          }
        }
        const EN: Record<string, string> = { first: 'Nhất', second: 'Nhì', third: 'Ba', 'honourable mention': 'Khuyến khích' };
        for (const t of [s.label.en ?? '', s.detail?.en ?? '']) {
          for (const m of t.matchAll(/(\d+) (first|second|third|honourable mention)/g)) {
            expect(Number(m[1]), `${t}: ${m[2]}`).toBe(provincial(s.key, y, `Giải ${EN[m[2]]}`));
          }
        }
      }
    }
  });
});
