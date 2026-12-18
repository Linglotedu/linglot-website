import { describe, expect, it } from 'vitest';
import { classLadder, levelOf, showMathsCodes } from '../../src/lib/classes';

const programmes = [
  { subject: 'english' as const, pageId: 'english', classCodes: ['A2', 'B1.7', 'B2.5', 'B2.7', 'B2.10', 'C1.1'] },
  { subject: 'english' as const, pageId: 'english-exams', classCodes: ['B2.5', 'B2.7', 'B2.10', 'C1.1'] },
  { subject: 'english' as const, pageId: 'ielts', classCodes: ['C1.1'] },
  { subject: 'maths' as const, pageId: 'maths', classCodes: ['Toán 9.1'] },
];

describe('class codes (critique items 16, 23)', () => {
  it('reads the CEFR level and its MOET bậc from a code', () => {
    expect(levelOf('B1.7')).toEqual({ level: 'B1', bac: 3 });
    expect(levelOf('A2')).toEqual({ level: 'A2', bac: 2 });
    expect(levelOf('C1.1')).toEqual({ level: 'C1', bac: 5 });
    expect(levelOf('Toán 9.1')).toBeNull();
  });

  it('builds the English ladder A2 → B1 → B2 → C1 from every programme, codes in order, no repeats', () => {
    const ladder = classLadder(programmes);
    expect(ladder.map((s) => s.level)).toEqual(['A2', 'B1', 'B2', 'C1']);
    expect(ladder.map((s) => s.bac)).toEqual([2, 3, 4, 5]);
    expect(ladder.find((s) => s.level === 'B2')!.codes).toEqual(['B2.5', 'B2.7', 'B2.10']);
  });

  it('names the exam programmes a level feeds, from the programmes that list its codes', () => {
    const ladder = classLadder(programmes);
    expect(ladder.find((s) => s.level === 'A2')!.uses).toEqual([]);
    expect(ladder.find((s) => s.level === 'B2')!.uses).toEqual(['english-exams']);
    expect(ladder.find((s) => s.level === 'C1')!.uses).toEqual(['english-exams', 'ielts']);
  });

  it('shows Maths codes only when there is more than one (a lone code reads as a lone class)', () => {
    expect(showMathsCodes(['Toán 9.1'])).toBe(false);
    expect(showMathsCodes([])).toBe(false);
    expect(showMathsCodes(['Toán 9.1', 'Toán 7.1'])).toBe(true);
  });
});
