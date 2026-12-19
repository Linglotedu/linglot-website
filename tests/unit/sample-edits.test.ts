/**
 * The unit tests run in `npm run verify` inside the deploy job, on content-only pushes too, so no
 * unit test may pin today's content (final review CONTENT-2-1). This applies the edits AGENTS.md and
 * the staff guide describe to a copy of the repository and runs the unit project there: a test that
 * pins a count, a phone number, a draft state or a named student's file fails here, not on the day a
 * family asks for a takedown. The built-page tests are checked the same way by hand (sdd-ledger).
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { parse, stringify } from 'yaml';
import { describe, expect, it } from 'vitest';

const SKIP = ['node_modules', 'dist', '.git', 'test-results', '.astro', 'playwright-report', '.tools', '.wrangler'];

/** Drops empty strings and empty lists, as the CMS does for optional fields (`omit_empty_optional_fields`). */
function omitEmpty(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(omitEmpty);
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) {
      const y = omitEmpty(x);
      if (y === '' || y == null || (Array.isArray(y) && y.length === 0)) continue;
      out[k] = y;
    }
    return out;
  }
  return v;
}

/**
 * Re-saves a content file the way the CMS writes it (block lists, plain scalars, empty optional
 * fields left out), after `change` edits the parsed data. Works on YAML files and on Markdown front
 * matter, so the guard does not depend on how today's files are formatted (final review DEPLOY3-1).
 */
function cmsSave(p: string, change: (d: Record<string, unknown>) => void = () => {}, body?: string) {
  const text = readFileSync(p, 'utf8');
  const fm = p.endsWith('.md') ? /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text) : null;
  const data = parse(fm ? fm[1] : text) as Record<string, unknown>;
  change(data);
  const yaml = stringify(omitEmpty(data), { lineWidth: 0 });
  writeFileSync(p, fm ? `---\n${yaml}---\n${body ?? fm[2]}` : yaml);
}

describe.skipIf(!!process.env.SAMPLE_EDITS)('documented content edits keep the unit tests green', () => {
  it('add and remove results, add an FAQ, change a phone, publish a teacher, add a Maths code, fill names, all saved as the CMS saves', () => {
    const root = process.cwd();
    const dir = mkdtempSync(join(tmpdir(), 'sample-edits-'));
    try {
      cpSync(root, dir, { recursive: true, filter: (src) => !SKIP.includes(relative(root, src).split(/[\\/]/)[0]) });
      // A junction needs no administrator rights on Windows; elsewhere the type is ignored.
      symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
      const c = (...p: string[]) => join(dir, 'src/content', ...p);

      // Every content file as the CMS would save it, before any edit.
      for (const coll of ['results', 'teachers', 'programmes', 'faq', 'stats', 'settings']) {
        if (!existsSync(c(coll))) continue;
        for (const f of readdirSync(c(coll)).filter((f) => /\.(md|ya?ml)$/.test(f))) cmsSave(c(coll, f));
      }

      // AGENTS.md section 4 samples.
      writeFileSync(
        c('faq', 'hoc-thu.yaml'),
        'q:\n  vi: "Con có được học thử không?"\n  en: "Can my child try a lesson?"\na:\n  vi: "Bố mẹ nhắn Zalo cho Linglot."\n  en: "Message us on Zalo."\norder: 10\npages: ["faq", "contact"]\n',
      );
      writeFileSync(
        c('results', 'ielts-nguyen-minh-anh.yaml'),
        'student: Nguyễn Minh Anh\nschool: THPT chuyên Phan Bội Châu\nexam: ielts\nlabel:\n  vi: IELTS 7.5\n  en: IELTS 7.5\nscores: { L: 8.0, R: 8.0, W: 6.5, S: 7.0 }\noverall: "7.5"\ndate: "2027-01-15"\nclassCode: C1.1\nsourceUrl: https://www.facebook.com/linglotacademy/posts/pfbid0sample\nconsent: true\nfeatured: false\n',
      );
      // "đổi số điện thoại thứ hai"; the address and the representative filled in.
      cmsSave(c('settings', 'site.yaml'), (d) => {
        const phones = (d.phones as string[] | undefined) ?? [];
        d.phones = [phones[0] ?? '096 170 44 35', '0912 000 111'];
        d.company = { ...(d.company as object), address: 'Số 1 Lê Lợi, phường Hưng Bình', representative: 'Trần Nhất Nam' };
      });
      // A family's takedown: the file is deleted (an IELTS result and a Maths prize), whichever exist.
      for (const prefix of ['ielts-', 'hsg-toan-']) {
        const f = readdirSync(c('results')).find((f) => f.startsWith(prefix) && f !== 'ielts-nguyen-minh-anh.yaml');
        if (f) rmSync(c('results', f));
      }
      // The first teacher profile published, with a name containing "Nhất" and an introduction.
      const teacher = readdirSync(c('teachers')).find((f) => f.endsWith('.md'));
      if (teacher) {
        cmsSave(
          c('teachers', teacher),
          (d) => {
            d.draft = false;
            d.name = 'Nguyễn Nhất Linh';
            d.role = { vi: 'Giáo viên Tiếng Anh', en: 'English teacher' };
          },
          'Cô dạy lớp C1.1 từ năm 2024.\n',
        );
      }
      // A second Maths class code (AGENTS.md section 3: the codes then show on /toan).
      const maths = readdirSync(c('programmes')).find((f) => (parse(/^---\n([\s\S]*?)\n---/.exec(readFileSync(c('programmes', f), 'utf8'))?.[1] ?? '') as { subject?: string })?.subject === 'maths');
      if (maths) cmsSave(c('programmes', maths), (d) => { d.classCodes = [...((d.classCodes as string[]) ?? []), 'Toán 8.1']; });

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
