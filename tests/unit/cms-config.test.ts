/**
 * The editor (public/admin/cms, D-018, D-060) must fit the site: every form asks for exactly what the
 * site reads, insists on what the site needs, and can save every file there is. Then a save in the
 * editor is a save that deploys. tests/e2e/cms.spec.ts does the same in the editor itself.
 */
import Ajv from 'ajv';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'astro/zod';
import { EXAMS, problems } from '../../public/admin/cms/rules.js';
import { contentEntries } from '../../scripts/check-claims';
import { inEnglish, WORDS } from '../../scripts/cms-english';
import { MISSING } from '../../scripts/cms-vietnamese';
import { PAGE_SCHEMAS } from '../../src/content/pages';
import { faqSchema, quoteSchema, resultSchema, teacherSchema, totalsSchema } from '../../src/content/schemas';
import { SETTINGS_SCHEMAS } from '../../src/content/settings';
import { collections, config, entries, fieldsFor, formOf, forms, isRequired, isShown, optionValues, valuesOf, valuesOfEntry, type Data, type Field, type Side } from '../cms';

/** By folder: a page may have the name of a list ("teachers") or of a settings file ("contact"). */
const SCHEMAS: Record<string, Record<string, z.ZodType>> = {
  content: { results: resultSchema, teachers: teacherSchema, quotes: quoteSchema, faq: faqSchema },
  settings: { ...SETTINGS_SCHEMAS, totals: totalsSchema },
  pages: PAGE_SCHEMAS,
};
const schemaOf = (f: { name: string; path: string }) => SCHEMAS[f.path.split('/').at(-2)!][f.name];

interface Shape {
  properties?: Record<string, Shape>;
  required?: string[];
  items?: Shape;
  enum?: unknown[];
  pattern?: string;
}
/** What a schema reads from the file, before it turns it into the shape of the pages. */
const shapeOf = (s: z.ZodType) => z.toJSONSchema(s, { io: 'input', unrepresentable: 'any' }) as Shape;

/** Where a form and the site differ, for one language side. */
function differences(fields: Field[], shape: Shape, side: Side, path: string): string[] {
  const props = shape.properties ?? {};
  // "Sắp xếp lại" writes the order itself; there is no field for it.
  const missing = Object.keys(props).filter((k) => k !== 'order' && !fields.some((f) => f.name === k)).map((k) => `${path}.${k}: the site reads it, the form does not ask for it`);
  return missing.concat(
    fields.flatMap((f) => {
      const at = `${path}.${f.name}`;
      const s = props[f.name];
      if (!s) return [`${at}: the form asks for it, the site does not read it`];
      const out: string[] = [];
      // A number typed as text ("120") may be empty when its pattern says so.
      const mayBeEmpty = s.pattern !== undefined && new RegExp(s.pattern).test('');
      if (shape.required?.includes(f.name) && !mayBeEmpty && (!isRequired(f, side) || f.condition)) out.push(`${at}: the site needs it, the form does not insist`);
      const choices = s.enum ?? s.items?.enum;
      if (choices && JSON.stringify([...optionValues(f)].sort()) !== JSON.stringify([...choices].sort())) out.push(`${at}: other choices than the site knows`);
      if (f.fields) out.push(...differences(fieldsFor(f.fields, f.i18n ? side : 'vi'), f.widget === 'list' ? (s.items ?? {}) : s, side, at));
      return out;
    }),
  );
}

let validate: ReturnType<Ajv['compile']> | undefined;
/** What this version of Sveltia CMS would not accept in the settings. */
const schemaErrors = (settings: unknown): string[] => {
  validate ??= new Ajv({ strict: false, allErrors: true, validateFormats: false }).compile(JSON.parse(readFileSync('node_modules/@sveltia/cms/schema/sveltia-cms.json', 'utf8')));
  return validate(settings) ? [] : validate.errors!.slice(0, 5).map((e) => `${e.instancePath} ${e.message}`);
};

describe('the editor and the site', () => {
  it('the configuration is valid for this version of Sveltia CMS', () => {
    expect(schemaErrors(config)).toEqual([]);
    // Self-check: a misspelt key is caught.
    const typo = structuredClone(config);
    typo.collections[0].folderr = typo.collections[0].folder;
    expect(schemaErrors(typo)).not.toEqual([]);
  }, 30_000); // Compiling the schema is slow when the suite runs in parallel.

  it('the rules know the exams a result can have', () => {
    expect(EXAMS).toEqual(optionValues(formOf('results').fields.find((f) => f.name === 'exam')!));
  });

  it('there is one form for every content file, and one file or folder for every form', () => {
    const paths = forms.map((f) => f.path);
    expect(paths.filter((p) => !existsSync(p))).toEqual([]);
    expect(new Set(paths).size).toBe(paths.length);
    expect(entries().length).toBe(contentEntries().length);
  });

  it.each(forms)('"$name" asks for what the site reads, and insists on what it needs', (form) => {
    const shape = shapeOf(schemaOf(form));
    if (!form.i18n) return expect(differences(form.fields, shape, 'vi', form.name)).toEqual([]);
    for (const side of ['vi', 'en'] as const) expect(differences(fieldsFor(form.fields, side), shape.properties![side], side, `${form.name} ${side}`)).toEqual([]);
  });
  it('that comparison sees a field, a choice and a requirement that do not fit', () => {
    const shape = shapeOf(z.object({ a: z.string(), b: z.enum(['x', 'y']).optional(), c: z.string() }));
    const fields: Field[] = [{ name: 'a', required: false }, { name: 'b', options: ['x', 'z'], required: false }, { name: 'd' }];
    expect(differences(fields, shape, 'vi', 'f').map((d) => d.split(':')[0])).toEqual(['f.c', 'f.a', 'f.b', 'f.d']);
  });

  it('a result with only the fields the form insists on has everything its exam needs', () => {
    const { fields } = formOf('results');
    const sample: Data = { student: 'Trần Văn Bình', prize: 'Giải Nhì', overall: '7.0', level: 'B2 First', season: 10, name: 'Đỗ lớp 10 chuyên Toán', date: '12/2026', consent: true };
    for (const exam of optionValues(fields.find((f) => f.name === 'exam')!)) {
      const data: Data = { exam };
      for (const f of fields.filter((f) => f.name !== 'exam' && isRequired(f, 'vi') && isShown(f, data))) data[f.name] = sample[f.name];
      expect(resultSchema.safeParse(data).error?.issues ?? [], String(exam)).toEqual([]);
    }
  });

  it('a date the form lets through is a date for the site, or refused by the rules before the save', () => {
    const date = new RegExp(formOf('results').fields.find((f) => f.name === 'date')!.pattern![0]);
    const accepted = (d: string) => resultSchema.safeParse({ student: 'A', exam: 'IELTS', overall: '7.0', date: d, consent: true }).success;
    const refused = (d: string) => problems({ collection: 'results', slug: 'a', vi: { student: 'A', exam: 'IELTS', overall: '7.0', date: d, consent: true } }).length > 0;
    for (const good of ['2026', '8/2026', '08/2026', '8/8/2026', '29/2/2024', '31/10/2026']) expect([date.test(good), accepted(good)], good).toEqual([true, true]);
    for (const bad of ['26', '13/2026', '0/2026', '32/1/2026', '31/2/2026', '29/2/2026', 'tháng 8', '8/26', '2026/8/8/1']) expect(accepted(bad) || (date.test(bad) && !refused(bad)), bad).toBe(false);
  });

  it('a school year the form lets through is one for the site', () => {
    const year = new RegExp(formOf('totals').fields[0].fields!.find((f) => f.name === 'year')!.pattern![0]);
    const accepted = (y: string) => totalsSchema.safeParse({ maths: { year: y } }).success;
    for (const good of ['2026–2027', '2026-2027', '2026 - 2027']) expect([year.test(good), accepted(good)], good).toEqual([true, true]);
    for (const bad of ['', '2026', 'Năm học 2026–2027', '26–27', '2026–27']) expect([year.test(bad), accepted(bad)], bad).toEqual([false, false]);
  });
});

/** The settings without their words: what a form asks for and how it is stored. */
const WORD_KEYS = ['label', 'label_singular', 'label_localized', 'hint', 'hint_localized', 'description', 'summary', 'app_title', 'commit_messages'];
const wordless = (node: unknown, key = ''): unknown => {
  if (key === 'options') return (node as Field['options'])!.map((o) => (typeof o === 'object' ? o.value : o));
  if (key === 'pattern') return (node as [string, string])[0];
  if (Array.isArray(node)) return node.map((x) => wordless(x));
  if (!node || typeof node !== 'object') return node;
  return Object.fromEntries(Object.entries(node).filter(([k]) => !WORD_KEYS.includes(k)).map(([k, v]) => [k, wordless(v, k)]));
};

describe('the editor in English (config.en.yml, scripts/cms-english.ts)', () => {
  const english = inEnglish(config) as typeof config;

  it('asks for the same things and stores them the same way', () => {
    expect(wordless(english)).toEqual(wordless(config));
    // Self-check: the comparison sees a changed choice.
    const changed = structuredClone(english);
    changed.collections[0].fields.find((f: Field) => f.name === 'prize').options[0].value = 'Champion';
    expect(wordless(changed)).not.toEqual(wordless(config));
  });

  it('is valid for this version of Sveltia CMS', () => {
    expect(schemaErrors(english)).toEqual([]);
  }, 30_000);

  it('has English for every word, and no word list entry is left over', () => {
    expect(() => inEnglish({ label: 'Chưa có trong danh sách' })).toThrow('Chưa có trong danh sách');
    const used = JSON.stringify(config);
    expect(Object.keys(WORDS).filter((w) => !used.includes(JSON.stringify(w)))).toEqual([]);
  });

  it('explains each side of a form that has two languages', () => {
    const text = english.collections.find((c: { name?: string }) => c.name === 'quotes').fields.find((f: Field) => f.name === 'text');
    expect(text.hint_localized.vi).toMatch(/exact words/);
    expect(text.hint_localized.en).toMatch(/translation/);
  });
});

const present = entries();
const everyValue = present.flatMap((e) => valuesOfEntry(e).map((v) => ({ ...v, entry: `${e.form.name}/${e.slug}` })));

/** The words of Sveltia CMS itself, by key: "site_status.building". */
const wordsOf = (node: unknown, key = ''): [string, string][] =>
  typeof node === 'string' ? [[key, node]] : Object.entries(node as Data).flatMap(([k, v]) => wordsOf(v, key ? `${key}.${k}` : k));
const sveltia = (language: string) => new Map(wordsOf(JSON.parse(readFileSync(`node_modules/@sveltia/cms/locales/${language}.json`, 'utf8'))));

describe('the editor in Vietnamese (scripts/cms-vietnamese.ts)', () => {
  it('adds only words Sveltia CMS uses and has no Vietnamese for, with the same blanks to fill in', () => {
    const [english, vietnamese] = [sveltia('en-US'), sveltia('vi')];
    const blanks = (s = '') => (s.match(/\{\$\w+/g) ?? []).sort();
    const added = wordsOf(MISSING);
    expect(added.filter(([k]) => !english.has(k)).map(([k]) => `${k}: gone, take it out`)).toEqual([]);
    expect(added.filter(([k]) => vietnamese.has(k)).map(([k]) => `${k}: Sveltia has its own now, take it out`)).toEqual([]);
    expect(added.filter(([k, s]) => blanks(s).join() !== blanks(english.get(k)).join()).map(([k]) => k)).toEqual([]);
  });
});

describe('the editor can save every file there is', () => {
  it('a file in two languages has both halves: without "en:" the editor turns its English side off', () => {
    expect(present.filter((e) => e.form.i18n !== (e.en !== undefined)).map((e) => e.path)).toEqual([]);
  });

  it('no field the editor insists on is empty', () => {
    const empty = everyValue.filter(({ field, side, value, data }) => isRequired(field, side) && isShown(field, data) && field.widget !== 'boolean' && (value === undefined || value === null || value === ''));
    expect(empty.map((v) => `${v.entry} ${v.side}.${v.path}`)).toEqual([]);
  });

  it('every text fits the length its field allows, and every list the number of items', () => {
    const long = everyValue.filter(({ field, value }) =>
      Array.isArray(value)
        ? value.length < (field.min ?? 0) || value.length > (field.max ?? Infinity) || value.some((x) => typeof x === 'string' && x.length > (field.field?.maxlength ?? Infinity))
        : typeof value === 'string' && value.length > (field.maxlength ?? Infinity),
    );
    expect(long.map((v) => `${v.entry} ${v.side}.${v.path}: ${Array.isArray(v.value) ? v.value.length : (v.value as string).length} of ${v.field.maxlength ?? v.field.max}`)).toEqual([]);
  });

  it('an entry still works with any of its optional fields emptied: the editor leaves an empty field out', () => {
    expect(config.output?.omit_empty_optional_fields).toBe(true);
    const without = (data: Data, path: string[]): Data => {
      const [k, ...rest] = path;
      if (!rest.length) return Object.fromEntries(Object.entries(data).filter(([x]) => x !== k));
      const v = data[k];
      return { ...data, [k]: Array.isArray(v) ? v.map((x) => without(x, rest)) : without(v as Data, rest) };
    };
    const broken = present.flatMap((e) => {
      const optional = (side: Side) => [...valuesOf(e.form.fields, side === 'vi' ? e.vi : e.en, side)].filter((v) => v.value !== undefined && !isRequired(v.field, side)).map((v) => v.path.split('.'));
      const schema = schemaOf(e.form);
      const saves = e.form.i18n
        ? [...optional('vi').map((p) => [p, { vi: without(e.vi, p), en: e.en }]), ...optional('en').map((p) => [p, { vi: e.vi, en: without(e.en!, p) }])]
        : optional('vi').map((p) => [p, without(e.vi, p)]);
      return saves.filter(([, data]) => !schema.safeParse(data).success).map(([p]) => `${e.path}: ${(p as string[]).join('.')}`);
    });
    expect(broken).toEqual([]);
  });
});

describe('how the editor is set up', () => {
  it('saves to main of the Linglot repository and signs in with GitHub through this site', () => {
    expect(config.backend).toMatchObject({ name: 'github', repo: 'Linglotedu/linglot-website', branch: 'main' });
    // The GitHub button opens worker/cms-auth.ts (D-055), not api.netlify.com.
    expect(config.backend).toMatchObject({ base_url: 'https://linglot.vn/api/cms-auth', auth_endpoint: 'auth' });
  });

  it('shows Vietnamese and English side by side, with only the Vietnamese insisted on where a page can do without English', () => {
    expect(config.i18n).toMatchObject({ structure: 'single_file', locales: ['vi', 'en'], default_locale: 'vi' });
  });

  it('gives every label and hint of an English field in English too', () => {
    const untranslated = (fields: Field[], path: string): string[] =>
      fields.filter((f) => f.i18n).flatMap((f) => [
        ...(['label', 'hint'] as const).filter((k) => f[k] && !(f[`${k}_localized`] as Data | undefined)?.en).map((k) => `${path}.${f.name}: ${k}`),
        // "Thêm khóa học", on both sides: the button's verb is in the language of the editor, so its noun is too.
        ...('label_singular_localized' in f ? [`${path}.${f.name}: a noun of its own on the English side`] : []),
        ...untranslated(f.fields ?? [], `${path}.${f.name}`),
      ]);
    expect(forms.filter((f) => f.i18n).flatMap((f) => untranslated(f.fields, f.name))).toEqual([]);
  });

  it('a result and a parent\'s words cannot be saved until someone says the family has agreed', () => {
    for (const name of ['results', 'quotes']) {
      const consent = formOf(name).fields.find((f) => f.name === 'consent')!;
      // One choice and no default: a switch would save "no" for someone who overlooked it.
      expect([consent.widget, optionValues(consent), isRequired(consent, 'vi'), consent.default], name).toEqual(['select', [true], true, undefined]);
    }
  });

  it('offers no machine writing, stock photo or template, and keeps the address of an entry (D-060)', () => {
    expect(config.editor).toEqual({ preview: false, assistant: false });
    expect([config.media_libraries.stock_assets, config.media_libraries.image_creation]).toEqual([false, false]);
    for (const c of collections.filter((c) => c.folder)) expect([(c.slug as Data).editable, c.duplicate], c.name).toEqual([false, false]);
  });

  it('puts uploads where the build finds them, as raster images of a sensible size (SEC2-1, FE5-1)', () => {
    // Astro resolves a photo relative to its content file: "~/…" has no alias, "/…" is a missing URL.
    const teachers = collections.find((c) => c.name === 'teachers')!;
    expect(teachers).toMatchObject({ media_folder: '/src/assets/uploads', public_folder: '../../assets/uploads' });
    const images = forms.flatMap((f) => f.fields.filter((x) => x.widget === 'image').map((x) => [f.name, x.accept, x.choose_url]));
    expect(images).toEqual([['teachers', 'image/jpeg,image/png,image/webp,image/avif', false]]);
    const lib = config.media_libraries.default.config;
    // Only the folder of the collection: another one would write a path the build cannot read.
    expect(lib.folders).toEqual(['collection']);
    expect(lib.max_file_size).toBeLessThanOrEqual(5 * 1024 * 1024);
    expect(lib.transformations.raster_image.width).toBe(1600);
  });

  it('is served by a page that loads the pinned editor, the checks and the small stylesheet from this site', () => {
    const html = readFileSync('public/admin/cms/index.html', 'utf8');
    const at = ['/admin/cms/editor.css', 'src="/admin/cms/language.js"', 'src="/admin/cms/sveltia-cms.js"', 'type="module" src="/admin/cms/checks.js"'].map((x) => html.indexOf(x));
    // language.js says which settings to load, so it comes before the editor; checks.js registers with it, so after.
    expect(at.every((x) => x > 0) && at[1] < at[2] && at[2] < at[3]).toBe(true);
    expect(html).not.toMatch(/unpkg|jsdelivr|cdn\./i);
    expect(html).toMatch(/noindex/);
    expect(JSON.parse(readFileSync('package.json', 'utf8')).devDependencies['@sveltia/cms']).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
