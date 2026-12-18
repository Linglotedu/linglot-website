// Runs a tsx script, or exits 0 with a note while a later task has not created it yet.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const file = process.argv[2];
if (!existsSync(file)) {
  console.log(`${file} not yet implemented, skipping.`);
  process.exit(0);
}
const r = spawnSync('npx', ['tsx', file], { stdio: 'inherit', shell: true });
process.exit(r.status ?? 1);
