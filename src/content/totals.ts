/**
 * The totals on the site are the ones the centre announces, with the year or school year they cover
 * (D-058). The CMS holds only the counts (src/content/settings/totals.yaml); the words around them are
 * written here, so every page says the same. The site lists only some of the results, so a total is
 * never a count of them. It is never smaller than what the site lists either: when a prize is added
 * before the centre raises its total, the total follows (D-060).
 */
import { prizeNoun } from '../lib/results.ts';

export type TotalKey = 'hsg-toan' | 'hsg-anh' | 'ielts';

/** The counts as the CMS saves them. */
export interface Totals {
  maths?: PrizeCounts;
  english?: PrizeCounts;
  ielts?: { year: string; score: string; skill?: Skill; skillScore?: string };
}
interface PrizeCounts {
  year: string;
  first?: number;
  second?: number;
  third?: number;
  consolation?: number;
}

/** What a total needs from a result shown on the site. */
interface Listed {
  exam: string;
  date: string;
  prize?: string;
  overall?: string;
  scores?: { L: number; R: number; W: number; S: number };
}

/** One announced figure, as the stats strip and the results groups show it. */
export interface Stat {
  key: TotalKey;
  value: string;
  /** First line under the figure: "giải HSG Toán tỉnh Nghệ An". */
  label: { vi: string; en: string };
  /** Second, smaller line after the year: "6 giải Nhì · 4 giải Ba · 2 giải Khuyến khích". */
  detail?: { vi: string; en: string };
  period: string;
  subject: 'english' | 'maths';
}

const PRIZES = [
  { key: 'first', prize: 'Giải Nhất', one: 'first prize', many: 'first prizes' },
  { key: 'second', prize: 'Giải Nhì', one: 'second prize', many: 'second prizes' },
  { key: 'third', prize: 'Giải Ba', one: 'third prize', many: 'third prizes' },
  { key: 'consolation', prize: 'Giải Khuyến khích', one: 'honourable mention', many: 'honourable mentions' },
] as const;

/** The four IELTS skills as the CMS names them, with their English name and their letter in a result's scores. */
export const SKILLS = {
  Nghe: { en: 'Listening', key: 'L' },
  Nói: { en: 'Speaking', key: 'S' },
  Đọc: { en: 'Reading', key: 'R' },
  Viết: { en: 'Writing', key: 'W' },
} as const;
export type Skill = keyof typeof SKILLS;

/** The figures the site shows, in the order of the strip: Maths, English, IELTS. One with nothing to say is left out. */
export function statsFrom(totals: Totals, listed: Listed[]): Stat[] {
  const out: Stat[] = [];
  for (const [subject, key] of [['maths', 'hsg-toan'], ['english', 'hsg-anh']] as const) {
    const t = totals[subject];
    if (!t) continue;
    const period = periodText(t.year);
    const here = listed.filter((r) => r.exam === key && inPeriod(r.date, period));
    const counts = PRIZES.map((p) => ({ ...p, n: Math.max(t[p.key] ?? 0, here.filter((r) => r.prize === p.prize).length) })).filter((p) => p.n > 0);
    const total = counts.reduce((sum, p) => sum + p.n, 0);
    if (!total) continue;
    out.push({
      key,
      subject,
      period,
      value: String(total),
      label: { vi: prizeNoun(key, 'vi', total), en: prizeNoun(key, 'en', total) },
      detail: {
        vi: counts.map((p) => `${p.n} ${p.prize.replace('Giải', 'giải')}`).join(' · '),
        en: counts.map((p) => `${p.n} ${p.n === 1 ? p.one : p.many}`).join(' · '),
      },
    });
  }
  const i = totals.ielts;
  if (i) {
    const period = periodText(i.year);
    const here = listed.filter((r) => r.exam === 'ielts' && inPeriod(r.date, period));
    const best = (announced: string | undefined, scores: number[]) => Math.max(Number(announced ?? 0), ...scores).toFixed(1);
    const skill = i.skill && i.skillScore ? SKILLS[i.skill] : undefined;
    const top = skill && best(i.skillScore, here.map((r) => r.scores?.[skill.key] ?? 0));
    out.push({
      key: 'ielts',
      subject: 'english',
      period,
      value: best(i.score, here.map((r) => Number(r.overall ?? 0))),
      label: { vi: 'điểm IELTS', en: 'IELTS' },
      detail: skill && { vi: `có bạn đạt ${top} kỹ năng ${i.skill}`, en: `including ${top} in ${skill.en}` },
    });
  }
  return out;
}

/** The announced total of an exam. With `period`, only one that covers exactly that year or school year. */
export function totalFor<S extends { key?: string; period: string }>(stats: S[], exam: string, period?: string): S | undefined {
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
