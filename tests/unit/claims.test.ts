import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findClaims, properNames, visibleText } from '../../scripts/check-claims';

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

describe('names and addresses (final review C7, FE2-3)', () => {
  it('"ít nhất", "thống nhất" and a school called Thống Nhất compare nobody', () => {
    expect(findClaims('Báo trước ít nhất một ngày. Hai bên thống nhất lịch học.')).toEqual([]);
    expect(findClaims('Trường THCS Thống Nhất')).toEqual([]);
    expect(findClaims('Thống Nhất, trung tâm nhất Vinh')).toEqual(['nhất']);
  });
  it('a name with the word "Nhất" is not a claim, but the rule still holds outside the name', () => {
    const names = ['THCS Nhất Nam', 'Lê Nhất Huy', 'Giải Nhất Vinh'];
    expect(findClaims('Lê Nhất Huy, THCS Nhất Nam', names)).toEqual([]);
    expect(findClaims('Lê Nhất Huy học ở trung tâm nhất', names)).toEqual(['nhất']);
    expect(findClaims('Lê Nhất Huy, học sinh tốt nhất', names)).toEqual(['tốt nhất']);
    expect(findClaims('Lê Nhất Huy')).toEqual(['nhất']);
  });
  it('a street number "Số 1" is not a claim inside an address, only outside it', () => {
    const names = ['Số 1 Lê Lợi, phường Hưng Bình', 'Số 1A ngõ 3 đường Nguyễn Văn Cừ'];
    expect(findClaims('Số 1 Lê Lợi, phường Hưng Bình')).toEqual(['số 1']);
    expect(findClaims('Địa chỉ: Số 1 Lê Lợi, phường Hưng Bình', names)).toEqual([]);
    expect(findClaims('Tại số 1A ngõ 3 đường Nguyễn Văn Cừ', names)).toEqual([]);
    expect(findClaims('Số 1 Lê Lợi, phường Hưng Bình: trung tâm số 1', names)).toEqual(['số 1']);
  });
  it('properNames reads every name and address field of the content', () => {
    // Fixtures, not a named student's file: a family's takedown deletes that file (CONTENT-2-1).
    const root = mkdtempSync(join(tmpdir(), 'proper-'));
    const file = (name: string, text: string) => {
      mkdirSync(join(root, name, '..'), { recursive: true });
      writeFileSync(join(root, name), text);
    };
    file('results/a.yaml', 'student: Lê Nhất Huy\nschool: THCS Nhất Nam\nexam: IELTS\n');
    file('teachers/b.yaml', 'vi:\n  name: Nguyễn Nhất Linh\n  role: Giáo viên Toán\nen: {}\n');
    file('quotes/c.yaml', 'vi:\n  child: Nhất Anh\n  text: Cảm ơn thầy cô\nen: {}\n');
    file('settings/contact.yaml', 'vi:\n  address: Số 1A ngõ 3, Vinh\n  zalo: "0961704435"\nen:\n  address: No. 1A, Lane 3, Vinh\n');
    file('settings/company.yaml', 'vi:\n  name: Công ty Nhất Việt\n  address: Số 1 Lê Lợi\n  representative: Trần Nhất Nam\n  founderName: Cô Nhất\nen:\n  founderName: Ms Nhất\n');
    expect(properNames(root).sort()).toEqual(
      ['Cô Nhất', 'Công ty Nhất Việt', 'Lê Nhất Huy', 'Ms Nhất', 'Nguyễn Nhất Linh', 'Nhất Anh', 'No. 1A, Lane 3, Vinh', 'Số 1 Lê Lợi', 'Số 1A ngõ 3, Vinh', 'THCS Nhất Nam', 'Trần Nhất Nam'].sort(),
    );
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
    const text = visibleText(sample);
    expect(text).not.toMatch(/margin-top|top-banner|scrollY|const best/);
    expect(text).toContain('Lớp nhỏ, thầy cô có tên');
  });
  it('keeps alt and aria-label text, which is seen or heard', () => {
    expect(visibleText('<a aria-label="Trang tốt nhất" href="/">x</a>')).toContain('Trang tốt nhất');
    expect(visibleText(sample)).toContain('Học sinh tốt nhất');
  });
  it('does not flag margin-top in an .astro <style> block', () => {
    const astro = '<p>Lớp học nhỏ</p>\n<style>\n  p { margin-top: 1rem; }\n</style>';
    expect(findClaims(visibleText(astro))).toEqual([]);
  });
  it('still flags a superlative in body text', () => {
    expect(findClaims(visibleText(sample))).toEqual(['tốt nhất']);
  });
  it('keeps line numbers stable so the linter can point at the line', () => {
    const lines = visibleText(sample).split('\n');
    expect(lines).toHaveLength(sample.split('\n').length);
    expect(lines[6]).toContain('Kết quả tốt nhất');
  });
});
