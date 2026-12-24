/**
 * What the CMS saves for each kind of entry, and the shape the pages use. The files are written for the
 * person who edits them (Vietnamese dates, exams by name, one half per language); each schema checks a
 * file and turns it into the shape of the pages, so no page has to know how a file looks (D-060).
 * The ".ts" in the imports lets plain Node scripts use this too (scripts/make-brand-assets.mjs).
 */
import { z } from 'astro/zod';
import { EXAM_NAMES, PRIZES, resultLabel } from '../lib/results.ts';
import { httpsUrl, isoDate, lines, maybe, text } from './fields.ts';
import { SKILLS, type Skill, type Totals } from './totals.ts';

const order = z.number();
/** An optional field: missing from the file, or empty in one edited by hand. */
const optional = maybe.transform((s) => s || undefined);
/** A text and its English, as the pages use it. An empty English text is no English text. */
const pair = (vi: string, en = '') => ({ vi, en: en || undefined });

// The CMS may write a date with no quotes, which a YAML parser reads as a Date or a number (D-036).
const asText = (v: unknown) =>
  v instanceof Date && !Number.isNaN(v.getTime()) ? v.toISOString().slice(0, 10) : typeof v === 'number' ? String(v) : v;
const date = z.preprocess(asText, z.string()).transform((v, ctx) => {
  const iso = isoDate(v);
  if (iso) return iso;
  ctx.addIssue({ code: 'custom', message: 'Viết tháng và năm, ví dụ 12/2026' });
  return z.NEVER;
});
/** "8.0", "7.5": always with its decimal (final review FE2-7). */
const band = z.string().regex(/^[0-9]\.[05]$/, 'Viết như 7.5 hoặc 8.0');
const skillScore = z.number().min(0).max(9).multipleOf(0.5);

/** What an exam needs for its result to have a name (src/lib/results.ts, resultLabel). */
const NEEDS = {
  'HSG Toán': ['prize'],
  'HSG Tiếng Anh': ['prize'],
  IELTS: ['overall'],
  Cambridge: ['level'],
  'English Challenge': ['season', 'prize'],
  'Thi chuyên': ['name'],
  'Kỳ thi khác': ['name'],
} as const satisfies Record<keyof typeof EXAM_NAMES, readonly string[]>;

export const resultSchema = z
  .object({
    student: text,
    school: optional,
    exam: z.enum(Object.keys(EXAM_NAMES) as [keyof typeof EXAM_NAMES]),
    prize: z.enum(PRIZES).optional(),
    overall: band.optional(),
    scores: z.object({ L: skillScore, R: skillScore, W: skillScore, S: skillScore }).optional(),
    /** A Cambridge exam with its level first: "C1 Advanced". */
    level: z.string().regex(/^(A2|B1|B2|C1|C2) \w/, 'Trình độ rồi đến tên kỳ thi, ví dụ C1 Advanced').optional(),
    /** The season of English Challenge, the contest on Nghệ An television. */
    season: z.number().int().positive().optional(),
    /** The result in words, for an exam whose name the site cannot write itself. */
    name: optional,
    nameEn: optional,
    date,
    /** Where the student started, e.g. "B1 (9/2025)" or "IELTS 6.5"; shown only when filled (spec §8.4). */
    start: optional,
    sourceUrl: httpsUrl.optional(),
    /** The file name of a teacher in src/content/teachers. */
    teacher: optional,
    // A result file exists only with the family's consent: the repository is public (C5, D-030).
    consent: z.literal(true, { error: 'Chưa có đồng ý của gia đình thì xóa tệp này' }),
    featured: z.boolean().default(false),
  })
  .superRefine((r, ctx) => {
    for (const k of NEEDS[r.exam]) if (r[k] === undefined) ctx.addIssue({ code: 'custom', path: [k], message: `${r.exam} cần ô này` });
    // The site groups provincial prizes by school year, which a year alone does not tell (D-058).
    if (r.exam.startsWith('HSG') && !r.date.includes('-')) ctx.addIssue({ code: 'custom', path: ['date'], message: 'Giải HSG ghi cả tháng, ví dụ 12/2026' });
  })
  .transform(({ exam, level, season, name, nameEn, start, ...r }) => ({
    ...r,
    exam: EXAM_NAMES[exam],
    label: resultLabel({ exam: EXAM_NAMES[exam], prize: r.prize, overall: r.overall, level, season, name, nameEn }),
    start: start ? { vi: start, en: start } : undefined,
  }));
export type Result = z.output<typeof resultSchema>;

/**
 * A parent's own words, as the post showed them (D-056). Only the child's first name is written, never
 * a parent's name. `result` is the child's result, e.g. "IELTS 7.0". A family that asks is removed by
 * deleting the file.
 */
export const PARENTS = { Mẹ: 'mother', Bố: 'father', 'Phụ huynh': 'parent' } as const;
export const quoteSchema = z
  .object({
    vi: z.object({
      order,
      from: z.enum(Object.keys(PARENTS) as [keyof typeof PARENTS]),
      child: text,
      text,
      result: optional,
      sourceUrl: httpsUrl.optional(),
      consent: z.literal(true, { error: 'Chưa có đồng ý của người viết thì xóa tệp này' }),
    }),
    en: z.object({ text: maybe }).prefault({}),
  })
  .transform(({ vi: { from, child, text: words, ...q }, en }) => ({
    ...q,
    text: pair(words, en.text),
    who: { vi: `${from} của ${child}`, en: `${child}’s ${PARENTS[from]}` },
  }));

/** Pages with a questions block besides /hoi-dap, which shows every question (final review CONTENT-3-3). */
export const FAQ_PAGES = ['online', 'english', 'english-exams', 'ielts', 'maths', 'contact'] as const;
export const faqSchema = z
  .object({
    vi: z.object({ order, q: text, a: text, pages: z.array(z.enum(FAQ_PAGES)).default([]) }),
    en: z.object({ q: maybe, a: maybe }).prefault({}),
  })
  .transform(({ vi, en }) => ({ q: pair(vi.q, en.q), a: pair(vi.a, en.a), order: vi.order, pages: vi.pages }));

const teacherHalf = { role: maybe, credentials: lines, voice: maybe, bio: maybe };
/** `image` is Astro's image() helper inside Astro; a plain string path in unit tests. */
export const teacherSchemaWith = (image: z.ZodType = z.string()) =>
  z
    .object({
      vi: z.object({
        order,
        /** "Hiện trên website". Off, the profile is not on the site, but the file is still public on GitHub. */
        shown: z.boolean().default(false),
        name: text,
        photo: image.optional(),
        /** A fixed choice, so the Maths page and the card colour always recognise it (FE3-5). */
        subjects: z.array(z.enum(['Tiếng Anh', 'Toán'])).default([]),
        yearsTeaching: z.number().int().positive().optional(),
        /**
         * The teacher also teaches at a public school (spec §8.3, §3 anti-goal): the profile page then
         * lists no students' results, so it is never shown next to results from their own school
         * (final review SPEC2-3). Publish such a profile only after asking Tri.
         */
        publicSchool: z.boolean().default(false),
        ...teacherHalf,
      }),
      en: z.object(teacherHalf).prefault({}),
    })
    .transform(({ vi: { shown, role, credentials, voice, bio, ...t }, en }) => ({
      ...t,
      draft: !shown,
      role: { vi: role, en: en.role },
      // Certificates and scores read the same in both languages, so English falls back to these lines.
      credentials: { vi: credentials, en: en.credentials.length ? en.credentials : credentials },
      voice: { vi: voice, en: en.voice },
      bio: { vi: bio, en: en.bio },
    }));
export const teacherSchema = teacherSchemaWith();
export type Teacher = z.output<typeof teacherSchema>;

/** The counts of the totals the centre announced; the words around them are in src/content/totals.ts. */
const count = z.number().int().min(0).optional();
const prizeCounts = z.object({
  year: z.preprocess(asText, z.string().regex(/^\s*20\d{2}\s*[-–]\s*20\d{2}\s*$/, 'Viết như 2026–2027')),
  first: count,
  second: count,
  third: count,
  consolation: count,
});
export const totalsSchema = z.object({
  maths: prizeCounts.optional(),
  english: prizeCounts.optional(),
  ielts: z
    .object({
      year: z.preprocess(asText, z.string().regex(/^\s*20\d{2}\s*$/, 'Viết như 2026')),
      score: band,
      skill: z.enum(Object.keys(SKILLS) as [Skill]).optional(),
      skillScore: band.optional(),
    })
    .optional(),
}) satisfies z.ZodType<Totals>;
