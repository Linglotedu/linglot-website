/**
 * Runs the checks of a deploy on content at its two extremes (D-035, D-060), so that no save in the
 * editor can stop one, and no text can break a page:
 *   full: every field of every form filled, each text as long as its field allows, one result of every kind;
 *   bare: only what the forms insist on, one result of every kind, no parent's words, no teacher shown,
 *     and a result that still names a teacher who was deleted.
 * The content is written into the working tree and put back afterwards, whatever happened; it starts only
 * when git has nothing uncommitted there, so nothing can be lost. Every value is invented.
 * Usage: npm run rehearse <full|bare> [npm script, default verify]
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, rmSync, writeFileSync } from 'node:fs';
import { stringify } from 'yaml';
import { entries, fieldsFor, formOf, isRequired, isShown, optionValues, type Data, type Entry, type Field, type Form, type Side } from '../tests/cms.ts';

const [mode, script = 'verify'] = process.argv.slice(2);
if (mode !== 'full' && mode !== 'bare') throw new Error('Usage: npm run rehearse <full|bare> [npm script]');

const FOLDERS = ['src/content', 'src/assets/uploads'];
const git = (...args: string[]) => spawnSync('git', args, { encoding: 'utf8' });
const PHOTO = 'fixture-co-ha.jpg';

const LINK = 'https://www.facebook.com/linglotacademy/posts/pfbid0vidu';
/** What a field with a fixed form holds, by its name, or by form and name where two forms share one. */
const SAMPLES: Record<string, unknown> = {
  student: 'Nguyễn Hoàng Bảo Phương Thảo', school: 'THPT chuyên Phan Bội Châu', overall: '8.0', L: 8.5, R: 9, W: 7, S: 7.5, season: 10, date: '12/2026', start: 'B1 (9/2026)', sourceUrl: LINK,
  child: 'Phương Thảo', 'teachers.name': 'Nguyễn Hoàng Phương Thảo', photo: `../../assets/uploads/${PHOTO}`, yearsTeaching: 12, publicSchool: false,
  zalo: '0987654321', phones: ['098 765 43 21', '0912 000 111', '0912 000 222', '0238 300 0111'], messenger: 'https://m.me/linglotacademy', facebook: 'https://www.facebook.com/linglotacademy', email: 'lienhe@example.com',
  'contact.address': { vi: 'Số 1 Đường Ví Dụ, phường Thành Vinh', en: '1 Vi Du Street, Thanh Vinh ward' },
  minutes: '120', breakMinutes: '10', perWeek: '1–2',
  first: 3, second: 12, third: 14, consolation: 15, 'ielts.year': '2026', year: '2026–2027', score: '8.5', skill: 'Đọc', skillScore: '9.0',
  taxCode: '2901234567', founded: '2019', licenceDate: '12/05/2020', founderName: { vi: 'Cô Hà', en: 'Ms Hà' }, teacher: 'co-ha', founderTeacher: 'co-ha',
};

const WORDS = {
  vi: 'thầy cô giúp con học đều mỗi tuần và bố mẹ luôn biết con đang học đến đâu'.split(' '),
  en: 'teachers help each student keep a steady pace and parents always know what the class is working on'.split(' '),
};
let count = 0;
/** A text unlike any other, nearly as long as allowed. */
function words(lang: Side, length: number): string {
  let out = `${lang === 'vi' ? 'Đoạn' : 'Text'} ${++count}:`;
  for (let i = count; ; i++) {
    const longer = `${out} ${WORDS[lang][i % WORDS[lang].length]}`;
    if (longer.length > length) return out;
    out = longer;
  }
}

/** The value of a field in the full content. */
function filled(form: string, f: Field, side: Side): unknown {
  const sample = SAMPLES[`${form}.${f.name}`] ?? SAMPLES[f.name];
  // A name with a sample may still be a free text elsewhere: "name" is a teacher's, a page's and a company's.
  if (sample !== undefined) return typeof sample === 'object' && !Array.isArray(sample) ? (sample as Record<Side, unknown>)[side] : sample;
  if (f.options) return f.multiple ? optionValues(f) : optionValues(f)[0];
  if (f.widget === 'boolean') return true;
  if (f.widget === 'list') return Array.from({ length: f.max ?? 6 }, () => (f.fields ? half(f.name, f.fields, side) : words(side, f.field?.maxlength ?? 90)));
  if (f.fields) return half(f.name, f.fields, side);
  if (f.widget === 'text' && !f.maxlength) return [250, 180, 220].map((n) => words(side, n)).join('\n');
  return words(side, f.maxlength ?? 90);
}
const half = (form: string, fields: Field[], side: Side, fixed: Data = {}): Data => {
  const data: Data = { ...fixed };
  for (const f of fieldsFor(fields, side)) if (!(f.name in data) && isShown(f, data)) data[f.name] = filled(form, f, side);
  return data;
};

/** What is left of an entry when every field the form can do without is emptied. */
function kept(fields: Field[], data: Data, side: Side): Data {
  const out: Data = 'order' in data ? { order: data.order } : {};
  for (const f of fieldsFor(fields, side)) {
    const v = data[f.name];
    if (!isRequired(f, side) || !isShown(f, data) || v === undefined) continue;
    const items = Array.isArray(v) ? v.slice(0, Math.max(1, f.min ?? 1)) : v;
    out[f.name] = !f.fields ? items : Array.isArray(items) ? items.map((x) => kept(f.fields!, x as Data, side)) : kept(f.fields, items as Data, side);
  }
  return out;
}

const save = (path: string, data: unknown) => writeFileSync(path, stringify(data, { lineWidth: 0 }));
const both = (form: Form, of: (side: Side) => Data) => (form.i18n ? { vi: of('vi'), en: of('en') } : of('vi'));
/** The files this run adds, to take away again. */
const added: string[] = [];

function write(all: Entry[]) {
  const results = formOf('results');
  const seen = new Set<unknown>();
  for (const e of all) {
    const order = (side: Side) => (e[side] && 'order' in e[side] ? { order: e[side].order } : {});
    if (mode === 'full') {
      if (e.form !== results) save(e.path, both(e.form, (side) => half(e.form.name, e.form.fields, side, order(side))));
    } else if (e.form.name === 'quotes' || (e.form === results && seen.has(e.vi.exam))) rmSync(e.path);
    else save(e.path, { ...both(e.form, (side) => kept(e.form.fields, e[side] ?? {}, side)), ...(e.form === results && { teacher: 'da-xoa' }) });
    seen.add(e.vi.exam);
  }
  if (mode === 'bare') return;
  optionValues(results.fields.find((f) => f.name === 'exam')!).forEach((exam, i) => {
    const path = `${results.path}/dien-thu-${i}.yaml`;
    added.push(path);
    save(path, half('results', results.fields, 'vi', { exam, prize: exam === 'English Challenge' ? 'Quán quân' : 'Giải Nhất' }));
  });
  added.push(`src/assets/uploads/${PHOTO}`);
  copyFileSync(`tests/fixtures/uploads/${PHOTO}`, `src/assets/uploads/${PHOTO}`);
}

if (git('status', '--porcelain', '--', ...FOLDERS).stdout.trim()) {
  console.error(`rehearse: ${FOLDERS.join(' and ')} have changes that are not committed (or an earlier run was killed).`);
  console.error(`  Commit them, or undo them with: git checkout HEAD -- ${FOLDERS.join(' ')}, and delete the new files git status lists there.`);
  process.exit(1);
}
const restore = () => {
  for (const f of added.splice(0)) rmSync(f, { force: true });
  git('checkout', 'HEAD', '--', ...FOLDERS);
};
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => (restore(), process.exit(130)));

let status = 1;
try {
  write(entries());
  console.log(`rehearse: "npm run ${script}" on ${mode} content`);
  status = spawnSync('npm', ['run', script], { stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, REHEARSAL: mode } }).status ?? 1;
} finally {
  restore();
  console.log('rehearse: the content is back as it was');
}
process.exit(status);
