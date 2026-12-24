/**
 * The editor's forms (public/admin/cms/config.yml), one per kind of entry or single file, for the tests
 * that compare them with the content and with what the site reads.
 */
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { contentEntries } from '../scripts/check-claims.ts';

export type Side = 'vi' | 'en';
export interface Field {
  name: string;
  widget?: string;
  i18n?: boolean;
  /** Left out: required. [vi]: only in Vietnamese. */
  required?: boolean | Side[];
  fields?: Field[];
  field?: Field;
  options?: Array<string | { label: string; value: unknown }>;
  condition?: { field: string; eq?: unknown; in?: unknown[]; empty?: boolean };
  pattern?: [string, string];
  maxlength?: number;
  min?: number;
  max?: number;
  [k: string]: unknown;
}
export interface Form {
  /** The collection, or the file for a form of one file: "results", "home". */
  name: string;
  /** The folder of a collection, or the file. */
  path: string;
  /** Two languages side by side: the file has a `vi:` and an `en:` half. */
  i18n: boolean;
  fields: Field[];
}

interface Holder {
  name: string;
  file?: string;
  folder?: string;
  i18n?: boolean;
  fields?: Field[];
  field_groups?: Array<{ name: string; fields: Field[] }>;
  files?: Holder[];
  [k: string]: unknown;
}

export const config = parse(readFileSync('public/admin/cms/config.yml', 'utf8'));
export const collections: Holder[] = config.collections.filter((c: Partial<Holder>) => c.name);

export const forms: Form[] = collections
  .flatMap((c) => c.files ?? [c])
  .map((f) => ({ name: f.name, path: (f.file ?? f.folder)!, i18n: !!f.i18n, fields: f.fields ?? f.field_groups!.flatMap((g) => g.fields) }));
export const formOf = (name: string) => forms.find((f) => f.name === name)!;

/** The fields shown for one language: the English side has only the ones marked i18n. */
export const fieldsFor = (fields: Field[], side: Side) => (side === 'en' ? fields.filter((f) => f.i18n) : fields);
export const isRequired = (f: Field, side: Side) => (Array.isArray(f.required) ? f.required.includes(side) : f.required !== false);
export const optionValues = (f: Field) => (f.options ?? []).map((o) => (typeof o === 'object' ? o.value : o));
/** Whether a field is on screen, and so saved, for these values. */
export function isShown({ condition: c }: Field, data: Record<string, unknown>): boolean {
  const value = c && data[c.field];
  return !c || (c.in ? c.in.includes(value) : 'empty' in c ? !value === c.empty : value === c.eq);
}

export type Data = Record<string, unknown>;
export interface Value {
  side: Side;
  /** "goals.english"; the items of a list share the path of the list. */
  path: string;
  field: Field;
  value: unknown;
  /** The group or list item the value sits in. */
  data: Data;
}

/** Every value of an entry with its field, on one side; also the fields it leaves empty. */
export function* valuesOf(fields: Field[], data: Data | undefined, side: Side, path = ''): Generator<Value> {
  for (const field of fieldsFor(fields, side)) {
    const value = data?.[field.name];
    yield { side, path: `${path}${field.name}`, field, value, data: data ?? {} };
    if (!field.fields || !value) continue;
    for (const v of Array.isArray(value) ? value : [value]) yield* valuesOf(field.fields, v as Data, side, `${path}${field.name}.`);
  }
}

export interface Entry {
  form: Form;
  slug: string;
  path: string;
  vi: Data;
  en?: Data;
}
/** Every content file with its form. */
export const entries = (): Entry[] =>
  contentEntries().flatMap((e) => {
    const path = e.path.replaceAll('\\', '/');
    const form = forms.find((f) => path === f.path || path.startsWith(`${f.path}/`));
    return form ? [{ form, slug: e.slug, path, vi: e.vi as Data, en: e.en as Data | undefined }] : [];
  });
export const valuesOfEntry = (e: Entry): Value[] => [...valuesOf(e.form.fields, e.vi, 'vi'), ...(e.form.i18n ? valuesOf(e.form.fields, e.en, 'en') : [])];

/** What a person typed freely: not a choice from a list, nor a date, a link or a number with a fixed form. */
export const isTyped = ({ field }: Value) => ['string', 'text', 'list', undefined].includes(field.widget) && !field.options && !field.pattern && !field.fields;
/** The typed texts of one value, line by line. */
export const linesOf = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [value]).filter((x) => typeof x === 'string').flatMap((x) => x.split('\n')).map((x) => x.trim()).filter(Boolean);
