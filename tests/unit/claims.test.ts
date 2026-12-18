import { describe, expect, it } from 'vitest';
import { findClaims, visibleText } from '../../scripts/check-claims';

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
  it('handles edge cases', () => {
    expect(findClaims('tốt nhất')).toEqual(['tốt nhất']);
    expect(findClaims('top 1')).toEqual(['top']);
    expect(findClaims('số 12 Lê Lợi')).toEqual([]);
    expect(findClaims('cao nhất 100%')).toEqual(expect.arrayContaining(['100%']));
    expect(findClaims('stop at the laptop')).toEqual([]);
    expect(findClaims('IELTS 8.0, 3 học viên (Reading đến 9.0)')).toEqual([]);
  });
  it('leaves facts alone', () => {
    expect(findClaims('IELTS 8.0 năm 2026')).toEqual([]);
  });
  it('allows the official prize name "Giải Nhất", and nothing else built on "nhất"', () => {
    expect(findClaims('HSG Toán cấp tỉnh, Giải Nhất')).toEqual([]);
    expect(findClaims('prize: Giải Nhất')).toEqual([]);
    expect(findClaims('giải nhất tỉnh 2026')).toEqual([]);
    expect(findClaims('Giải Nhất, trung tâm tốt nhất')).toEqual(['tốt nhất']);
    expect(findClaims('Trung tâm nhất Nghệ An')).toEqual(['nhất']);
  });
});

describe('names of students and schools (final review C7)', () => {
  it('a name with the word "Nhất" is not a claim, but the rule still holds outside the name', () => {
    const names = ['THCS Thống Nhất', 'Lê Nhất Huy'];
    expect(findClaims('school: THCS Thống Nhất', names)).toEqual([]);
    expect(findClaims('Lê Nhất Huy, Giải Nhì', names)).toEqual([]);
    expect(findClaims('Lê Nhất Huy học ở trung tâm nhất', names)).toEqual(['nhất']);
    expect(findClaims('THCS Thống Nhất', [])).toEqual(['nhất']);
  });
  it('reads the names from the result files', async () => {
    const { resultNames } = await import('../../scripts/check-claims');
    const { readFileSync } = await import('node:fs');
    const student = readFileSync('src/content/results/ielts-nguyen-chuong.yaml', 'utf8').match(/^student: (.*)$/m)![1];
    expect(resultNames()).toContain(student);
  });
});

describe('visibleText (R6: lint only what a visitor sees or hears)', () => {
  const sample = [
    '---',
    "const best = 'top';",
    '---',
    '<section class="top-banner" data-x="best">',
    '  <h2>Lớp nhỏ, thầy cô có tên</h2>',
    '  <img src="/a.png" alt="Học sinh tốt nhất" />',
    '  <p>Kết quả tốt nhất của học viên</p>',
    '</section>',
    '<style>',
    '  .x { margin-top: 1rem; border-top: 0; }',
    '</style>',
    '<script>',
    "  const top = window.scrollY;",
    '</script>',
  ].join('\n');

  it('drops frontmatter, styles, scripts, tag names and ordinary attribute values', () => {
    const text = visibleText(sample, '.astro');
    expect(text).not.toMatch(/margin-top|top-banner|scrollY|const best/);
    expect(text).toContain('Lớp nhỏ, thầy cô có tên');
  });
  it('keeps alt and aria-label text, which is seen or heard', () => {
    expect(visibleText('<a aria-label="Trang tốt nhất" href="/">x</a>', '.astro')).toContain('Trang tốt nhất');
    expect(visibleText(sample, '.astro')).toContain('Học sinh tốt nhất');
  });
  it('does not flag margin-top in an .astro <style> block', () => {
    const astro = '<p>Lớp học nhỏ</p>\n<style>\n  p { margin-top: 1rem; }\n</style>';
    expect(findClaims(visibleText(astro, '.astro'))).toEqual([]);
  });
  it('still flags a superlative in body text', () => {
    expect(findClaims(visibleText(sample, '.astro'))).toEqual(['tốt nhất']);
  });
  it('keeps Markdown and YAML whole', () => {
    expect(visibleText('a: top', '.yaml')).toBe('a: top');
  });
  it('keeps line numbers stable so the linter can point at the line', () => {
    const lines = visibleText(sample, '.astro').split('\n');
    expect(lines).toHaveLength(sample.split('\n').length);
    expect(lines[6]).toContain('Kết quả tốt nhất');
  });
});
