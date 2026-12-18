/**
 * The CMS configuration (public/admin/cms/config.yml) must match the content model: every
 * collection points at a folder or file that exists, every field the zod schema requires has a CMS
 * field of the same name, every CMS field is one the schema knows, and results cannot be saved
 * without the consent flag. The file is also checked against Sveltia's own JSON schema.
 */
import Ajv from 'ajv';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { z } from 'astro/zod';
import { faqSchema, makeSchemas, settingsSchema, statsSchema } from '../../src/content/schemas';

interface Field {
  name: string;
  widget?: string;
  required?: boolean;
  fields?: Field[];
  field?: Field;
  options?: Array<string | { value: string }>;
  multiple?: boolean;
  [k: string]: unknown;
}
interface Collection {
  name: string;
  folder?: string;
  extension?: string;
  format?: string;
  fields?: Field[];
  files?: Array<{ name: string; file: string; fields: Field[] }>;
  [k: string]: unknown;
}

const config = parse(readFileSync('public/admin/cms/config.yml', 'utf8'));
const collections: Collection[] = config.collections;
const byName = (n: string) => collections.find((c) => c.name === n)!;
const schemas = makeSchemas();

/** The object shape behind optional/default/effects wrappers. */
function shapeOf(s: z.ZodTypeAny): Record<string, z.ZodTypeAny> | null {
  let t: z.ZodTypeAny = s;
  for (let i = 0; i < 5; i++) {
    const def = (t as unknown as { _def: Record<string, unknown> })._def;
    if (t instanceof z.ZodObject) return t.shape;
    // A union such as `l10n | ''`: the CMS edits its object form.
    const objectOption = (def.options as z.ZodTypeAny[] | undefined)?.find((o) => o instanceof z.ZodObject);
    if (objectOption) return (objectOption as z.ZodObject<z.ZodRawShape>).shape as Record<string, z.ZodTypeAny>;
    const inner = (def.innerType ?? def.schema ?? def.in) as z.ZodTypeAny | undefined;
    if (!inner) return null;
    t = inner;
  }
  return null;
}
const isOptional = (s: z.ZodTypeAny) => s.safeParse(undefined).success;

/** Checks one level of fields against a zod object shape, recursing into objects and lists. */
function compare(fields: Field[], shape: Record<string, z.ZodTypeAny>, path: string, problems: string[]) {
  const names = new Set(fields.map((f) => f.name));
  for (const [key, s] of Object.entries(shape)) {
    if (!isOptional(s) && !names.has(key)) problems.push(`${path}.${key}: required by the schema, missing in the CMS`);
  }
  for (const f of fields) {
    if (f.name === 'body') continue; // the Markdown body, not a frontmatter field
    const s = shape[f.name];
    if (!s) {
      problems.push(`${path}.${f.name}: not in the schema`);
      continue;
    }
    if (f.fields) {
      // object, or list of objects
      const inner = shapeOf(s) ?? shapeOf(((s as unknown as { _def: { type?: z.ZodTypeAny; innerType?: z.ZodTypeAny } })._def.innerType ?? s) as z.ZodTypeAny);
      const elem = listElement(s);
      const target = inner ?? (elem ? shapeOf(elem) : null);
      if (target) compare(f.fields, target, `${path}.${f.name}`, problems);
      else problems.push(`${path}.${f.name}: CMS has sub-fields but the schema is not an object`);
    }
  }
}
function listElement(s: z.ZodTypeAny): z.ZodTypeAny | null {
  let t: z.ZodTypeAny = s;
  for (let i = 0; i < 5; i++) {
    if (t instanceof z.ZodArray) return t.element as z.ZodTypeAny;
    const def = (t as unknown as { _def: Record<string, unknown> })._def;
    const inner = (def.innerType ?? def.schema) as z.ZodTypeAny | undefined;
    if (!inner) return null;
    t = inner;
  }
  return null;
}
function check(fields: Field[], shape: Record<string, z.ZodTypeAny>, path: string) {
  const problems: string[] = [];
  compare(fields, shape, path, problems);
  expect(problems).toEqual([]);
}

describe('CMS config', () => {
  it('is valid against the Sveltia CMS JSON schema', () => {
    const schema = JSON.parse(readFileSync('node_modules/@sveltia/cms/schema/sveltia-cms.json', 'utf8'));
    const ajv = new Ajv({ strict: false, allErrors: true, validateFormats: false });
    const validate = ajv.compile(schema);
    const valid = validate(config);
    expect(valid ? [] : validate.errors!.slice(0, 5).map((e) => `${e.instancePath} ${e.message}`)).toEqual([]);
    // Self-check: a misspelt key is caught.
    const typo = structuredClone(config);
    typo.collections[0].folderr = typo.collections[0].folder;
    expect(validate(typo)).toBe(false);
  });

  it('saves to main of the Linglot repository, with the Additions sign-in prepared', () => {
    expect(config.backend).toMatchObject({ name: 'github', repo: 'Linglotedu/linglot-website', branch: 'main' });
    const raw = readFileSync('public/admin/cms/config.yml', 'utf8');
    expect(raw).toMatch(/auth_type: additions/);
    expect(config.media_folder).toBe('src/assets/uploads');
  });

  it('points every folder collection at a folder that exists, and every file at a file that exists', () => {
    for (const c of collections) {
      if (c.folder) expect(existsSync(c.folder), c.folder).toBe(true);
      for (const f of c.files ?? []) expect(existsSync(f.file), f.file).toBe(true);
    }
    expect(collections.map((c) => c.name).sort()).toEqual(['faq', 'programmes', 'results', 'site', 'teachers']);
  });

  it('mirrors the programme, teacher, result and FAQ schemas field by field', () => {
    // Self-check: a field the schema does not know is reported.
    const p: string[] = [];
    compare([...byName('faq').fields!, { name: 'bogus', widget: 'string' }], faqSchema.shape, 'faq', p);
    expect(p).toEqual(['faq.bogus: not in the schema']);
    check(byName('programmes').fields!, schemas.programme.shape, 'programmes');
    check(byName('teachers').fields!, schemas.teacher.shape, 'teachers');
    check(byName('results').fields!, schemas.result.shape, 'results');
    check(byName('faq').fields!, faqSchema.shape, 'faq');
  });

  it('mirrors the settings and stats files', () => {
    const site = byName('site').files!;
    check(site.find((f) => f.name === 'settings')!.fields, settingsSchema.shape, 'settings');
    check(site.find((f) => f.name === 'stats')!.fields, statsSchema.shape, 'stats');
  });

  it('cannot save a result without the consent flag', () => {
    const consent = byName('results').fields!.find((f) => f.name === 'consent')!;
    expect(consent.widget).toBe('boolean');
    expect(consent.required).toBe(true);
    expect(consent.label).toBe('Đã có sự đồng ý của gia đình');
  });

  it('offers exactly the exam types, subjects and page ids the schema accepts', () => {
    const opts = (f: Field) => (f.options ?? []).map((o) => (typeof o === 'string' ? o : o.value)).sort();
    const field = (c: string, n: string) => byName(c).fields!.find((f) => f.name === n)!;
    expect(opts(field('results', 'exam'))).toEqual([...schemas.result.shape.exam.options].sort());
    expect(opts(field('programmes', 'subject'))).toEqual([...schemas.programme.shape.subject.options].sort());
    expect(opts(field('programmes', 'pageId'))).toEqual([...schemas.programme.shape.pageId.options].sort());
    expect(opts(field('faq', 'pages'))).toEqual([...(listElement(faqSchema.shape.pages) as unknown as { options: string[] }).options].sort());
  });

  it('writes YAML files for results and FAQ, and Markdown with front matter for programmes and teachers', () => {
    expect(byName('results')).toMatchObject({ extension: 'yaml', format: 'yaml' });
    expect(byName('faq')).toMatchObject({ extension: 'yaml', format: 'yaml' });
    expect(byName('programmes')).toMatchObject({ extension: 'md', format: 'frontmatter' });
    expect(byName('teachers')).toMatchObject({ extension: 'md', format: 'frontmatter' });
  });

  it('resizes uploaded images and caps their size', () => {
    const lib = config.media_libraries?.default?.config;
    expect(lib.max_file_size).toBeLessThanOrEqual(5 * 1024 * 1024);
    expect(lib.transformations.raster_image.width).toBe(1600);
  });

  it('is served by an admin page that loads the pinned CMS from this site, not a CDN', () => {
    const html = readFileSync('public/admin/cms/index.html', 'utf8');
    expect(html).toMatch(/<script src="\/admin\/cms\/sveltia-cms\.js"><\/script>/);
    expect(html).not.toMatch(/unpkg|jsdelivr|cdn\./i);
    expect(html).toMatch(/noindex/);
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(pkg.devDependencies['@sveltia/cms']).toMatch(/^\d+\.\d+\.\d+$/);
    expect(existsSync(join('scripts', 'copy-cms.mjs'))).toBe(true);
  });
});
