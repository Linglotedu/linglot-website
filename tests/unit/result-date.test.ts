/**
 * A result saved by the CMS has `date: 2026-08-08` without quotes. Astro reads result files with its
 * own YAML parser, which turns that into a Date; the schema must still give the "2026-08-08" text
 * every page uses, or the next deploy stops on a content save (D-036).
 */
import { readFileSync } from 'node:fs';
import { parseYaml } from '@astrojs/internal-helpers/yaml';
import { stringify } from 'yaml';
import { describe, expect, it } from 'vitest';
import { resultSchema } from '../../src/content/schemas';

const file = (date: string) =>
  `student: Nguyễn Minh Anh\nexam: ielts\nlabel:\n  vi: IELTS 7.5\noverall: "7.5"\ndate: ${date}\nconsent: true\n`;

describe('result dates as the CMS writes them', () => {
  it('Astro reads an unquoted full date as a Date: the case this guards', () => {
    expect((parseYaml(file('2026-08-08')) as { date: unknown }).date).toBeInstanceOf(Date);
  });

  it('accepts an unquoted full date and gives back the same YYYY-MM-DD text', () => {
    const r = resultSchema.parse(parseYaml(file('2026-08-08')));
    expect(r.date).toBe('2026-08-08');
  });

  it('gives the same text for quoted and unquoted dates of every allowed form', () => {
    for (const d of ['2026', '2026-08', '2026-08-08', '2025-12-31']) {
      expect(resultSchema.parse(parseYaml(file(`"${d}"`))).date, d).toBe(d);
      expect(resultSchema.parse(parseYaml(file(d))).date, `${d} unquoted`).toBe(d);
    }
  });

  it('the CMS output for a full date is unquoted, and it still passes the schema', () => {
    // Sveltia writes YAML with the `yaml` package; a YYYY-MM-DD text needs no quotes there.
    const saved = stringify({ student: 'A', exam: 'ielts', label: { vi: 'IELTS 7.5' }, date: '2026-08-08', consent: true });
    expect(saved).toContain('date: 2026-08-08\n');
    expect(resultSchema.parse(parseYaml(saved)).date).toBe('2026-08-08');
  });

  it('still refuses a month or day that does not exist', () => {
    for (const d of ['2026-13', '"2026-00-10"', '"2026-02-32"', 'soon']) expect(resultSchema.safeParse(parseYaml(file(d))).success, d).toBe(false);
  });
});
