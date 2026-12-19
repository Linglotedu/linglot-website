// Runs the checks with every owner fact filled in (D-035): copies tests/fixtures/site.filled.yaml
// over src/content/settings/site.yaml, runs `npm run <script>` (default: verify), then puts the real
// file back, whatever happened. The day the centre saves its facts in the CMS, the deploy runs the
// same checks on a filled file; this makes sure they pass on one before that day.
// Usage: node scripts/rehearse-filled.mjs [npm script]
import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const live = resolve(root, 'src/content/settings/site.yaml');
const filled = resolve(root, 'tests/fixtures/site.filled.yaml');
const script = process.argv[2] ?? 'verify';

const original = readFileSync(live);
const restore = () => writeFileSync(live, original);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { restore(); process.exit(130); });

let status = 1;
try {
  copyFileSync(filled, live);
  console.log(`rehearse-filled: running "npm run ${script}" with tests/fixtures/site.filled.yaml as the settings`);
  const r = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', script], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
  status = r.status ?? 1;
} finally {
  restore();
  console.log('rehearse-filled: src/content/settings/site.yaml restored');
}
process.exit(status);
