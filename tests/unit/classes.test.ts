import { describe, expect, it } from 'vitest';
import { CLASS_FORMATS, classLadder, classSizeFact, commonGroupSize, levelOf, showMathsCodes, unplacedCodes } from '../../src/lib/classes';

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

  it('places a code typed in lower case or with spaces, and lists the codes the ladder cannot place (FE4-4)', () => {
    expect(levelOf(' b2.5 ')).toEqual({ level: 'B2', bac: 4 });
    const ladder = classLadder([{ subject: 'english', pageId: 'english', classCodes: ['b2.5', 'B2.7', 'KET 1', 'B2-5'] }]);
    expect(ladder.map((s) => s.codes)).toEqual([['b2.5', 'B2.7']]);
    expect(unplacedCodes(['b2.5', 'B2.7', 'KET 1', 'B2-5', 'IELTS 6.5'])).toEqual(['KET 1', 'B2-5', 'IELTS 6.5']);
  });

  it('shows Maths codes only when there is more than one (a lone code reads as a lone class)', () => {
    expect(showMathsCodes(['Toán 9.1'])).toBe(false);
    expect(showMathsCodes([])).toBe(false);
    expect(showMathsCodes(['Toán 9.1', 'Toán 7.1'])).toBe(true);
  });
});

describe('classSizeFact (home "Sĩ số", final review FE3-3)', () => {
  const p = (subject: 'english' | 'maths', vi: string, order: number, groupSize?: string) => ({ subject, title: { vi, en: vi }, order, groupSize });
  it('today: no programme states a size, so the class formats sentence (D-053)', () => {
    const list = [p('english', 'Tiếng Anh theo trình độ', 1), p('english', 'IELTS', 3), p('maths', 'Toán', 4)];
    expect(classSizeFact(list, 'vi')).toBe(CLASS_FORMATS.vi);
    expect(classSizeFact(list, 'en')).toBe(CLASS_FORMATS.en);
    expect(CLASS_FORMATS.vi).toContain('Kèm 1:1');
    expect(CLASS_FORMATS.vi).toContain('3–5');
    for (const n of ['3–5', '10–15', '15–25']) expect(CLASS_FORMATS.vi).toContain(n);
    expect(CLASS_FORMATS.en).toContain('One-to-one');
    expect(CLASS_FORMATS.vi).not.toMatch(/lớp nhỏ|Mỗi lớp/);
  });
  it('Maths sized, English not: the Maths size, then the class formats, never "English classes are small too"', () => {
    const list = [p('english', 'Tiếng Anh theo trình độ', 1), p('english', 'IELTS', 3), p('maths', 'Toán', 4, '3–5')];
    expect(classSizeFact(list, 'vi')).toBe(`Lớp Toán: 3–5 học sinh. ${CLASS_FORMATS.vi}`);
    expect(classSizeFact(list, 'vi')).not.toContain('cũng là lớp nhỏ');
  });
  it('every English programme with the same size: one English sentence, after Maths', () => {
    const list = [p('english', 'A', 1, '4–6'), p('english', 'IELTS', 3, '4–6'), p('maths', 'Toán', 4, '3–5')];
    expect(classSizeFact(list, 'vi')).toBe('Lớp Toán: 3–5 học sinh. Lớp Tiếng Anh: 4–6 học sinh.');
  });
  it('the same size for every class of both subjects: one sentence (D-043)', () => {
    const list = [p('english', 'Tiếng Anh theo trình độ', 1, '3–5'), p('english', 'IELTS', 3, '3–5'), p('maths', 'Toán', 4, '3–5')];
    expect(classSizeFact(list, 'vi')).toBe('Mỗi lớp Toán và Tiếng Anh có 3–5 học sinh.');
    expect(classSizeFact(list, 'en')).toBe('Maths and English classes have 3–5 students each.');
    expect(commonGroupSize(list)).toBe('3–5');
    expect(commonGroupSize([...list, p('english', 'Thi chuyên', 2)])).toBeUndefined();
    expect(commonGroupSize([])).toBeUndefined();
  });
  it('different or partly filled English sizes: named by programme, in order, then the class formats', () => {
    const list = [p('english', 'IELTS', 3, '4–6'), p('english', 'Tiếng Anh theo trình độ', 1, '6–8'), p('english', 'Thi chuyên', 2), p('maths', 'Toán', 4, '3–5')];
    const vi = classSizeFact(list, 'vi');
    expect(vi).toBe(`Lớp Toán: 3–5 học sinh. Lớp Tiếng Anh theo trình độ: 6–8 học sinh. Lớp IELTS: 4–6 học sinh. ${CLASS_FORMATS.vi}`);
    expect(classSizeFact(list, 'en')).toBe(`Maths: 3–5 students per class. Tiếng Anh theo trình độ: 6–8 students per class. IELTS: 4–6 students per class. ${CLASS_FORMATS.en}`);
  });
});
