/**
 * "The same number appears everywhere" (spec §8.4, §10 review gate), and it is the number the centre
 * announced (D-058). src/content/stats/stats.yaml holds each total with its period and its prizes, and
 * every total written on a built page (stats strip, headings, page descriptions, share-card alt texts)
 * is checked against it, naming the page that is wrong.
 * The results on the site are a selection, so their number is not a statistic: adding or removing one
 * changes no total and fails no test, unless the site then lists more prizes than the centre announced.
 * AGENTS.md, section 5, says the same to whoever edits the content.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { inPeriod, totalFor } from '../../src/content/totals';
import { CLASS_FORMAT_SIZES } from '../../src/lib/classes';
import { isProvincial } from '../../src/lib/results';
import { loadResults, loadStats } from '../content';

const results = loadResults().map((r) => r.data);
const stats = loadStats();
/** The published results of the year or school year a total covers. */
const listedFor = (s: { key?: string; period: string }) => results.filter((r) => r.exam === s.key && inPeriod(r.date, s.period));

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
  return { page: relative('dist', f).replace(/\\/g, '/'), text: `${text} . ${attrs}`.replace(/\u2060/g, '').replace(/&nbsp;|\s+/g, ' ') };
});

const PRIZES: Record<string, string> = {
  Nhất: 'Giải Nhất', Nhì: 'Giải Nhì', Ba: 'Giải Ba', 'Khuyến khích': 'Giải Khuyến khích',
  first: 'Giải Nhất', second: 'Giải Nhì', third: 'Giải Ba', 'honourable mention': 'Giải Khuyến khích',
};
/** The prizes a text counts: "6 giải Nhì · 4 giải Ba" or "6 second prizes · 4 third prizes" → { "Giải Nhì": 6, "Giải Ba": 4 }. */
const prizesIn = (text: string): Record<string, number> =>
  Object.fromEntries([...text.matchAll(/(\d+) (?:giải )?(Nhất|Nhì|Ba|Khuyến khích|first|second|third|honourable mention)/g)].map((m) => [PRIZES[m[2]], Number(m[1])]));

const TOTALS = [
  {
    name: 'HSG Toán',
    key: 'hsg-toan',
    patterns: [/(\d+) giải HSG Toán (?:cấp tỉnh|tỉnh Nghệ An)/g, /(\d+) (?:Nghệ An )?provincial Maths prizes?/g],
  },
  {
    name: 'HSG Tiếng Anh',
    key: 'hsg-anh',
    patterns: [
      /(\d+) giải HSG Tiếng Anh (?:cấp tỉnh|tỉnh Nghệ An)/g,
      /(\d+) (?:Nghệ An )?provincial English prizes?/g,
      /(\d+) học (?:viên|sinh) Linglot đạt giải HSG Tiếng Anh/g,
      /(\d+) Linglot students won (?:Nghệ An )?provincial English/g,
    ],
  },
];

describe('totals are the ones the centre announced (D-058)', () => {
  for (const c of TOTALS) {
    it(`every page states the announced ${c.name} total, with its period beside it`, () => {
      const total = totalFor(stats, c.key);
      const found = pages.flatMap(({ page, text }) =>
        c.patterns.flatMap((p) =>
          [...text.matchAll(p)].map((m) => ({ page, n: m[1], snippet: m[0], around: text.slice(Math.max(0, m.index! - 90), m.index! + m[0].length + 15) })),
        ),
      );
      if (total) expect(found.length, `no page states the ${c.name} total`).toBeGreaterThan(0);
      const wrong = found
        .filter((x) => !total || x.n !== total.value || !x.around.includes(total.period))
        .map((x) => `${x.page}: "${x.snippet}" (${total ? `${total.value}, ${total.period}` : 'no total in stats.yaml'})`);
      expect(wrong).toEqual([]);
    });

    it(`the ${c.name} prizes add up to the total, the same in both languages`, () => {
      const total = totalFor(stats, c.key);
      const [vi, en] = [prizesIn(total?.detail?.vi ?? ''), prizesIn(total?.detail?.en ?? '')];
      for (const p of [vi, en]) {
        if (Object.keys(p).length) expect(Object.values(p).reduce((a, b) => a + b, 0), `stats.yaml: ${JSON.stringify(p)}`).toBe(Number(total!.value));
      }
      if (Object.keys(vi).length && Object.keys(en).length) expect(en).toEqual(vi);
    });

    it(`the site does not list more ${c.name} prizes than the centre announced`, () => {
      const total = totalFor(stats, c.key);
      if (!total) return;
      const listed = listedFor(total).filter(isProvincial);
      expect(listed.length, `${c.name}: results listed for ${total.period}, total in stats.yaml: ${total.value}`).toBeLessThanOrEqual(Number(total.value));
      const announced = prizesIn(total.detail?.vi ?? '');
      if (!Object.keys(announced).length) return;
      for (const prize of new Set(listed.map((r) => r.prize).filter((p): p is string => !!p))) {
        expect(listed.filter((r) => r.prize === prize).length, `${c.name}, ${prize}: listed, and stats.yaml says`).toBeLessThanOrEqual(announced[prize] ?? 0);
      }
    });
  }

  it('a breakdown written in a sentence ("HSG Toán cấp tỉnh: 6 giải Nhì, 4 giải Ba") is the announced one', () => {
    const wrong: string[] = [];
    for (const { page, text } of pages) {
      for (const m of text.matchAll(/HSG (Toán|Tiếng Anh) (?:cấp tỉnh|tỉnh Nghệ An)[^.:]{0,12}:\s*([^.]*)|provincial (Maths|English) prizes?:\s*([^.]*)/g)) {
        const key = [m[1], m[3]].some((x) => x === 'Toán' || x === 'Maths') ? 'hsg-toan' : 'hsg-anh';
        const announced = prizesIn(totalFor(stats, key)?.detail?.vi ?? '');
        for (const [prize, n] of Object.entries(prizesIn(m[2] ?? m[4]))) if (announced[prize] !== n) wrong.push(`${page}: ${n} ${prize} (${key}: ${announced[prize] ?? 0})`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('no page counts the results it lists, or calls the list complete', () => {
    const SELECTION = [
      // "8 kết quả IELTS", "9 chứng chỉ Cambridge", "3 học sinh đạt IELTS 8.0"; not "C1 Cambridge …" or "8.0 IELTS".
      /(?<![\w.–])\d{1,3} (?:kết quả|chứng chỉ|quán quân|(?:học sinh|bạn)(?: Linglot)? đạt (?:IELTS|\d))/g,
      /(?<![\w.–])\d{1,3} (?:(?:IELTS|Cambridge|English Challenge) (?:results?|scores?|certificates?|champions?)|(?:Linglot )?students? (?:with|scor\w+|reach\w+) (?:IELTS|\d))/g,
      // A group chip with its number: "IELTS (8)", "Toán (12)".
      /(?:IELTS|Cambridge|English Challenge|Toán|Tiếng Anh|prizes) \(\d+\)/g,
      /(?:tất cả|toàn bộ) (?:các )?(?:thành tích|kết quả|giải)|\((?:cả|all) \d+/gi,
      /\ball (?:\d+ )?(?:(?:IELTS|student) )?(?:results|prizes)\b/gi,
    ];
    const wrong = pages.flatMap(({ page, text }) => SELECTION.flatMap((re) => [...text.matchAll(re)].map((m) => `${page}: "${m[0]}"`)));
    expect(wrong).toEqual([]);
  });

  it('the IELTS score in the stats strip is one a published result of that year has, and none is higher', () => {
    const s = totalFor(stats, 'ielts');
    if (!s) return;
    const scores = listedFor(s).map((r) => r.overall).filter((x): x is string => !!x);
    expect(scores, `a published result with IELTS ${s.value} in ${s.period}`).toContain(s.value);
    expect(scores.filter((x) => Number(x) > Number(s.value)), 'higher than the score in stats.yaml').toEqual([]);
  });

  it('every Reading score a page states ("9.0 kỹ năng Đọc", "with 9.0 in Reading") belongs to a published IELTS result of that year (CONTENT-3-1)', () => {
    const s = totalFor(stats, 'ielts');
    const reading = (s ? listedFor(s) : results.filter((r) => r.exam === 'ielts')).map((r) => r.scores?.R);
    const wrong = pages.flatMap(({ page, text }) =>
      [...text.matchAll(/(\d\.\d) kỹ năng Đọc|(\d\.\d) in Reading/g)].filter((m) => !reading.includes(Number(m[1] ?? m[2]))).map((m) => `${page}: "${m[0]}"`),
    );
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
});
