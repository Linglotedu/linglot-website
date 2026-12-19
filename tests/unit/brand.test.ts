/**
 * The logo files in src/assets/brand/ (docs/brand.md): every variant exists, is a vector with a
 * viewBox, uses only the colours its tone allows, and the mark is the same drawing in each.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'src/assets/brand';
const read = (f: string) => readFileSync(join(DIR, f), 'utf8');
const fills = (svg: string) => new Set([...svg.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)].map((m) => m[1].toUpperCase()));

const BLUE = '#034090';
const AMBER = '#FBA82E';
const AMBER_DARK = '#9A5B00';
const WHITE = '#FFFFFF';

const variants: Array<[string, string[]]> = [
  ['linglot-mark.svg', [BLUE, AMBER]],
  ['linglot-mark-white.svg', [WHITE, AMBER]],
  ['linglot-lockup-horizontal.svg', [BLUE, AMBER, AMBER_DARK]],
  ['linglot-lockup-stacked.svg', [BLUE, AMBER, AMBER_DARK]],
  ['linglot-lockup-horizontal-blue.svg', [BLUE]],
  ['linglot-lockup-horizontal-white.svg', [WHITE, AMBER]],
];

describe('logo variants', () => {
  it.each(variants)('%s uses exactly its tone colours', (file, colours) => {
    const svg = read(file);
    expect(svg).toMatch(/^<svg[^>]*viewBox="[-\d. ]+"/);
    expect(svg).toMatch(/aria-label="Linglot Academy"/);
    expect([...fills(svg)].sort()).toEqual([...colours].sort());
    expect(svg).not.toMatch(/<text|<image|gradient|filter=|font-family/i);
  });

  it('draws the same two bubbles in every variant', () => {
    const shapes = (svg: string) => [...svg.matchAll(/<path[^>]*d="([^"]+)"/g)].map((m) => m[1]).slice(0, 2);
    const mark = shapes(read('linglot-mark.svg'));
    expect(mark).toHaveLength(2);
    for (const [file] of variants) expect(shapes(read(file)), file).toEqual(mark);
  });

  it('keeps amber text off light backgrounds: ACADEMY is amber-dark in the colour lockups', () => {
    for (const file of ['linglot-lockup-horizontal.svg', 'linglot-lockup-stacked.svg']) {
      const paths = [...read(file).matchAll(/<path[^>]*fill="(#[0-9A-Fa-f]{6})"/g)].map((m) => m[1].toUpperCase());
      // mark blue, mark amber, "Linglot" blue, "ACADEMY" amber-dark
      expect(paths, file).toEqual([BLUE, AMBER, BLUE, AMBER_DARK]);
    }
  });

  it('serves the same favicon drawing as the mark', () => {
    const fav = readFileSync('public/favicon.svg', 'utf8');
    const d = [...read('linglot-mark.svg').matchAll(/d="([^"]+)"/g)].map((m) => m[1]);
    for (const path of d) expect(fav).toContain(path);
  });
});
