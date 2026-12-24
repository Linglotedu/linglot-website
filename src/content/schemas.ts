import { z } from 'astro/zod';
import { PAGE_IDS } from '../i18n/routes';
import { EXAMS } from '../lib/results';
import { periodText } from './totals';

/** A user-visible text: Vietnamese is required, English is optional until translated. */
export const l10n = z.object({ vi: z.string(), en: z.string().optional() });
export type L10n = z.infer<typeof l10n>;
/**
 * A text the CMS lets an editor leave empty: Sveltia omits empty optional fields
 * (output.omit_empty_optional_fields), so an empty one arrives as a missing key.
 */
export const l10nLoose = z
  .object({ vi: z.string().default(''), en: z.string().optional() })
  // Vietnamese is written first: an English text without its Vietnamese one is refused.
  .refine((x) => !x.en?.trim() || x.vi.trim() !== '', { message: 'Viết tiếng Việt trước khi viết tiếng Anh' });

const pageId = z.enum(PAGE_IDS);
const subject = z.enum(['english', 'maths']);
// Month 01-12 and day 01-31: "2026-13" would print "undefined 2026" on an English card (FE5-4).
// The CMS date field uses the same pattern (public/admin/cms/config.yml).
// The CMS writes `date: 2026-08-08` unquoted, and Astro's YAML parser reads that as a Date (and an
// unquoted `2026` as a number), so both are turned back into the text the file means (D-036).
const date = z.preprocess(
  (v) => (v instanceof Date && !Number.isNaN(v.getTime()) ? v.toISOString().slice(0, 10) : typeof v === 'number' ? String(v) : v),
  z.string().regex(/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/, "YYYY, YYYY-MM or YYYY-MM-DD"),
);
/**
 * A link written into an href: https only (final review SEC-1, D-030). z.string().url() alone also
 * accepted javascript: and data: URLs, which would run script on linglot.vn from a content-only edit.
 */
export const httpsUrl = z
  .url({ protocol: /^https$/, error: 'Link phải bắt đầu bằng https://' })
  .refine((u) => /^https:\/\/[^/\s]/i.test(u), { message: 'Link phải bắt đầu bằng https://' });

export const settingsSchema = z.object({
  zalo: z.string().regex(/^\d+$/, 'digits only'),
  phones: z.array(z.string()),
  messenger: httpsUrl,
  facebook: httpsUrl,
  email: z.string().default(''),
  replyPromise: l10n,
  company: z
    .object({
      name: z.string().default(''),
      taxCode: z.string().default(''),
      /** Who issued the enterprise registration (spec §13.7), e.g. "Sở Kế hoạch và Đầu tư tỉnh Nghệ An". */
      issuedBy: z.string().default(''),
      address: z.string().default(''),
      representative: z.string().default(''),
      /** Year the centre was founded, e.g. "2019"; shown in the footer and on the legal page. */
      founded: z.string().regex(/^(\d{4})?$/, 'YYYY').default(''),
      /** The education licence (D-044), shown as rows on /thong-tin-phap-ly once filled. */
      licence: z
        .object({ number: z.string().default(''), date: z.string().default(''), issuedBy: z.string().default('') })
        .default({ number: '', date: '', issuedBy: '' }),
    })
    .default({ name: '', taxCode: '', issuedBy: '', address: '', representative: '', founded: '', licence: { number: '', date: '', issuedBy: '' } }),
  /**
   * The founder, named only once she agrees (critique item 1). Empty: no founder block, no name in
   * the thank-you copy or beside the form. `name` is how parents address her ("Cô Hà" / "Ms Hà").
   */
  founder: z
    .object({
      name: l10nLoose.default({ vi: '' }),
      role: l10nLoose.default({ vi: '' }),
      voice: l10nLoose.default({ vi: '' }),
      /** She replies to parents' Zalo messages herself: her name goes in the thank-you and form copy. */
      repliesOnZalo: z.boolean().default(false),
      /**
       * Her teacher profile (a file name in src/content/teachers, e.g. "co-ha"), D-038. Once that
       * profile is published, the founder block shows its photo and links to it, and /doi-ngu does
       * not list her a second time. Empty or unpublished: nothing changes.
       */
      teacher: z.string().default(''),
    })
    .default({ name: { vi: '' }, role: { vi: '' }, voice: { vi: '' }, repliesOnZalo: false, teacher: '' }),
  offlineAddress: z.union([l10nLoose, z.literal('')]).default(''),
  /** Opening hours of the in-person classes (D-044), shown on /lien-he next to the address once filled. */
  offlineHours: z.union([l10nLoose, z.literal('')]).default(''),
  /**
   * How a lesson runs (critique item 14): each field is shown only once filled. Length, lessons per
   * week and `hours` appear wherever a page states the timetable (D-057); `notes` holds lines the
   * centre confirms in its own words (recordings, a monthly test…), shown on /hoc-online.
   */
  lesson: z
    .object({
      minutes: z.string().regex(/^(\d{2,3})?$/, 'Chỉ số phút, ví dụ 90').default(''),
      breakMinutes: z.string().regex(/^(\d{1,2})?$/, 'Chỉ số phút, ví dụ 5').default(''),
      perWeek: z.string().regex(/^(\d([-–]\d)?)?$/, 'Ví dụ 2 hoặc 2–3').default(''),
      hours: l10nLoose.optional(),
      notes: z.array(l10nLoose).default([]),
    })
    .default({ minutes: '', breakMinutes: '', perWeek: '', notes: [] }),
  /** Fee terms shown in the fee explainer (spec §8.6). Each is optional; an empty one is not shown. */
  fees: z
    .object({
      paymentModel: l10nLoose.optional(),
      makeup: l10nLoose.optional(),
      refund: l10nLoose.optional(),
      neverCharged: l10nLoose.optional(),
    })
    .default({}),
});

/** `image` is Astro's image() helper inside Astro; a plain string path in unit tests. */
export const makeSchemas = (image: z.ZodTypeAny = z.string()) => ({
  programme: z.object({
    id: z.string(),
    subject,
    title: l10n,
    /**
     * grades, goal and sessions are kept from the first files but shown nowhere, so the CMS no longer
     * offers them (final review FE3-1): an edit there would change nothing on the site.
     */
    grades: z.string().optional(),
    goal: l10nLoose.optional(),
    groupSize: z.string().optional(),
    sessions: z.string().optional(),
    order: z.number(),
    pageId,
    draft: z.boolean().default(false),
    bodyEn: z.string().optional(),
  }),
  teacher: z.object({
    name: z.string(),
    role: l10nLoose.default({ vi: '' }),
    /** A fixed choice in the CMS, so the Maths page and the card colour always recognise it (FE3-5). */
    subjects: z.array(z.enum(['Tiếng Anh', 'Toán'])).default([]),
    credentials: z.array(z.object({ text: l10n, year: z.number().optional() })).default([]),
    yearsTeaching: z.number().optional(),
    voice: l10nLoose.default({ vi: '' }),
    photo: image.optional(),
    order: z.number(),
    draft: z.boolean().default(false),
    /**
     * The teacher also teaches at a public school (spec §8.3, §3 anti-goal): the profile page then
     * lists no students' results, so it is never shown next to results from their own school
     * (final review SPEC2-3). Publish such a profile only after asking Tri.
     */
    publicSchool: z.boolean().default(false),
  }),
  result: z.object({
    student: z.string(),
    school: z.string().optional(),
    exam: z.enum(EXAMS),
    label: l10n,
    scores: z.object({ L: z.number(), R: z.number(), W: z.number(), S: z.number() }).optional(),
    /** "8.0", "7.5": always with its decimal, so it counts in the band total (final review FE2-7). */
    overall: z.string().regex(/^\d\.[05]$/, 'Viết như 7.5 hoặc 8.0').optional(),
    prize: z.string().optional(),
    date,
    teacher: z.string().optional(),
    /** Where the student started, e.g. "B1 (9/2025)" or "IELTS 6.5"; shown only when filled (spec §8.4). */
    start: l10nLoose.optional(),
    sourceUrl: httpsUrl.optional(),
    // No result photo yet (final review FE-3, D-030): nothing shows one, so an upload would only
    // publish a student's certificate in the public repository. Add the field with the thumbnail.
    consent: z.boolean(),
    featured: z.boolean().default(false),
  }),
});

const plain = makeSchemas();
export const programmeSchema = plain.programme;
export const teacherSchema = plain.teacher;
export const resultSchema = plain.result;

export const statsSchema = z.object({
  items: z.array(
    z.object({
      value: z.string().min(1),
      /** First line under the figure, the same on every page: "giải HSG Toán tỉnh Nghệ An". */
      label: l10n,
      /** Second, smaller line after the year: the prize breakdown or a note ("6 Nhì · 4 Ba · 2 Khuyến khích"). */
      detail: z.object({ vi: z.string().default(''), en: z.string().optional() }).optional(),
      period: z.string().regex(/^\s*\d{4}(\s*[-–]\s*\d{4})?\s*$/, 'ghi năm (2026) hoặc năm học (2026–2027)').transform(periodText),
      subject: z.enum(['english', 'maths', 'both']),
      /** The exam this figure is for: every page takes that exam's total from here (src/content/totals.ts). */
      key: z.enum(['hsg-toan', 'hsg-anh', 'ielts']).optional(),
    }),
  ),
});

/**
 * A parent's or student's own words, as the post showed them (D-056). `who` is the first name of the
 * child ("Mẹ của Thùy Dương"), never a parent's surname. `result` is the child's result, e.g. "IELTS 7.0".
 * Only a quote with consent is shown; a family that asks is removed by deleting the file.
 */
export const quoteSchema = z.object({
  text: l10n,
  who: l10n,
  result: z.string().optional(),
  sourceUrl: httpsUrl.optional(),
  consent: z.boolean(),
  order: z.number(),
});

export const faqSchema = z.object({
  q: l10n,
  a: l10n,
  order: z.number(),
  /** Pages with a questions block besides /hoi-dap (final review CONTENT-3-3); empty: /hoi-dap only. */
  pages: z.array(z.enum(['online', 'english', 'english-exams', 'ielts', 'maths', 'faq', 'contact'])).default([]),
  draft: z.boolean().default(false),
});
