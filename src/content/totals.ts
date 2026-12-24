/**
 * The totals written in page descriptions, the Maths tracks and share-card texts, counted from the
 * published result files at build time, so adding a result in the CMS updates every sentence that
 * quotes it. The year of each total is the period of its stats item (`key`), so the totals move on
 * to a new year when the stats strip does. Provincial prizes only: "cấp tỉnh" in the label.
 * Content text (programme bodies, the stats strip) is still written by hand and checked against
 * the same counts by tests/dist/numbers.test.ts.
 */
export type TotalKey = 'hsg-toan' | 'hsg-anh' | 'ielts';

interface ResultLike {
  exam: string;
  date: string;
  label: { vi: string };
  overall?: string;
  scores?: { R: number };
}
interface StatLike {
  key?: TotalKey;
  value: string;
  period: string;
}

export interface Totals {
  hsgToan: { year: string; count: number };
  hsgAnh: { year: string; count: number };
  /** Students at `band` overall in `year`, the highest Reading among them and how many have it. */
  ielts: { year: string; count: number; band: string; topReading?: string; topReadingCount?: number };
}

const yearOf = (date: string) => date.slice(0, 4);

export function computeTotals(results: ResultLike[], stats: StatLike[]): Totals {
  const year = (key: TotalKey, exam: string) =>
    stats.find((s) => s.key === key)?.period.slice(0, 4) ??
    results
      .filter((r) => r.exam === exam)
      .map((r) => yearOf(r.date))
      .sort()
      .at(-1) ??
    '';
  const provincial = (exam: string, y: string) =>
    results.filter((r) => r.exam === exam && yearOf(r.date) === y && r.label.vi.includes('cấp tỉnh')).length;

  const toanYear = year('hsg-toan', 'hsg-toan');
  const anhYear = year('hsg-anh', 'hsg-anh');
  const ieltsYear = year('ielts', 'ielts');
  const band = stats.find((s) => s.key === 'ielts')?.value ?? '8.0';
  const ielts = results.filter((r) => r.exam === 'ielts' && yearOf(r.date) === ieltsYear && r.overall === band);
  const reading = ielts.map((r) => r.scores?.R).filter((x): x is number => typeof x === 'number');
  const top = Math.max(...reading);

  return {
    hsgToan: { year: toanYear, count: provincial('hsg-toan', toanYear) },
    hsgAnh: { year: anhYear, count: provincial('hsg-anh', anhYear) },
    ielts: {
      year: ieltsYear,
      count: ielts.length,
      band,
      ...(reading.length ? { topReading: top.toFixed(1), topReadingCount: reading.filter((x) => x === top).length } : {}),
    },
  };
}
