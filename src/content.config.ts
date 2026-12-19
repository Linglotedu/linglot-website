import { parse } from 'yaml';
import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { faqSchema, makeSchemas, quoteSchema, settingsSchema, statsSchema } from './content/schemas';

const settings = defineCollection({
  loader: file('src/content/settings/site.yaml', { parser: (t: string) => ({ site: parse(t) }) }),
  schema: settingsSchema,
});

const programmes = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/programmes' }),
  schema: makeSchemas().programme,
});

const teachers = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/teachers' }),
  schema: ({ image }) => makeSchemas(image()).teacher,
});

const results = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/results' }),
  schema: ({ image }) => makeSchemas(image()).result,
});

const stats = defineCollection({
  loader: file('src/content/stats/stats.yaml', { parser: (t: string) => ({ stats: parse(t) }) }),
  schema: statsSchema,
});

const faq = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/faq' }),
  schema: faqSchema,
});

const quotes = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/quotes' }),
  schema: quoteSchema,
});

export const collections = { settings, programmes, teachers, results, stats, faq, quotes };
