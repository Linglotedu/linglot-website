/** Every click location the pages send is one the Worker stores (final review SPEC-4). */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCATIONS } from '../../worker/event';

function* walk(dir: string): Generator<string> {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(astro|ts)$/.test(n)) yield p;
  }
}

describe('click locations', () => {
  it('every literal data-loc value in src/ is in the Worker allow-list', () => {
    const missing: string[] = [];
    for (const f of walk('src')) {
      for (const m of readFileSync(f, 'utf8').matchAll(/data-loc="([^"]+)"/g)) if (!LOCATIONS.has(m[1])) missing.push(`${f}: ${m[1]}`);
      for (const m of readFileSync(f, 'utf8').matchAll(/\bloc(?:=|:\s*)['"]([a-z]+)['"]/g)) if (!LOCATIONS.has(m[1])) missing.push(`${f}: ${m[1]}`);
    }
    expect(missing).toEqual([]);
  });
});
