/**
 * The content files as the site reads them, for dist tests that must derive their expectations from
 * the content instead of pinning today's values (final review CONTENT-2-2): a pinned count, name or
 * question would stop the deploy of an ordinary CMS edit, with no content-side fix.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { faqSchema, programmeSchema, quoteSchema, resultSchema, statsSchema, teacherSchema } from '../src/content/schemas';
import { published } from '../src/content/query';

const dir = (n: string) => join(process.cwd(), 'src/content', n);
const files = (n: string, ext: RegExp) => readdirSync(dir(n)).filter((f) => ext.test(f));
const front = (p: string) => parse(readFileSync(p, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)![1]);

export const loadResults = () =>
  published(
    files('results', /\.ya?ml$/).map((f) => ({ id: f.replace(/\.ya?ml$/, ''), data: resultSchema.parse(parse(readFileSync(join(dir('results'), f), 'utf8'))) })),
  );
export const loadTeachers = () =>
  files('teachers', /\.md$/).map((f) => ({ id: f.replace(/\.md$/, ''), data: teacherSchema.parse(front(join(dir('teachers'), f))) }));
export const loadProgrammes = () =>
  files('programmes', /\.md$/).map((f) => ({ id: f.replace(/\.md$/, ''), data: programmeSchema.parse(front(join(dir('programmes'), f))) }));
export const loadFaq = () =>
  files('faq', /\.ya?ml$/).map((f) => ({ id: f.replace(/\.ya?ml$/, ''), data: faqSchema.parse(parse(readFileSync(join(dir('faq'), f), 'utf8'))) }));
export const loadStats = () => statsSchema.parse(parse(readFileSync(join(dir('stats'), 'stats.yaml'), 'utf8'))).items;
export const loadQuotes = () =>
  published(files('quotes', /\.ya?ml$/).map((f) => ({ id: f.replace(/\.ya?ml$/, ''), data: quoteSchema.parse(parse(readFileSync(join(dir('quotes'), f), 'utf8'))) })));
