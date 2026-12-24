/**
 * The content files as the site reads them, for tests that must derive their expectations from the
 * content instead of pinning today's values (final review CONTENT-2-2): a pinned count, name or
 * question would stop the deploy of an ordinary CMS edit, with no content-side fix.
 */
import type { z } from 'astro/zod';
import { contentEntries } from '../scripts/check-claims';
import { published } from '../src/content/query';
import { faqSchema, quoteSchema, resultSchema, teacherSchema, totalsSchema } from '../src/content/schemas';
import { statsFrom } from '../src/content/totals';

const load = <T extends z.ZodType>(collection: string, schema: T): { id: string; data: z.output<T> }[] =>
  contentEntries()
    .filter((e) => e.collection === collection)
    .map(({ slug, vi, en }) => ({ id: slug, data: schema.parse(en === undefined ? vi : { vi, en }) }));

export const loadResults = () => published(load('results', resultSchema));
export const loadTeachers = () => load('teachers', teacherSchema);
export const loadFaq = () => load('faq', faqSchema);
export const loadQuotes = () => published(load('quotes', quoteSchema));
/** The announced totals, as src/lib/totals.ts gives them to the pages. */
export const loadStats = () => {
  const { vi: totals } = contentEntries().find((e) => e.collection === 'settings' && e.slug === 'totals')!;
  return statsFrom(totalsSchema.parse(totals), loadResults().map((r) => r.data));
};
