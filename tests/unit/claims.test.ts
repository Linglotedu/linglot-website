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
    const { mkdtempSync, writeFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    // A fixture, not a named student's file: a family's takedown deletes that file (CONTENT-2-1).
    const d = mkdtempSync(join(tmpdir(), 'names-'));
    writeFileSync(join(d, 'hsg-toan-le-nhat-huy.yaml'), 'student: Lê Nhất Huy\nschool: "THCS Thống Nhất"\nexam: hsg-toan\n');
    writeFileSync(join(d, 'notes.txt'), 'student: Not A Result\n');
    expect(resultNames(d).sort()).toEqual(['Lê Nhất Huy', 'THCS Thống Nhất']);
  });
});

describe('names and addresses from the settings and teachers (final review FE2-3)', () => {
  it('a street number "Số 1" or a name with "Nhất" in a proper-noun field is not a claim', () => {
    const names = ['Số 1 Lê Lợi, phường Hưng Bình', 'Số 1A ngõ 3 đường Nguyễn Văn Cừ', 'Nguyễn Nhất Linh', 'Công ty TNHH Giáo dục Thống Nhất'];
    expect(findClaims('Số 1 Lê Lợi, phường Hưng Bình', [])).toEqual(['số 1']);
    expect(findClaims('Địa chỉ: Số 1 Lê Lợi, phường Hưng Bình', names)).toEqual([]);
    expect(findClaims('address: "Số 1A ngõ 3 đường Nguyễn Văn Cừ"', names)).toEqual([]);
    expect(findClaims('name: Nguyễn Nhất Linh', names)).toEqual([]);
    expect(findClaims('Công ty TNHH Giáo dục Thống Nhất', names)).toEqual([]);
    // Outside the name the rules still hold.
    expect(findClaims('Số 1 Lê Lợi, phường Hưng Bình — trung tâm số 1', names)).toEqual(['số 1']);
    expect(findClaims('Nguyễn Nhất Linh, giáo viên tốt nhất', names)).toEqual(['tốt nhất']);
  });
  it('properNames reads every name and address field', async () => {
    const { properNames } = await import('../../scripts/check-claims');
    const { mkdirSync, mkdtempSync, writeFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const root = mkdtempSync(join(tmpdir(), 'proper-'));
    for (const d of ['results', 'teachers', 'settings']) mkdirSync(join(root, d));
    writeFileSync(join(root, 'results', 'a.yaml'), 'student: Lê Nhất Huy\nschool: THCS Thống Nhất\n');
    writeFileSync(join(root, 'teachers', 'b.md'), '---\nname: Nguyễn Nhất Linh\norder: 1\n---\n');
    writeFileSync(
      join(root, 'settings', 'site.yaml'),
      [
        'company:',
        '  name: Công ty TNHH Giáo dục Thống Nhất',
        '  address: "Số 1 Lê Lợi, phường Hưng Bình"',
        '  representative: Trần Nhất Nam',
        'offlineAddress:',
        '  vi: Số 1A ngõ 3, Vinh',
        '  en: No. 1A, Lane 3, Vinh',
        'founder:',
        '  name: { vi: Cô Nhất, en: Ms Nhất }',
      ].join('\n'),
    );
    expect(properNames(root).sort()).toEqual(
      ['Cô Nhất', 'Công ty TNHH Giáo dục Thống Nhất', 'Lê Nhất Huy', 'Ms Nhất', 'No. 1A, Lane 3, Vinh', 'Nguyễn Nhất Linh', 'Số 1 Lê Lợi, phường Hưng Bình', 'Số 1A ngõ 3, Vinh', 'THCS Thống Nhất', 'Trần Nhất Nam'].sort(),
    );
    expect(properNames()).toEqual(expect.any(Array));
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
