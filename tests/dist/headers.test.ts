import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SECURITY_HEADERS } from '../../worker/headers';

describe('dist/_headers', () => {
  const lines = readFileSync('dist/_headers', 'utf8').split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'));

  it('applies exactly the Worker security headers to every static path', () => {
    expect(lines[0]).toBe('/*');
    const set = Object.fromEntries(
      lines.slice(1).map((l) => {
        const i = l.indexOf(':');
        return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
      }),
    );
    expect(set).toEqual(SECURITY_HEADERS);
  });

  it('never sets HSTS includeSubDomains or a cookie', () => {
    const all = lines.join('\n');
    expect(all).not.toMatch(/includeSubDomains|preload/i);
    expect(all).not.toMatch(/set-cookie/i);
  });
});
