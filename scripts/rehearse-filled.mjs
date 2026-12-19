// Runs the checks with every owner fact filled in (D-035, D-047): copies tests/fixtures/site.filled.yaml
// over src/content/settings/site.yaml and the published founder profile tests/fixtures/teachers/co-ha.md
// (with its photo from tests/fixtures/uploads) over the draft one, runs `npm run <script>` (default:
// verify) with LINGLOT_FILLED=1, then puts the real files back and removes the copied photo, whatever
// happened. The day the centre saves its facts in the CMS, the deploy runs the same checks on filled
// files; this makes sure they pass on them before that day.
// Usage: node scripts/rehearse-filled.mjs [npm script]
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const at = (p) => resolve(root, p);
const script = process.argv[2] ?? 'verify';

// A run killed outright (closed window, kill -9) cannot restore anything. Refuse to start from that
// state: otherwise the leftovers would be saved below as the "originals" and put back for good.
const tracked = ['src/content/settings/site.yaml', 'src/content/teachers/co-ha.md'];
const dirty = spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...tracked], { cwd: root }).status !== 0;
const leftover = existsSync(resolve(root, 'src/assets/uploads/fixture-co-ha.jpg'));
if (dirty || leftover) {
  console.error('rehearse-filled: src/ is not clean (an earlier run may have been killed). Clean it first:');
  console.error(`  git checkout HEAD -- ${tracked.join(' ')}`);
  console.error('  and delete src/assets/uploads/fixture-co-ha.jpg if it is there');
  process.exit(1);
}

/** [fixture, file it replaces while the checks run] */
const overlays = [
  ['tests/fixtures/site.filled.yaml', 'src/content/settings/site.yaml'],
  ['tests/fixtures/teachers/co-ha.md', 'src/content/teachers/co-ha.md'],
  ['tests/fixtures/uploads/fixture-co-ha.jpg', 'src/assets/uploads/fixture-co-ha.jpg'],
].map(([from, to]) => ({ from: at(from), to: at(to), original: existsSync(at(to)) ? readFileSync(at(to)) : null }));

let restored = false;
const restore = () => {
  if (restored) return;
  restored = true;
  for (const o of overlays) {
    if (o.original) writeFileSync(o.to, o.original);
    else rmSync(o.to, { force: true });
  }
};
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { restore(); process.exit(130); });

let status = 1;
try {
  for (const o of overlays) copyFileSync(o.from, o.to);
  console.log(`rehearse-filled: running "npm run ${script}" with the filled settings and a published founder profile`);
  const r = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', script], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, LINGLOT_FILLED: '1' },
  });
  status = r.status ?? 1;
} finally {
  restore();
  console.log('rehearse-filled: settings, teacher profile and uploads restored');
}
process.exit(status);
