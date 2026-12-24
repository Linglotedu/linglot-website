/**
 * "The same number appears everywhere" (spec §8.4, §10 review gate), and it is the number the centre
 * announced (D-058). The counts are in src/content/settings/totals.yaml ("Số liệu thành tích"); the site
 * adds them up and writes every sentence with a total itself, and each one is checked here, naming the
 * page that is wrong. The results on the site are a selection, so nothing counts them.
 */
import { describe, expect, it } from 'vitest';
import { totalFor } from '../../src/content/totals';
import { builtPages } from '../built';
import { loadStats } from '../content';

const pages = builtPages();
const stats = loadStats();

const TOTALS = [
  { name: 'HSG Toán', key: 'hsg-toan', patterns: [/(\d+) giải HSG Toán (?:cấp tỉnh|tỉnh Nghệ An)/g, /(\d+) (?:Nghệ An )?provincial Maths prizes?/g] },
  { name: 'HSG Tiếng Anh', key: 'hsg-anh', patterns: [/(\d+) giải HSG Tiếng Anh (?:cấp tỉnh|tỉnh Nghệ An)/g, /(\d+) (?:Nghệ An )?provincial English prizes?/g] },
];

describe('totals are the ones the centre announced (D-058)', () => {
  it.each(TOTALS)('every page states the announced $name total, with its period beside it', ({ key, patterns }) => {
    const total = totalFor(stats, key);
    const found = pages.flatMap(({ page, own }) =>
      patterns.flatMap((p) => [...own.matchAll(p)].map((m) => ({ page, n: m[1], snippet: m[0], around: own.slice(Math.max(0, m.index - 90), m.index + m[0].length + 15) }))),
    );
    expect(found.length > 0).toBe(!!total);
    const wrong = found
      .filter((x) => !total || x.n !== total.value || !x.around.includes(total.period))
      .map((x) => `${x.page}: "${x.snippet}" (${total ? `${total.value}, ${total.period}` : 'no total'})`);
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
    expect(pages.flatMap(({ page, own }) => SELECTION.flatMap((re) => [...own.matchAll(re)].map((m) => `${page}: "${m[0]}"`)))).toEqual([]);
  });
});
