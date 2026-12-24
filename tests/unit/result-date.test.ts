/**
 * Dates of results as a person types them in the CMS, "12/2026" or "21/11/2026", and the "2026-12" the
 * pages sort and group by (D-060). A file from before has "2026-08-08", which Astro's own YAML parser
 * reads as a Date (D-036); the schema gives the same text for all of them.
 */
import { parseYaml } from '@astrojs/internal-helpers/yaml';
import { describe, expect, it } from 'vitest';
import { resultSchema } from '../../src/content/schemas';

const read = (date: string) => resultSchema.safeParse(parseYaml(`student: Nguyễn Minh Anh\nexam: IELTS\noverall: '7.5'\ndate: ${date}\nconsent: true\n`));

describe('the date of a result', () => {
  it.each([
    ['12/2026', '2026-12'],
    ['8/2026', '2026-08'],
    ['21/11/2026', '2026-11-21'],
    ['5/3/2026', '2026-03-05'],
    ["' 21 / 11 / 2026 '", '2026-11-21'],
    ['21-11-2026', '2026-11-21'],
    ['21.11.2026', '2026-11-21'],
    ['2026', '2026'],
    ["'2026'", '2026'],
    ['2026-08', '2026-08'],
    ['2026-08-08', '2026-08-08'],
    ["'2026-08-08'", '2026-08-08'],
  ])('%s is %s', (typed, date) => {
    expect(read(typed).data?.date).toBe(date);
  });

  it.each(['13/2026', '31/2/2026', '0/2026', '32/1/2026', '2026-13', "'2026-00-10'", "'2026-02-32'", 'soon', '12/26', "''"])('%s is no date', (typed) => {
    expect(read(typed).success).toBe(false);
  });
});
