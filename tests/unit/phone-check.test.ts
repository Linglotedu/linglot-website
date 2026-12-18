import { describe, expect, it } from 'vitest';
import { PHONE_OK_JS } from '../../src/lib/phone-check';
import { normalizePhone } from '../../worker/phone';

// The form's inline check must accept exactly what the Worker accepts.
const ok = new Function(`return ${PHONE_OK_JS}`)() as (v: string) => boolean;

describe('inline phone check', () => {
  const cases = [
    '0961 704 435', '0961.704.435', '+84 961 704 435', '84961704435', '(+84)961704435', '+84 0961 704 435',
    '961 704 435', '845 123 456', '0845123456', '12345', '0261234567', '', 'abc', '+1 555 123 4567',
    '0961-704-435', '096170443', '09617044355', '840961704435', '+840961704435', '84 961 704 43',
  ];
  for (const c of cases) {
    it(`agrees with the Worker on "${c}"`, () => {
      expect(ok(c)).toBe(normalizePhone(c) !== null);
    });
  }
  it('agrees with the Worker on 5000 random strings of digits and separators', () => {
    const alphabet = '0123456789 .-()+';
    let seed = 42;
    // A 32-bit linear congruential generator: repeatable, so a failure can be reproduced.
    const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
    for (let i = 0; i < 5000; i++) {
      const prefix = ['', '0', '84', '+84', '840', '+840', '(+84)'][Math.floor(rnd() * 7)];
      let s = prefix;
      const n = 6 + Math.floor(rnd() * 8);
      for (let j = 0; j < n; j++) s += alphabet[Math.floor(rnd() * (rnd() < 0.8 ? 10 : alphabet.length))];
      expect(ok(s), s).toBe(normalizePhone(s) !== null);
    }
  });
  it('is small enough to inline', () => {
    expect(PHONE_OK_JS.length).toBeLessThan(400);
  });
});
