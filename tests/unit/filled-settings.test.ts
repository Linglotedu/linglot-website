/**
 * tests/fixtures/site.filled.yaml is site.yaml with every owner fact filled in (invented values).
 * `npm run verify:filled` runs the whole gate on it (D-035), so it must stay complete: a field the
 * CMS offers in "Liên hệ, công ty, học phí" with no value here would not be rehearsed.
 */
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { settingsSchema } from '../../src/content/schemas';

interface Field {
  name: string;
  widget?: string;
  fields?: Field[];
}

const config = parse(readFileSync('public/admin/cms/config.yml', 'utf8'));
const settingsFields: Field[] = config.collections.find((c: { name: string }) => c.name === 'site').files.find((f: { name: string }) => f.name === 'settings').fields;
const raw = parse(readFileSync('tests/fixtures/site.filled.yaml', 'utf8'));

/** Paths of CMS fields that have no value in `data`. Booleans count as filled either way. */
function unfilled(fields: Field[], data: unknown, path: string, out: string[]) {
  const obj = (data ?? {}) as Record<string, unknown>;
  for (const f of fields) {
    const v = obj[f.name];
    const p = `${path}${f.name}`;
    if (f.widget === 'boolean') {
      if (typeof v !== 'boolean') out.push(p);
      continue;
    }
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)) {
      out.push(p);
      continue;
    }
    if (f.fields) for (const item of Array.isArray(v) ? v : [v]) unfilled(f.fields, item, `${p}.`, out);
  }
}

describe('the filled settings fixture (D-035)', () => {
  it('passes the settings schema', () => {
    expect(settingsSchema.safeParse(raw).error?.issues ?? []).toEqual([]);
  });

  it('fills every field the CMS offers, in Vietnamese and English', () => {
    const out: string[] = [];
    unfilled(settingsFields, raw, '', out);
    expect(out).toEqual([]);
  });

  it('uses an invented email address (the fixture is public on GitHub)', () => {
    expect(raw.email).toMatch(/@example\.com$/);
  });
});
