// Copies the pinned Sveltia CMS build (package.json devDependencies) from node_modules into
// public/admin/cms/, so the CMS is served from linglot.vn and never from a CDN "latest" build.
// Runs before `npm run build` and `npm run dev`. The copied files are git-ignored.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const from = 'node_modules/@sveltia/cms/dist';
const to = 'public/admin/cms';
if (!existsSync(join(from, 'sveltia-cms.js'))) {
  console.error('Sveltia CMS is not installed: run `npm ci` first.');
  process.exit(1);
}
mkdirSync(to, { recursive: true });
rmSync(join(to, 'chunks'), { recursive: true, force: true });
cpSync(join(from, 'sveltia-cms.js'), join(to, 'sveltia-cms.js'));
// The script loads parts of itself from chunks/ next to it. Source maps stay behind (about 27 MB).
cpSync(join(from, 'chunks'), join(to, 'chunks'), { recursive: true, filter: (src) => !src.endsWith('.map') });
console.log('Sveltia CMS copied to public/admin/cms/.');
