/**
 * The lists of entries the CMS adds to and removes from. Page texts, settings and totals are single
 * files, read by src/content/pages.ts, src/lib/settings.ts and src/lib/totals.ts.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { faqSchema, quoteSchema, resultSchema, teacherSchemaWith } from './content/schemas';

const entries = (name: string) => glob({ pattern: '*.yaml', base: `./src/content/${name}` });

export const collections = {
  results: defineCollection({ loader: entries('results'), schema: resultSchema }),
  teachers: defineCollection({ loader: entries('teachers'), schema: ({ image }) => teacherSchemaWith(image()) }),
  quotes: defineCollection({ loader: entries('quotes'), schema: quoteSchema }),
  faq: defineCollection({ loader: entries('faq'), schema: faqSchema }),
};
