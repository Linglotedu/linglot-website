import { expect, it } from 'vitest';
import { csvCell } from '../../worker/staff';

// Here and not with the Worker's own tests: its clock stands still while code runs.
it('a note full of line breaks does not hold up the staff download (D-061)', () => {
  const start = performance.now();
  for (const c of ['\n', '; ', '\t"']) csvCell(c.repeat(60_000));
  expect(performance.now() - start).toBeLessThan(500);
});
