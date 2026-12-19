// Writes worker/generated/settings.json: the public contact details the Worker needs for its own
// pages (Zalo, phones, reply promise), read from src/content/settings/site.yaml so the CMS stays the
// one place to edit them. Run by wrangler's build step and by vitest.config.ts; the output is
// git-ignored. Usage: node scripts/worker-settings.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse } from 'yaml';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function writeWorkerSettings() {
  const s = parse(readFileSync(resolve(root, 'src/content/settings/site.yaml'), 'utf8'));
  const out = {
    zalo: String(s.zalo ?? ''),
    phones: (s.phones ?? []).map(String),
    messenger: String(s.messenger ?? ''),
    replyPromise: { vi: String(s.replyPromise?.vi ?? ''), en: String(s.replyPromise?.en ?? s.replyPromise?.vi ?? '') },
  };
  if (!out.zalo || out.phones.length === 0) throw new Error('site.yaml needs zalo and at least one phone');
  const file = resolve(root, 'worker/generated/settings.json');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) writeWorkerSettings();
