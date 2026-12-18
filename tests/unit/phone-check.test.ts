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
  it('is small enough to inline', () => {
    expect(PHONE_OK_JS.length).toBeLessThan(400);
  });
});
