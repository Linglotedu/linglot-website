import { describe, expect, it } from 'vitest';
import { normalizePhone } from '../../worker/phone';

describe('normalizePhone', () => {
  it.each(['0961 704 435', '0961.704.435', '+84 961 704 435', '84961704435', '(+84)961704435', ' 0961-704-435 '])(
    'normalises %s',
    (input) => expect(normalizePhone(input)).toBe('0961704435'),
  );
  it('accepts every mobile prefix 03, 05, 07, 08, 09', () => {
    for (const p of ['0321234567', '0561234567', '0701234567', '0869026403', '0912345678'])
      expect(normalizePhone(p)).toBe(p);
  });
  it.each(['12345', '0261234567', '096170443', '09617044351', '', 'abc', '0961 704 43a', '1961704435'])(
    'rejects %j',
    (input) => expect(normalizePhone(input)).toBeNull(),
  );
});
