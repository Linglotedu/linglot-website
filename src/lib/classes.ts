/**
 * Class codes (critique items 16, 23). An English code starts with its CEFR level (A2, B1.7,
 * C1.1); the number after the dot tells classes of one level apart. The centre has not said what
 * the number means beyond that, so the site says no more (orchestrator brief: say less rather than
 * invent). A Maths code ("Toán 9.1") is shown only when there is more than one: a lone code reads
 * as a lone class under a "lớp 6–12" promise.
 */
export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

/** The MOET six-level framework (bậc 1–6) lines up with CEFR A1–C2 one to one. */
const BAC: Record<CefrLevel, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };

export function levelOf(code: string): { level: CefrLevel; bac: number } | null {
  const m = code.trim().match(/^([ABC][12])(?:\.\d+)?$/i);
  if (!m) return null;
  const level = m[1].toUpperCase() as CefrLevel;
  return { level, bac: BAC[level] };
}

/**
 * English codes the ladder cannot place ("KET 1", "B2-5"): shown as plain chips next to the ladder,
 * so a code saved in the CMS never disappears from the English page (final review FE4-4).
 */
export const unplacedCodes = (codes: string[]) => codes.filter((c) => c.trim() && !levelOf(c));

const stage = (code: string) => Number(code.split('.')[1] ?? 0);

interface ProgrammeLike {
  subject: 'english' | 'maths';
  pageId: string;
  classCodes: string[];
}

export interface LadderStep {
  level: CefrLevel;
  bac: number;
  codes: string[];
  /** Exam programmes (page ids, not the core English page) that list a code of this level. */
  uses: string[];
}

/** Every English class code of every programme, one step per CEFR level, lowest first. */
export function classLadder(programmes: ProgrammeLike[]): LadderStep[] {
  const english = programmes.filter((p) => p.subject === 'english');
  const steps = new Map<CefrLevel, LadderStep>();
  for (const p of english) {
    for (const code of p.classCodes) {
      const l = levelOf(code);
      if (!l) continue;
      const step = steps.get(l.level) ?? { level: l.level, bac: l.bac, codes: [], uses: [] };
      if (!step.codes.includes(code)) step.codes.push(code);
      if (p.pageId !== 'english' && !step.uses.includes(p.pageId)) step.uses.push(p.pageId);
      steps.set(l.level, step);
    }
  }
  return CEFR_LEVELS.filter((l) => steps.has(l)).map((l) => {
    const s = steps.get(l)!;
    return { ...s, codes: [...s.codes].sort((a, b) => stage(a) - stage(b)) };
  });
}

export const showMathsCodes = (codes: string[]) => codes.length > 1;

interface SizedProgramme {
  subject: 'english' | 'maths';
  title: { vi: string; en?: string };
  groupSize?: string;
  order: number;
}

/** The size every programme states, when they all state the same one; else undefined (D-043). */
export function commonGroupSize(programmes: Array<{ groupSize?: string }>): string | undefined {
  const sizes = new Set(programmes.map((p) => p.groupSize?.trim() ?? ''));
  const [only] = [...sizes];
  return programmes.length > 0 && sizes.size === 1 && only ? only : undefined;
}

/**
 * The class formats Linglot runs in every subject, English included (D-053): one-to-one
 * tutoring, small groups of 3–5, groups of 10–15 and classes of 15–25, chosen by what each
 * student needs. `CLASS_FORMATS` is the short sentence shown where a page talks about class size;
 * `CLASS_FORMAT_SIZES` lists the group sizes a page may state (tests/dist/numbers.test.ts).
 */
export const CLASS_FORMAT_SIZES = ['3–5', '10–15', '15–25'] as const;
export const CLASS_FORMATS = {
  vi: 'Linglot chọn hình thức lớp hợp với con, từ kèm 1:1, nhóm nhỏ 3–5 bạn đến lớp đông hơn. Bài kiểm tra trình độ giúp chọn hình thức phù hợp.',
  en: 'We choose the class format that suits your child, from one-to-one tutoring and small groups of 3–5 to larger classes. The level check helps decide which fits.',
} as const;

/**
 * The home page's "Sĩ số" fact (final review FE3-3). Since D-053 no programme states a single
 * size, and this is the class-formats sentence. Should a programme state its size again
 * ("Số học sinh mỗi lớp"), that size is listed first, one sentence per subject, Maths first: the
 * subject's size when every programme of it has the same one, otherwise one sentence per sized
 * programme by name ("Lớp IELTS: 4–6 học sinh."); the formats sentence follows while any
 * programme states no size. When every programme of both subjects has the same size, one
 * sentence says so (D-043).
 */
export function classSizeFact(programmes: SizedProgramme[], lang: 'vi' | 'en'): string {
  const vi = lang === 'vi';
  // One size for every class of both subjects (D-043): one sentence.
  const common = commonGroupSize(programmes);
  if (common && new Set(programmes.map((p) => p.subject)).size > 1)
    return vi ? `Mỗi lớp Toán và Tiếng Anh có ${common} học sinh.` : `Maths and English classes have ${common} students each.`;
  const subjectName = (x: 'english' | 'maths') => (vi ? (x === 'maths' ? 'Toán' : 'Tiếng Anh') : x === 'maths' ? 'Maths' : 'English');
  const line = (name: string, size: string) => (vi ? `Lớp ${name}: ${size} học sinh.` : `${name}: ${size} students per class.`);
  const out: string[] = [];
  for (const subject of ['maths', 'english'] as const) {
    const all = programmes.filter((p) => p.subject === subject).sort((a, b) => a.order - b.order);
    const sized = all.filter((p) => p.groupSize?.trim());
    if (!sized.length) continue;
    const sizes = new Set(sized.map((p) => p.groupSize!.trim()));
    if (sized.length === all.length && sizes.size === 1) out.push(line(subjectName(subject), [...sizes][0]));
    else for (const p of sized) out.push(line((vi ? p.title.vi : p.title.en || p.title.vi).trim(), p.groupSize!.trim()));
  }
  if (programmes.some((p) => !p.groupSize?.trim())) out.push(CLASS_FORMATS[lang]);
  return out.join(' ');
}
