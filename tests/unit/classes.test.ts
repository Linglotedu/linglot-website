import { describe, expect, it } from 'vitest';
import { CLASS_FORMATS, classSizeFact, commonGroupSize } from '../../src/lib/classes';

describe('classSizeFact (home "Sĩ số", final review FE3-3)', () => {
  const p = (subject: 'english' | 'maths', vi: string, order: number, groupSize?: string) => ({ subject, title: { vi, en: vi }, order, groupSize });
  it('today: no programme states a size, so the class formats sentence (D-053)', () => {
    const list = [p('english', 'Tiếng Anh theo trình độ', 1), p('english', 'IELTS', 3), p('maths', 'Toán', 4)];
    expect(classSizeFact(list, 'vi')).toBe(CLASS_FORMATS.vi);
    expect(classSizeFact(list, 'en')).toBe(CLASS_FORMATS.en);
    expect(CLASS_FORMATS.vi).toContain('Kèm 1:1');
    expect(CLASS_FORMATS.vi).toContain('3–5');
    for (const n of ['3–5', '10–25']) expect(CLASS_FORMATS.vi).toContain(n);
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
