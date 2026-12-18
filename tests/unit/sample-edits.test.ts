/**
 * The unit tests run in `npm run verify` inside the deploy job, on content-only pushes too, so no
 * unit test may pin today's content (final review CONTENT-2-1). This applies the edits AGENTS.md and
 * the staff guide describe to a copy of the repository and runs the unit project there: a test that
 * pins a count, a phone number, a draft state or a named student's file fails here, not on the day a
 * family asks for a takedown. The built-page tests are checked the same way by hand (sdd-ledger).
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SKIP = ['node_modules', 'dist', '.git', 'test-results', '.astro', 'playwright-report'];

describe.skipIf(!!process.env.SAMPLE_EDITS)('documented content edits keep the unit tests green', () => {
  it('add and remove results, add an FAQ, change a phone, publish a teacher, add a Maths code, fill names', () => {
    const root = process.cwd();
    const dir = mkdtempSync(join(tmpdir(), 'sample-edits-'));
    try {
      cpSync(root, dir, { recursive: true, filter: (src) => !SKIP.includes(relative(root, src).split(/[\\/]/)[0]) });
      symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
      const c = (...p: string[]) => join(dir, 'src/content', ...p);
      const edit = (p: string, f: (s: string) => string) => {
        const before = readFileSync(p, 'utf8');
        const after = f(before);
        expect(after, p).not.toBe(before);
        writeFileSync(p, after);
      };

      // AGENTS.md section 4 samples.
      writeFileSync(
        c('faq', 'hoc-thu.yaml'),
        'q:\n  vi: "Con có được học thử không?"\n  en: "Can my child try a lesson?"\na:\n  vi: "Bố mẹ nhắn Zalo cho Linglot."\n  en: "Message us on Zalo."\norder: 7\npages: ["faq", "contact"]\n',
      );
      writeFileSync(
        c('results', 'ielts-nguyen-minh-anh.yaml'),
        'student: Nguyễn Minh Anh\nschool: THPT chuyên Phan Bội Châu\nexam: ielts\nlabel:\n  vi: IELTS 7.5\n  en: IELTS 7.5\nscores: { L: 8.0, R: 8.0, W: 6.5, S: 7.0 }\noverall: "7.5"\ndate: "2027-01-15"\nclassCode: C1.1\nsourceUrl: https://www.facebook.com/linglotacademy/posts/pfbid0sample\nconsent: true\nfeatured: false\n',
      );
      // "đổi số điện thoại thứ hai"; the address and the representative filled in.
      edit(c('settings', 'site.yaml'), (s) =>
        s.replace('"0869 026 403"', '"0912 000 111"').replace('address: ""', 'address: "Số 1 Lê Lợi, phường Hưng Bình"').replace('representative: ""', 'representative: "Trần Nhất Nam"'),
      );
      // A family's takedown: the file is deleted (an IELTS result and a Maths prize).
      rmSync(c('results', 'ielts-nguyen-chuong.yaml'));
      const maths = readdirSync(c('results')).filter((f) => f.startsWith('hsg-toan-'));
      rmSync(c('results', maths[0]));
      // The first published teacher profile, with a name containing "Nhất".
      const teacher = readdirSync(c('teachers')).find((f) => f.endsWith('.md'))!;
      edit(c('teachers', teacher), (s) =>
        s
          .replace(/^draft: true$/m, 'draft: false')
          .replace(/^name: .*$/m, 'name: Nguyễn Nhất Linh')
          .replace(/^role:\n(?:  .*\n)*/m, 'role:\n  vi: Giáo viên Tiếng Anh\n  en: English teacher\n')
          .replace(/\n---\n?$/, '\n---\nCô dạy lớp C1.1 từ năm 2024.\n'),
      );
      // A second Maths class code (AGENTS.md section 3: the codes then show on /toan).
      edit(c('programmes', 'toan.md'), (s) => s.replace(/^classCodes:.*$/m, 'classCodes: ["Toán 9.1", "Toán 8.1"]'));

      const r = spawnSync(process.execPath, [join(root, 'node_modules/vitest/vitest.mjs'), 'run', '--project', 'unit'], {
        cwd: dir,
        env: { ...process.env, SAMPLE_EDITS: '1', CI: '1' },
        encoding: 'utf8',
        timeout: 170_000,
      });
      const out = `${r.stdout}\n${r.stderr}`;
      expect(r.status, out.split('\n').filter((l) => /FAIL|✗|×|Error|expected/.test(l)).slice(0, 40).join('\n')).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 180_000);
});
