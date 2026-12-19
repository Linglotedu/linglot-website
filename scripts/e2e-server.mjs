// Serves the built site and the Worker for the end-to-end tests: `wrangler dev` with a throwaway
// local D1 in .wrangler/e2e (migrated first). Builds dist/ only when it is missing or E2E_BUILD=1,
// so `npm run verify && npm run e2e` builds once.
import { execSync, spawn } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';

const port = process.env.E2E_PORT ?? '8788';
const persist = '.wrangler/e2e';
const run = (cmd) => execSync(cmd, { stdio: 'inherit' });

if (process.env.E2E_BUILD === '1' || !existsSync('dist/index.html')) run('npm run build');
rmSync(persist, { recursive: true, force: true });
run(`npx wrangler d1 migrations apply linglot-leads --local --persist-to ${persist}`);
const child = spawn(
  'npx',
  ['wrangler', 'dev', '--port', port, '--ip', '127.0.0.1', '--persist-to', persist, '--show-interactive-dev-session=false', '--log-level', 'warn'],
  { stdio: 'inherit', shell: process.platform === 'win32' },
);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
child.on('exit', (code) => process.exit(code ?? 0));
