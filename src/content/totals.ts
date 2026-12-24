/**
 * The totals on the site are the ones the centre announces, with the year or school year they cover.
 * They are written by hand in src/content/stats/stats.yaml, and every page takes them from there. The
 * site lists only some of the results, so the number of result files is never used as a total (D-058).
 */
export type TotalKey = 'hsg-toan' | 'hsg-anh' | 'ielts';

interface StatLike {
  key?: string;
  value: string;
  period: string;
}

/** The announced total of an exam. With `period`, only one that covers exactly that year or school year. */
export function totalFor<S extends StatLike>(stats: S[], exam: string, period?: string): S | undefined {
  return stats.find((s) => s.key === exam && (!period || s.period === period));
}

/** The school year of a date, September to August: "2026-12" and "2027-03" are both "2026–2027". None without a month. */
export function schoolYear(date: string): string | undefined {
  const [year, month] = date.split('-').map(Number);
  if (!month) return undefined;
  const start = month >= 9 ? year : year - 1;
  return `${start}–${start + 1}`;
}

/** Whether a period, a year ("2026") or a school year ("2026–2027"), covers a date. */
export const inPeriod = (date: string, period: string) => (period.includes('–') ? schoolYear(date) === period : date.startsWith(period));

/** A school year typed with any dash ("2026-2027", "2026 – 2027") as the site prints it: "2026–2027". */
export const periodText = (period: string) => period.trim().replace(/\s*[-–]\s*/, '–');
