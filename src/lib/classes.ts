/**
 * Class sizes and formats, in one place. The codes of the classes now running (B1.7, Toán 9.1…) are
 * the centre's own bookkeeping: they are not levels and nobody can sign up for one, so the site
 * never shows them (D-057; tests/dist/copy.test.ts checks every page).
 */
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
 * tutoring, small groups of 3–5, and classes of 10–25 (the centre's 10–15 and 15–25 sizes,
 * stated as one range), chosen by what each student needs. `CLASS_FORMATS` is the short sentence
 * shown where a page talks about class size; `CLASS_FORMAT_SIZES` lists the group sizes a page may state (tests/dist/numbers.test.ts).
 */
export const CLASS_FORMAT_SIZES = ['3–5', '10–25'] as const;
export const CLASS_FORMATS = {
  vi: 'Kèm 1:1, nhóm 3–5 hoặc lớp 10–25 học sinh.',
  en: 'One-to-one, small groups of 3–5, or classes of 10–25.',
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
