/**
 * Words used around results (critique items 5, 8, 25): the scope of a provincial prize names the
 * province, IELTS results show the month of the test when the date has one, and the results page
 * groups have one title per exam. Provincial prizes are the ones with "cấp tỉnh" in their label,
 * the same rule src/content/totals.ts counts by. Linglot's HSG prizes are all Nghệ An's
 * (orchestrator ruling, 18 Dec 2026), so "cấp tỉnh" reads "tỉnh Nghệ An" on screen.
 */
import type { Lang } from '../i18n/routes';

export const PROVINCE = 'Nghệ An';

/**
 * What a result file may hold in `exam`, in the order the results page lists the groups: Maths
 * first (critique item 5). English Challenge is the television contest of Báo và Phát thanh,
 * Truyền hình Nghệ An, so its labels name Nghệ An, never "national" (D-057).
 */
export const EXAMS = ['hsg-toan', 'hsg-anh', 'ielts', 'chuyen', 'english-challenge', 'cambridge', 'other'] as const;
export type Exam = (typeof EXAMS)[number];

type Text = { vi: string; en?: string };
interface ResultLike {
  exam: string;
  label: Text;
  date: string;
  prize?: string;
  overall?: string;
}

const PRIZE_EN: Record<string, string> = {
  'quán quân': 'Champion',
  'giải nhất': 'First prize',
  'giải nhì': 'Second prize',
  'giải ba': 'Third prize',
  'giải khuyến khích': 'Honourable mention',
};
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const isProvincial = (r: { exam: string; label: Text }) => r.exam.startsWith('hsg') && r.label.vi.includes('cấp tỉnh');

/** The prize as printed: "Giải Nhì" / "Second prize". */
export function prizeName(prize: string, lang: Lang): string {
  return lang === 'en' ? (PRIZE_EN[prize.toLowerCase()] ?? prize) : prize;
}

/** The prize without "Giải", for a roster column headed "Giải": "Nhì" / "Second". */
export function prizeShort(prize: string, lang: Lang): string {
  return lang === 'en' ? prizeName(prize, lang).replace(/ prize$/, '') : prize.replace(/^Giải\s+/i, '');
}

/** "cấp tỉnh" → "tỉnh Nghệ An", "Provincial …" → "Nghệ An provincial …". */
export function withProvince(text: string, lang: Lang): string {
  return lang === 'en'
    ? text.replace(/\b[Pp]rovincial\b/, (m) => `${PROVINCE} ${m.toLowerCase()}`)
    : text.replace(/cấp tỉnh/, `tỉnh ${PROVINCE}`);
}

const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

/** The CEFR level a Cambridge label names ("Cambridge C1 Advanced" → "C1"), or undefined. */
export function cambridgeLevel(r: { exam: string; label: { vi: string } }): string | undefined {
  return r.exam === 'cambridge' ? r.label.vi.match(/\b([ABC][12])\b/)?.[1] : undefined;
}

/** 0 for no level, then 1 (A1) to 6 (C2): a higher Cambridge level sorts first. */
export function levelRank(r: { exam: string; label?: { vi: string } }): number {
  const level = r.label && cambridgeLevel({ exam: r.exam, label: r.label });
  return level ? CEFR.indexOf(level) + 1 : 0;
}

/** The big figure of a card: the overall score, the prize, or the level of a Cambridge certificate. */
export function figureOf(r: ResultLike, lang: Lang): string {
  return r.overall ?? (r.prize ? prizeName(r.prize, lang) : (cambridgeLevel(r) ?? ''));
}

/** The line above the figure: the label without the figure, with the province named ("HSG Toán tỉnh Nghệ An"). */
export function kickerOf(r: ResultLike, lang: Lang): string {
  // No English label: name the exam in English rather than print the Vietnamese label above an
  // English figure (final review FE4-3). Only "other" has no English name, so it keeps the label.
  if (lang === 'en' && !r.label.en?.trim() && r.exam !== 'other') {
    if (r.exam.startsWith('hsg') && !isProvincial(r)) return r.exam === 'hsg-toan' ? 'Maths competition' : 'English competition';
    return r.exam === 'cambridge' ? 'Cambridge' : groupTitle(r.exam, isProvincial(r), 'en');
  }
  const label = (lang === 'en' ? r.label.en : undefined) || r.label.vi;
  const figure = figureOf(r, lang);
  const bare = figure
    ? label.replace(new RegExp(figure.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').replace(/\s{2,}/g, ' ').replace(/[\s,·–-]+$/, '').trim() || label
    : label;
  return isProvincial(r) ? withProvince(bare, lang) : bare;
}

/**
 * When the result was achieved: the month and year for an IELTS test when the date has a month
 * ("08/2026", "Aug 2026"), otherwise the year.
 */
export function whenOf(r: ResultLike, lang: Lang): string {
  const [y, m] = r.date.split('-');
  if (r.exam !== 'ielts' || !m) return y;
  return lang === 'en' ? `${MONTHS_EN[Number(m) - 1]} ${y}` : `${m}/${y}`;
}

/**
 * What a group of results is called: "HSG Toán tỉnh Nghệ An", "IELTS". English says "competition":
 * "HSG" means nothing to a reader without Vietnamese (D-057).
 */
export function groupTitle(exam: string, provincial: boolean, lang: Lang): string {
  const vi = lang === 'vi';
  const subject = exam === 'hsg-toan' ? (vi ? 'Toán' : 'Maths') : vi ? 'Tiếng Anh' : 'English';
  if (exam.startsWith('hsg')) {
    if (provincial) return vi ? `HSG ${subject} tỉnh ${PROVINCE}` : `${PROVINCE} provincial ${subject} competition`;
    return vi ? `Các giải HSG ${subject} khác` : `Other ${subject} competitions`;
  }
  const names: Record<string, [string, string]> = {
    ielts: ['IELTS', 'IELTS'],
    chuyen: ['Thi vào lớp 10 chuyên', 'Specialised high school entrance'],
    'english-challenge': ['English Challenge', 'English Challenge'],
    cambridge: ['Chứng chỉ Cambridge', 'Cambridge certificates'],
    other: ['Kết quả khác', 'Other results'],
  };
  return (names[exam] ?? names.other)[vi ? 0 : 1];
}

/**
 * The noun after a provincial prize count `n`, as the stats strip words it: "giải HSG Toán tỉnh
 * Nghệ An". English is singular for one prize (final review FE-5).
 */
export function prizeNoun(exam: string, lang: Lang, n: number): string {
  const vi = lang === 'vi';
  const subject = exam === 'hsg-toan' ? (vi ? 'Toán' : 'Maths') : vi ? 'Tiếng Anh' : 'English';
  return vi ? `giải HSG ${subject} tỉnh ${PROVINCE}` : `${PROVINCE} provincial ${subject} ${n === 1 ? 'prize' : 'prizes'}`;
}

/** The one IELTS overall band every result in a group shares ("8.0"), or undefined. */
export function soleBand(g: { exam: string; bands: Array<[string, number]>; items: unknown[] }): string | undefined {
  return g.exam === 'ielts' && g.bands.length === 1 && g.bands[0][1] === g.items.length ? g.bands[0][0] : undefined;
}

interface GroupLike {
  exam: string;
  provincial: boolean;
  items: unknown[];
  prizes: Array<[string, number]>;
  bands: Array<[string, number]>;
}

/**
 * The words after a group's count, the same on its heading and on its tile at the top of the
 * results page: "giải HSG Toán tỉnh Nghệ An", "học sinh đạt IELTS 8.0", "chứng chỉ Cambridge",
 * "quán quân English Challenge".
 */
export function groupNoun(g: GroupLike, lang: Lang): string {
  const vi = lang === 'vi';
  const n = g.items.length;
  const count = (word: string) => (n === 1 ? word : `${word}s`);
  if (g.provincial) return prizeNoun(g.exam, lang, n);
  const band = soleBand(g);
  if (band) return vi ? `học sinh đạt IELTS ${band}` : `${count('student')} with IELTS ${band}`;
  const subject = g.exam === 'hsg-toan' ? (vi ? 'Toán' : 'Maths') : vi ? 'Tiếng Anh' : 'English';
  switch (g.exam) {
    case 'hsg-toan':
    case 'hsg-anh':
      return vi ? `giải HSG ${subject} khác` : `other ${subject} ${count('prize')}`;
    case 'ielts':
      return vi ? 'kết quả IELTS' : `IELTS ${count('result')}`;
    case 'cambridge':
      return vi ? 'chứng chỉ Cambridge' : `Cambridge ${count('certificate')}`;
    case 'chuyen':
      return vi ? 'kết quả thi vào lớp 10 chuyên' : `specialised high school ${count('result')}`;
    case 'english-challenge': {
      const champions = g.prizes.length === 1 && g.prizes[0][1] === n && g.prizes[0][0].toLowerCase() === 'quán quân';
      if (champions) return vi ? 'quán quân English Challenge' : `English Challenge ${count('champion')}`;
      return vi ? 'giải English Challenge' : `English Challenge ${count('prize')}`;
    }
    default:
      return vi ? 'kết quả khác' : `other ${count('result')}`;
  }
}

/** Keeps "Nghệ An" and "Khuyến khích" on one line. */
export function bindNames(text: string): string {
  return text.replace(/Nghệ An/g, 'Nghệ\u00a0An').replace(/Khuyến khích/g, 'Khuyến\u00a0khích');
}

/** The exam in a few words, for the short rows on a phone: "HSG Toán", "HSG Tiếng Anh", "IELTS". */
export function examShort(exam: string, lang: Lang): string {
  const vi = lang === 'vi';
  const names: Record<string, [string, string]> = {
    'hsg-toan': ['HSG Toán', 'Maths'],
    'hsg-anh': ['HSG Tiếng Anh', 'English'],
    ielts: ['IELTS', 'IELTS'],
    chuyen: ['Thi chuyên', 'Specialised school'],
    'english-challenge': ['English Challenge', 'English Challenge'],
    cambridge: ['Cambridge', 'Cambridge'],
    other: ['Khác', 'Other'],
  };
  return (names[exam] ?? names.other)[vi ? 0 : 1];
}

/** The prize breakdown as the stats strip words it: "6 giải Nhì · 4 giải Ba" / "6 second prizes · 2 honourable mentions". */
export function prizeBreakdown(prizes: Array<[string, number]>, lang: Lang): string {
  return bindNames(
    prizes
      .map(([prize, n]) => {
        const p = prizeShort(prize, lang);
        if (lang === 'vi') return `${n} giải ${p}`;
        const noun = /mention$/i.test(p) ? p.toLowerCase() : `${p.toLowerCase()} prize`;
        return `${n} ${noun}${n > 1 ? 's' : ''}`;
      })
      .join(' · '),
  );
}

/**
 * The results a teacher's profile lists (D-040): only those whose `teacher` field is that teacher's
 * file name, and none for a teacher who also teaches at a public school (SPEC2-3).
 */
export function resultsOfTeacher<R extends { data: { teacher?: string } }>(results: R[], teacher: { id: string; data: { publicSchool?: boolean } }): R[] {
  if (teacher.data.publicSchool) return [];
  return results.filter((r) => r.data.teacher === teacher.id);
}
