import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const tokensCss = readFileSync('src/styles/tokens.css', 'utf8');

/** Reads `--name: #hex;` from tokens.css. */
function token(name: string): string {
  const m = tokensCss.match(new RegExp(`--${name}\\s*:\\s*(#[0-9a-fA-F]{3,8})\\s*;`));
  if (!m) throw new Error(`token --${name} not found as a hex colour`);
  return m[1];
}

function rgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3 || h.length === 4) h = [...h.slice(0, 3)].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

/** WCAG 2.x relative luminance. */
function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** HSL hue in degrees, or null for greys. */
function hue(hex: string): number | null {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d < 0.02) return null;
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

const WHITE = '#ffffff';

describe('colour tokens', () => {
  it('keeps the brand values from the spec', () => {
    expect(token('blue').toUpperCase()).toBe('#034090');
    expect(token('amber').toUpperCase()).toBe('#FBA82E');
    expect(token('amber-dark').toUpperCase()).toBe('#9A5B00');
    expect(token('ink').toUpperCase()).toBe('#14213D');
    expect(token('paper').toUpperCase()).toBe('#FFF7E8');
    expect(token('blue-tint').toUpperCase()).toBe('#E7EEF9');
    expect(token('teal').toUpperCase()).toBe('#0F6E6E');
  });

  it('meets the contrast ratios', () => {
    expect(contrast(token('ink'), token('paper'))).toBeGreaterThanOrEqual(7);
    expect(contrast(token('blue'), WHITE)).toBeGreaterThanOrEqual(7);
    expect(contrast(WHITE, token('blue'))).toBeGreaterThanOrEqual(7);
    expect(contrast(token('amber-dark'), WHITE)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('teal'), WHITE)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps secondary text and tinted pairs at AA', () => {
    for (const bg of [WHITE, token('paper'), token('blue-tint')]) {
      expect(contrast(token('ink-soft'), bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token('blue'), bg)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(token('teal'), token('teal-tint'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('amber-dark'), token('paper'))).toBeGreaterThanOrEqual(4.5);
    // Input and chip borders are the only boundary of a control (WCAG 1.4.11: ≥ 3:1).
    expect(contrast(token('line-strong'), WHITE)).toBeGreaterThanOrEqual(3);
    expect(contrast(token('line-strong'), token('paper'))).toBeGreaterThanOrEqual(3);
    // Ink text on an amber fill (achievement chips, the highlighter).
    expect(contrast(token('ink'), token('amber'))).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps text on the Linglot Blue surface (footer band) at AA, amber included for the logo', () => {
    expect(contrast(token('on-blue'), token('blue'))).toBeGreaterThanOrEqual(7);
    expect(contrast(token('on-blue-soft'), token('blue'))).toBeGreaterThanOrEqual(4.5);
    // "ACADEMY" and the second bubble of the reversed logo are amber on blue.
    expect(contrast(token('amber'), token('blue'))).toBeGreaterThanOrEqual(4.5);
  });

  it('never uses amber as text on light surfaces (it fails contrast)', () => {
    expect(contrast(token('amber'), WHITE)).toBeLessThan(3);
  });
});

describe('no gradients and no purple', () => {
  const files = [
    'src/styles/tokens.css',
    'src/styles/base.css',
    ...readdirSync('src/components').map((f) => join('src/components', f)),
    ...readdirSync('src/layouts').map((f) => join('src/layouts', f)),
  ];

  it.each(files)('%s has no gradient', (f) => {
    expect(readFileSync(f, 'utf8')).not.toMatch(/gradient\(/i);
  });

  it.each(files)('%s has no colour with a hue between 250 and 300', (f) => {
    const css = readFileSync(f, 'utf8');
    // Hex colours, including URL-encoded ones inside data URIs (%23rrggbb).
    const hexes = [...css.matchAll(/(?:#|%23)([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map((m) => '#' + m[1]);
    const purple = hexes.filter((h) => {
      const x = hue(h);
      return x !== null && x >= 250 && x <= 300;
    });
    expect(purple).toEqual([]);
  });

  it('tokens.css declares only hex colours (so the hue check sees them all)', () => {
    expect(tokensCss).not.toMatch(/\b(rgb|rgba|hsl|hsla|oklch|lab|lch)\(/i);
  });
});
