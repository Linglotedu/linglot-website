/**
 * The texts of every page, as the CMS saves them in src/content/pages (D-060): one file per page, and
 * one per block shown on several pages. A page that exists in both languages has a `vi:` and an `en:`
 * half; one that exists in Vietnamese only has none. Menu labels, buttons, the sign-up
 * form, the consent sentences, the reply hours and the legal pages stay in the code (src/i18n/ui.ts).
 */
import { z } from 'astro/zod';
import type { Lang } from '../i18n/routes';
import { maybe, text } from './fields';
import { readContent } from './files';

const search = { title: text, description: text };
const point = z.object({ h: text, p: text });
const points = z.array(point).min(1);
/** A card of a programme page. */
const card = z.object({ tag: maybe, h: text, p: maybe });
/** On the Vietnamese page of Tiếng Anh, `page` makes the title a link to the page of that programme. */
const linkedCard = card.extend({ page: z.enum(['english-exams', 'ielts']).optional() });

/** A programme as the lists of programmes name it (Giới thiệu, Giáo viên, Lịch học). */
const programmeName = z.object({ name: text, line: text });
const programme = programmeName.extend({ h1: text, lead: text, who: maybe, lesson: text, placement: text, ...search });
const withCards = <T extends z.ZodType>(of: T) => programme.extend({ cardsTitle: text, cards: z.array(of).min(1) });

/** On the English site these are cards of /en/english: the file is in Vietnamese, plus their English names. */
const viProgramme = programme
  .extend({ nameEn: text, lineEn: text })
  .transform(({ nameEn, lineEn, ...vi }) => ({ vi, en: { name: nameEn, line: lineEn } }));

const both = <T extends z.ZodType>(half: T) => z.object({ vi: half, en: half });

const PAGES = {
  home: both(
    z.object({
      h1: text,
      lead: text,
      chooserTitle: text,
      goals: z.object({ english: text, exams: text, ielts: text, maths: text, unsure: text }),
      ...search,
    }),
  ),
  english: z.object({ vi: withCards(linkedCard), en: withCards(card) }),
  'english-exams': viProgramme,
  ielts: viProgramme,
  maths: both(withCards(card)),
  online: both(
    z.object({
      h1: text,
      lead: text,
      timesTitle: text,
      needsTitle: text,
      needs: z.object({ device: maybe, headset: maybe, wifi: maybe, link: maybe }),
      missedTitle: text,
      missed: text,
      safetyTitle: text,
      safety: text,
      ...search,
    }),
  ),
  results: both(z.object({ h1: text, lead: text, ...search })),
  teachers: both(z.object({ h1: text, lead: text, waysTitle: text, ways: points, ...search })),
  about: both(z.object({ h1: text, lead: text, waysTitle: text, ways: points, ...search })),
  // Its first line and its Google description state the reply hours, so they stay in the code.
  contact: both(z.object({ h1: text, zaloNote: maybe, placeNote: maybe, formTitle: text, formIntro: text, title: text })),
  // Blocks shown on several pages.
  signup: both(z.object({ button: text, buttonNote: maybe, formTitle: text, formIntro: text })),
  'level-check': both(z.object({ heading: text, test: text, result: maybe, trial: maybe })),
  steps: both(z.object({ heading: text, steps: points })),
  'sample-note': both(z.object({ from: text, time: text, message: text, caption: text })),
  headings: both(z.object({ results: text, quotes: text, teachers: text, info: text, who: text, lesson: text, fees: text, footer: text })),
};

const VI_PAGES = {
  schedule: z.object({ h1: text, lead: text, stepsTitle: text, steps: points, programmesTitle: text, ...search }),
  faq: z.object({ h1: text, lead: text, ...search }),
};

/** What each file may hold; tests/unit/cms-config.test.ts compares the forms with it. */
export const PAGE_SCHEMAS: Record<string, z.ZodType> = { ...PAGES, ...VI_PAGES };

export type TextId = keyof typeof PAGES;
export type ViTextId = keyof typeof VI_PAGES;
export const TEXT_IDS = Object.keys(PAGES) as TextId[];
export const VI_TEXT_IDS = Object.keys(VI_PAGES) as ViTextId[];

const read = new Map<string, unknown>();
function load(id: string, schema: z.ZodType): unknown {
  if (!read.has(id)) {
    const r = schema.safeParse(readContent(`pages/${id}`));
    if (!r.success) throw new Error(`src/content/pages/${id}.yaml: ${r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
    read.set(id, r.data);
  }
  return read.get(id);
}

/** The texts of a page or a shared block in one language. */
export function pageText<K extends TextId, L extends Lang>(id: K, lang: L): z.output<(typeof PAGES)[K]>[L] {
  return (load(id, PAGES[id]) as z.output<(typeof PAGES)[K]>)[lang];
}

/** The texts of a page that exists in Vietnamese only. */
export function viPageText<K extends ViTextId>(id: K): z.output<(typeof VI_PAGES)[K]> {
  return load(id, VI_PAGES[id]) as z.output<(typeof VI_PAGES)[K]>;
}
