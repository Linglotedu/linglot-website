/**
 * The settings, as the CMS saves them in three short files (D-060): contact details, how classes and
 * fees work, and the company. `settingsFrom` puts them together in the shape every page uses. A field
 * left empty is missing from its file; the page then leaves its line out.
 */
import { z } from 'astro/zod';
import { digits, httpsUrl, lines, maybe, text } from './fields.ts';

const contactFile = z.object({
  vi: z.object({
    zalo: digits(/^\d+$/, 'Chỉ chữ số, ví dụ 0961704435'),
    // The first phone is the "Gọi" button.
    phones: lines.refine((x) => x.length > 0, 'Cần ít nhất một số điện thoại'),
    messenger: httpsUrl,
    facebook: httpsUrl,
    email: maybe,
    /** Address of the in-person classes. Empty: the site says "Vinh, Nghệ An". */
    address: maybe,
    /** Opening hours of the in-person classes (D-044), shown on /lien-he. */
    hours: maybe,
  }),
  en: z.object({ address: maybe, hours: maybe }).prefault({}),
});

const classHalf = {
  /** The class formats in one sentence, wherever a page talks about class size (D-053). */
  formats: text,
  hours: maybe,
  /** The centre's own lines about lessons, shown on /hoc-online. */
  notes: lines,
  missed: maybe,
  /** What a fee depends on and how to ask: opens every block about fees (spec §8.6). No figures, ever. */
  feeIntro: text,
  payment: maybe,
  refund: maybe,
  free: maybe,
};
const classesFile = z.object({
  vi: z.object({
    ...classHalf,
    minutes: digits(/^(\d{2,3})?$/, 'Chỉ số phút, ví dụ 90'),
    breakMinutes: digits(/^(\d{1,2})?$/, 'Chỉ số phút, ví dụ 5'),
    perWeek: digits(/^(\d([-–]\d)?)?$/, 'Ví dụ 2 hoặc 2–3'),
  }),
  en: z.object(classHalf),
});

/**
 * The founder, named only once she agrees (critique item 1). Empty: no founder block, no name in the
 * thank-you copy or beside the form. The name is how parents address her ("Cô Hà" / "Ms Hà").
 */
const founderHalf = { founderName: maybe, founderRole: maybe, founderVoice: maybe };
const companyFile = z.object({
  vi: z.object({
    name: maybe,
    taxCode: digits(/^[\d-]*$/, 'Chỉ chữ số'),
    /** Who issued the enterprise registration (spec §13.7), e.g. "Sở Kế hoạch và Đầu tư tỉnh Nghệ An". */
    issuedBy: maybe,
    address: maybe,
    representative: maybe,
    /** Year the centre was founded, e.g. "2019"; shown in the footer and on the legal page. */
    founded: digits(/^(\d{4})?$/, 'Bốn chữ số, ví dụ 2019'),
    /** The education licence (D-044), shown as rows on /thong-tin-phap-ly once filled. */
    licenceNumber: maybe,
    licenceDate: maybe,
    licenceIssuedBy: maybe,
    ...founderHalf,
    /** She replies to parents' Zalo messages herself: her name goes in the thank-you and form copy. */
    repliesOnZalo: z.boolean().default(false),
    /**
     * Her teacher profile (a file name in src/content/teachers, e.g. "co-ha"), D-038. Once that
     * profile is published, the founder block shows its photo and links to it, and /doi-ngu does
     * not list her a second time. Empty or unpublished: nothing changes.
     */
    founderTeacher: maybe,
  }),
  en: z.object(founderHalf).prefault({}),
});

/** What each file may hold; tests/unit/cms-config.test.ts compares the forms with it. */
export const SETTINGS_SCHEMAS = { contact: contactFile, classes: classesFile, company: companyFile };

/** The three files, parsed from YAML but not yet checked. */
export interface SettingsFiles {
  contact: unknown;
  classes: unknown;
  company: unknown;
}

function check<T extends z.ZodType>(name: string, schema: T, data: unknown): z.output<T> {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  throw new Error(`src/content/settings/${name}.yaml: ${r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
}

/** A text in both languages; '' where a language has none. */
export interface Text {
  vi: string;
  en: string;
}

export function settingsFrom(files: SettingsFiles) {
  const contact = check('contact', contactFile, files.contact);
  const classes = check('classes', classesFile, files.classes);
  const company = check('company', companyFile, files.company);
  const { address, hours, ...contacts } = contact.vi;
  const { name, taxCode, issuedBy, address: registered, representative, founded, licenceNumber, licenceDate, licenceIssuedBy } = company.vi;
  const pair = (vi: string, en: string): Text => ({ vi, en });
  const c = (k: 'formats' | 'hours' | 'missed' | 'feeIntro' | 'payment' | 'refund' | 'free') => pair(classes.vi[k], classes.en[k]);
  const f = (k: keyof typeof founderHalf) => pair(company.vi[k], company.en[k]);
  return {
    ...contacts,
    offlineAddress: pair(address, contact.en.address),
    offlineHours: pair(hours, contact.en.hours),
    company: { name, taxCode, issuedBy, address: registered, representative, founded, licence: { number: licenceNumber, date: licenceDate, issuedBy: licenceIssuedBy } },
    founder: { name: f('founderName'), role: f('founderRole'), voice: f('founderVoice'), repliesOnZalo: company.vi.repliesOnZalo, teacher: company.vi.founderTeacher },
    formats: c('formats'),
    lesson: {
      minutes: classes.vi.minutes,
      breakMinutes: classes.vi.breakMinutes,
      perWeek: classes.vi.perWeek,
      hours: c('hours'),
      notes: { vi: classes.vi.notes, en: classes.en.notes },
    },
    fees: { intro: c('feeIntro'), payment: c('payment'), makeup: c('missed'), refund: c('refund'), free: c('free') },
  };
}
export type Settings = ReturnType<typeof settingsFrom>;
