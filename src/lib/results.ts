/**
 * Words used around results (critique items 5, 8, 25): the scope of a provincial prize names the
 * province, IELTS results show the month of the test when the date has one, and the results page
 * groups have one title per exam. Provincial prizes are the ones with "cấp tỉnh" in their label.
 * Linglot's HSG prizes are all Nghệ An's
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

/** An exam as the CMS saves it (its list groups results by this name) and its code everywhere else. */
export const EXAM_NAMES = {
  'HSG Toán': 'hsg-toan',
  'HSG Tiếng Anh': 'hsg-anh',
  IELTS: 'ielts',
  Cambridge: 'cambridge',
  'Thi chuyên': 'chuyen',
  'English Challenge': 'english-challenge',
  'Kỳ thi khác': 'other',
} as const satisfies Record<string, Exam>;

export const PRIZES = ['Quán quân', 'Giải Nhất', 'Giải Nhì', 'Giải Ba', 'Giải Khuyến khích'] as const;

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

/**
 * The name of a result, written from its fields so an editor never types it: "HSG Toán cấp tỉnh, Giải
 * Nhì", "IELTS 8.0", "Cambridge C1 Advanced". Linglot's HSG prizes are all Nghệ An's; a prize from any
 * other contest is saved as "Kỳ thi khác", with its own name.
 */
export function resultLabel(r: { exam: Exam; prize?: string; overall?: string; level?: string; season?: number; name?: string; nameEn?: string }): Text {
  const prize = r.prize ?? '';
  const prizeEn = prizeName(prize, 'en').toLowerCase();
  const same = (s: string) => ({ vi: s, en: s });
  switch (r.exam) {
    case 'hsg-toan':
      return { vi: `HSG Toán cấp tỉnh, ${prize}`, en: `Provincial Maths competition, ${prizeEn}` };
    case 'hsg-anh':
      return { vi: `HSG Tiếng Anh cấp tỉnh, ${prize}`, en: `Provincial English competition, ${prizeEn}` };
    case 'ielts':
      return same(`IELTS ${r.overall}`);
    case 'cambridge':
      return same(`Cambridge ${r.level}`);
    case 'english-challenge':
      return { vi: `English Challenge mùa ${r.season} · ${PROVINCE}, ${prize}`, en: `English Challenge season ${r.season} · ${PROVINCE}, ${prizeEn}` };
    default:
      return { vi: r.name ?? '', en: r.nameEn };
  }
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

/**
 * A group's tile at the top of the results page (D-058): the `total` the centre announced for these
 * prizes, otherwise the leading score or level ("8.0", "C1") or the prize in words. The results on
 * the page are a selection, so they are never counted.
 */
export function groupTile(
  g: { exam: string; provincial: boolean; year: string; items: Array<{ data: ResultLike }> },
  lang: Lang,
  total?: { value: string; period: string },
): { figure?: string; text: string; period: string } {
  if (total) return { figure: total.value, text: prizeNoun(g.exam, lang, Number(total.value)), period: total.period };
  const first = g.items[0].data;
  const champion = g.exam === 'english-challenge' && first.prize?.toLowerCase() === 'quán quân';
  return {
    figure: first.overall ?? cambridgeLevel(first),
    text: champion ? (lang === 'vi' ? 'Quán quân English Challenge' : 'English Challenge champion') : groupTitle(g.exam, g.provincial, lang),
    period: g.year,
  };
}

/** Opens a Vietnamese sentence with the period of a total: "Năm học 2026–2027", "Năm 2026". */
export const inPeriodVi = (period: string) => `${period.includes('–') ? 'Năm học' : 'Năm'} ${period}`;

/** An announced total as the closing sentence of a page's Google description. */
export function totalSentence(s: { key: string; value: string; period: string; detail?: Text }, lang: Lang): string {
  const what =
    s.key === 'ielts' ? [`IELTS ${s.value}`, s.detail?.[lang]].filter(Boolean).join(', ') : `${s.value} ${prizeNoun(s.key, lang, Number(s.value))}`;
  return lang === 'vi' ? `${inPeriodVi(s.period)}, học sinh Linglot đạt ${what}.` : `${what} in ${s.period}.`;
}

/** Keeps "Nghệ An" and "Khuyến khích" on one line. */
export function bindNames(text: string): string {
  return text.replace(/Nghệ An/g, 'Nghệ\u00a0An').replace(/Khuyến khích/g, 'Khuyến\u00a0khích');
}

/** Lets a breakdown break only between its short items: "6 giải Nhì · 4 giải Ba", never "4 giải / Ba". */
export function bindItems(text: string): string {
  return text
    .split(' · ')
    .map((item) => (item.length <= 22 ? item.replace(/ /g, '\u00a0') : bindNames(item)))
    .join(' · ');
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

/**
 * The results a teacher's profile lists (D-040): only those whose `teacher` field is that teacher's
 * file name, and none for a teacher who also teaches at a public school (SPEC2-3).
 */
export function resultsOfTeacher<R extends { data: { teacher?: string } }>(results: R[], teacher: { id: string; data: { publicSchool?: boolean } }): R[] {
  if (teacher.data.publicSchool) return [];
  return results.filter((r) => r.data.teacher === teacher.id);
}
