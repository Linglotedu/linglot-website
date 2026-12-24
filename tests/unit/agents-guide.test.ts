/**
 * AGENTS.md is what an assistant follows when it edits content, so its examples must be files the site
 * takes, and the places it names must exist. Only files nobody can delete in the CMS are looked up: a
 * question or a result may go at any time, and that must not stop a deploy.
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { problems } from '../../public/admin/cms/rules.js';
import { faqSchema, quoteSchema, resultSchema, teacherSchema, totalsSchema } from '../../src/content/schemas';

const guide = readFileSync('AGENTS.md', 'utf8').replaceAll('\r\n', '\n');
const SCHEMAS = { results: resultSchema, teachers: teacherSchema, faq: faqSchema, quotes: quoteSchema, totals: totalsSchema };
const examples = [...guide.matchAll(/`src\/content\/(\w+)\/([\w-]+)\.yaml`:\n\n```yaml\n([\s\S]*?)```/g)].map(([, collection, slug, yaml]) => ({ collection, slug, data: parse(yaml) }));

describe('the guide for assistants (AGENTS.md)', () => {
  it('has an example of every kind of entry a person adds', () => {
    expect([...new Set(examples.map((e) => e.collection))].sort()).toEqual(['faq', 'quotes', 'results', 'settings', 'teachers']);
  });

  it.each(examples)('$collection/$slug is a file the site takes', ({ collection, slug, data }) => {
    const schema = SCHEMAS[(collection === 'settings' ? slug : collection) as keyof typeof SCHEMAS];
    expect(schema.safeParse(data).error?.issues ?? []).toEqual([]);
    expect(problems({ collection, slug, vi: data.vi ?? data, en: data.en })).toEqual([]);
  });

  it('names only files that exist', () => {
    const named = [...guide.matchAll(/`((?:src|public|worker|scripts|docs|tests)\/[\w./-]+\.\w+|(?:settings|pages)\/[\w-]+\.yaml)`/g)].map(([, p]) => (/^(settings|pages)\//.test(p) ? `src/content/${p}` : p));
    expect(named.length).toBeGreaterThan(20);
    expect(named.filter((p) => !examples.some((e) => p.endsWith(`${e.collection}/${e.slug}.yaml`)) && !existsSync(p))).toEqual([]);
  });
});
