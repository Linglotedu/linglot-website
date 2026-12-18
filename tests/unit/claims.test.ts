import { describe, expect, it } from 'vitest';
import { findClaims } from '../../scripts/check-claims';

describe('findClaims', () => {
  it('flags Vietnamese superlatives', () => {
    expect(findClaims('Trung tâm số 1 Nghệ An')).toEqual(['số 1']);
    expect(findClaims('Cam kết đầu ra, bao đỗ')).toEqual(expect.arrayContaining(['cam kết', 'bao đỗ']));
    expect(findClaims('Giáo viên HÀNG ĐẦU')).toEqual(['hàng đầu']);
  });
  it('flags English claims as whole words, case-insensitively', () => {
    expect(findClaims('the best IELTS centre')).toEqual(['best']);
    expect(findClaims('The BEST. A Top school. We guarantee 100% results')).toEqual(
      expect.arrayContaining(['best', 'top', '100%']),
    );
    expect(findClaims('We are #1')).toEqual(['#1']);
  });
  it('does not flag words that merely contain a banned word', () => {
    expect(findClaims('Please stop using your laptop; bestow, topic')).toEqual([]);
  });
  it('allows a highest score stated as a number', () => {
    expect(findClaims('IELTS, 3 học viên (Reading cao nhất 9.0)')).toEqual([]);
    expect(findClaims('IELTS band for 3 students (top Reading 9.0)')).toEqual([]);
    expect(findClaims('Học sinh giỏi nhất lớp')).toEqual(['nhất']);
  });
  it('leaves facts alone', () => {
    expect(findClaims('IELTS 8.0 năm 2026')).toEqual([]);
  });
});
