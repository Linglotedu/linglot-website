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
import { readdirSync } from 'node:fs';
import { faqSchema, makeSchemas, quoteSchema, settingsSchema, statsSchema } from '../../src/content/schemas';
import { lessonFacts } from '../../src/lib/lesson';
import { companyParts, founderOf, inPersonPlace, mapsHref, replierOf } from '../../src/lib/identity';
import { loadSettings } from '../settings';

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
  }, 30_000); // Compiling the CMS schema is slow when the suite runs in parallel.

  it('saves to main of the Linglot repository, signs in with GitHub through this site, Additions prepared', () => {
    expect(config.backend).toMatchObject({ name: 'github', repo: 'Linglotedu/linglot-website', branch: 'main' });
    // The GitHub button opens worker/cms-auth.ts (D-055), not api.netlify.com.
    expect(config.backend).toMatchObject({ base_url: 'https://linglot.vn/api/cms-auth', auth_endpoint: 'auth' });
    expect(config.backend.auth_type).toBeUndefined();
    const raw = readFileSync('public/admin/cms/config.yml', 'utf8');
    expect(raw).toMatch(/# auth_type: additions/);
    expect(config.media_folder).toBe('src/assets/uploads');
  });

  it('saves uploads where the build can resolve them, from every field that can take an image (FE5-1, CONTENT-5-5)', () => {
    // Sveltia writes public_folder into the Markdown and image fields. Astro resolves a path relative
    // to the content file; "~/..." has no alias and "/..." is left as a plain, missing URL. So every
    // collection with an image or Markdown field sets the pair relative to src/content/<collection>/.
    const takesImage = (fs: Field[] | undefined): boolean =>
      (fs ?? []).some((f) => f.widget === 'image' || f.widget === 'markdown' || takesImage(f.fields) || takesImage(f.field ? [f.field] : undefined));
    expect(String(config.public_folder ?? '')).not.toMatch(/^~/);
    for (const c of collections) {
      const fields = [...(c.fields ?? []), ...(c.files ?? []).flatMap((f) => f.fields)];
      if (!takesImage(fields)) continue;
      expect(c.folder, c.name).toMatch(/^src\/content\/[^/]+$/);
      expect(c.media_folder, c.name).toBe('/src/assets/uploads');
      expect(c.public_folder, c.name).toBe('../../assets/uploads');
    }
    // A programme's introduction is the page hero's lead: text only, no image button.
    const body = byName('programmes').fields!.find((f) => f.name === 'body')!;
    expect(body.editor_components, 'programmes.body').toEqual([]);
  });

  it('a result date has a real month and day, in the schema and in the CMS (FE5-4)', () => {
    const field = byName('results').fields!.find((f) => f.name === 'date')!;
    const cms = new RegExp((field.pattern as string[])[0]);
    const dateOk = (d: string) => schemas.result.shape.date.safeParse(d).success;
    for (const ok of ['2026', '2026-01', '2026-12', '2026-08-08', '2026-02-29', '2026-10-31']) {
      expect(dateOk(ok), ok).toBe(true);
      expect(cms.test(ok), ok).toBe(true);
    }
    for (const bad of ['2026-13', '2026-00', '2026-00-10', '2026-12-32', '2026-12-00', '2026-1', '26']) {
      expect(dateOk(bad), bad).toBe(false);
      expect(cms.test(bad), bad).toBe(false);
    }
  });

  it('a figure in the stats strip has a year or a school year, in the schema and in the CMS (D-058)', () => {
    const items = byName('site').files!.find((f) => f.name === 'stats')!.fields[0].fields!;
    const cms = new RegExp((items.find((f) => f.name === 'period')!.pattern as string[])[0]);
    const period = (p: string) => statsSchema.safeParse({ items: [{ value: '12', label: { vi: 'x' }, period: p, subject: 'maths' }] });
    for (const [typed, shown] of [['2026', '2026'], ['2026–2027', '2026–2027'], ['2026-2027', '2026–2027'], ['2026 - 2027', '2026–2027']]) {
      expect(cms.test(typed), typed).toBe(true);
      expect(period(typed).data?.items[0].period, typed).toBe(shown);
    }
    for (const bad of ['', 'Năm học 2026–2027', '26–27', '2026–27', '12/2026']) {
      expect(cms.test(bad), bad).toBe(false);
      expect(period(bad).success, bad).toBe(false);
    }
  });

  it('points every folder collection at a folder that exists, and every file at a file that exists', () => {
    for (const c of collections) {
      if (c.folder) expect(existsSync(c.folder), c.folder).toBe(true);
      for (const f of c.files ?? []) expect(existsSync(f.file), f.file).toBe(true);
    }
    expect(collections.map((c) => c.name).sort()).toEqual(['faq', 'programmes', 'quotes', 'results', 'site', 'teachers']);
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
    check(byName('quotes').fields!, quoteSchema.shape, 'quotes');
    // Without consent a quote cannot be saved (the repository is public).
    expect(byName('quotes').fields!.find((f) => f.name === 'consent')).toMatchObject({ widget: 'boolean', required: true });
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

/** Every way of leaving out one optional field (Sveltia's omit_empty_optional_fields), recursively. */
const VI_FIRST = 'Viết tiếng Việt trước khi viết tiếng Anh';

function* omissions(data: unknown, fields: Field[], path = ''): Generator<{ path: string; data: unknown }> {
  if (!data || typeof data !== 'object') return;
  const obj = data as Record<string, unknown>;
  for (const f of fields) {
    if (!(f.name in obj)) continue;
    if (f.required === false) {
      const copy = structuredClone(obj);
      delete copy[f.name];
      yield { path: `${path}${f.name}`, data: copy };
    }
    const v = obj[f.name];
    if (f.fields && v && typeof v === 'object') {
      const items = Array.isArray(v) ? v : [v];
      for (let i = 0; i < items.length; i++) {
        for (const o of omissions(items[i], f.fields, `${path}${f.name}${Array.isArray(v) ? `[${i}]` : ''}.`)) {
          const copy = structuredClone(obj);
          if (Array.isArray(v)) (copy[f.name] as unknown[])[i] = o.data;
          else copy[f.name] = o.data;
          yield { path: o.path, data: copy };
        }
      }
    }
  }
}

function frontmatter(text: string): unknown {
  return parse(text.match(/^---\r?\n([\s\S]*?)\r?\n---/)![1]);
}

describe('saving from the CMS with empty optional fields left out', () => {
  const cases: Array<[string, z.ZodTypeAny, (f: string) => unknown]> = [
    ['results', schemas.result, (f) => parse(readFileSync(f, 'utf8'))],
    ['faq', faqSchema, (f) => parse(readFileSync(f, 'utf8'))],
    ['teachers', schemas.teacher, (f) => frontmatter(readFileSync(f, 'utf8'))],
    ['programmes', schemas.programme, (f) => frontmatter(readFileSync(f, 'utf8'))],
  ];
  for (const [name, schema, load] of cases) {
    it(`${name}: every entry still passes the schema with any one optional field left out`, () => {
      const c = byName(name);
      const bad: string[] = [];
      for (const file of readdirSync(c.folder!).filter((f) => f.endsWith(`.${c.extension}`))) {
        const data = load(join(c.folder!, file));
        for (const o of omissions(data, c.fields!)) {
          const r = schema.safeParse(o.data);
          // Clearing the Vietnamese text while the English one stays is refused on purpose (vi first),
          // and the CMS shows that message; a filled text is never left out by a save (CONTENT-2-1).
          if (!r.success && !r.error.issues.every((i) => i.message === VI_FIRST)) bad.push(`${file}: ${o.path}`);
        }
      }
      expect(bad).toEqual([]);
    });
  }

  it('settings and stats: still valid with any one optional field left out', () => {
    const site = byName('site').files!;
    const bad: string[] = [];
    for (const [fname, schema] of [['settings', settingsSchema], ['stats', statsSchema]] as const) {
      const f = site.find((x) => x.name === fname)!;
      for (const o of omissions(parse(readFileSync(f.file, 'utf8')), f.fields)) {
        const r = schema.safeParse(o.data);
        if (!r.success && !r.error.issues.every((i) => i.message === VI_FIRST)) bad.push(`${fname}: ${o.path}`);
      }
    }
    expect(bad).toEqual([]);
  });

  // What the CMS writes on a save: every optional field that is empty ("", [], {}) is left out.
  function dropEmpty(data: unknown, fields: Field[]): unknown {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return data;
    const out: Record<string, unknown> = { ...(data as Record<string, unknown>) };
    for (const f of fields) {
      if (!(f.name in out)) continue;
      let v = out[f.name];
      if (f.fields && v && typeof v === 'object') v = Array.isArray(v) ? v.map((x) => dropEmpty(x, f.fields!)) : dropEmpty(v, f.fields);
      out[f.name] = v;
      const empty = v === '' || (Array.isArray(v) && !v.length) || (v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
      if (f.required === false && empty) delete out[f.name];
    }
    return out;
  }

  it('settings: the page helpers work on what a CMS save leaves, raw or through the schema (code-2-T1)', () => {
    // The dist checks in `npm run verify` call these helpers on site.yaml; an ordinary save in the
    // CMS ("Liên hệ, công ty, học phí") must never make them throw and stop the deploy.
    const f = byName('site').files!.find((x) => x.name === 'settings')!;
    const raw = parse(readFileSync(f.file, 'utf8'));
    const variants = [...omissions(raw, f.fields), { path: 'all empty fields', data: dropEmpty(raw, f.fields) }];
    const bad: string[] = [];
    for (const o of variants) {
      // Leaving out a Vietnamese text whose English one is filled is refused on purpose (vi first):
      // the CMS shows the message and never saves it, so there is no page to build (D-035).
      const parsed = settingsSchema.safeParse(o.data);
      if (!parsed.success && parsed.error.issues.every((i) => i.message === VI_FIRST)) continue;
      for (const [how, data] of [['raw', o.data], ['schema', settingsSchema.parse(o.data)]] as const) {
        try {
          for (const lang of ['vi', 'en'] as const) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const s = data as any;
            lessonFacts(s, lang); founderOf(s, lang); replierOf(s, lang); companyParts(s, lang); inPersonPlace(s, lang); mapsHref(s);
          }
        } catch (e) {
          bad.push(`${how} without ${o.path}: ${(e as Error).message}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('the dist checks read the settings through the schema, as the site does', () => {
    expect(loadSettings()).toEqual(settingsSchema.parse(parse(readFileSync('src/content/settings/site.yaml', 'utf8'))));
    for (const t of readdirSync('tests/dist')) {
      const src = readFileSync(join('tests/dist', t), 'utf8');
      expect(src, t).not.toMatch(/parse\(readFileSync\(['"]src\/content\/settings\/site\.yaml/);
    }
  });

  it('a teacher saved with only a name and the draft switch is valid', () => {
    expect(schemas.teacher.safeParse({ name: 'Nguyễn Văn A', order: 10, draft: true }).success).toBe(true);
  });

  it('turns empty optional fields off in the CMS output', () => {
    expect(config.output?.omit_empty_optional_fields).toBe(true);
  });
});

describe('the CMS can save every current entry as it is (final review C2)', () => {
  /** Fields Sveltia treats as required (no `required: false`) that hold an empty string or nothing. */
  function emptyRequired(data: unknown, fields: Field[], path: string, out: string[]) {
    if (!data || typeof data !== 'object') return;
    const obj = data as Record<string, unknown>;
    for (const f of fields) {
      if (f.name === 'body') continue;
      const v = obj[f.name];
      const missing = v === undefined || v === null || v === '';
      if (f.required !== false && missing && f.widget !== 'boolean') out.push(`${path}.${f.name}`);
      if (f.fields && v && typeof v === 'object') {
        for (const [i, item] of (Array.isArray(v) ? v : [v]).entries()) emptyRequired(item, f.fields, `${path}.${f.name}${Array.isArray(v) ? `[${i}]` : ''}`, out);
      }
    }
  }
  it('no entry has an empty value in a field the CMS requires', () => {
    const bad: string[] = [];
    for (const c of collections) {
      if (c.folder && c.fields) {
        for (const file of readdirSync(c.folder).filter((f) => f.endsWith(`.${c.extension}`))) {
          const text = readFileSync(join(c.folder, file), 'utf8');
          emptyRequired(c.format === 'frontmatter' ? frontmatter(text) : parse(text), c.fields, file, bad);
        }
      }
      for (const f of c.files ?? []) emptyRequired(parse(readFileSync(f.file, 'utf8')), f.fields, f.name, bad);
    }
    expect(bad).toEqual([]);
  });
});
