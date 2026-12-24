// Copies the pinned Sveltia CMS build (package.json devDependencies) from node_modules into
// public/admin/cms/, so the CMS is served from linglot.vn and never from a CDN "latest" build.
// While it runs, the CMS asks unpkg.com for its Vietnamese texts and two libraries: one its save checks
// (checks.js) need, one that turns Vietnamese names into file names. They are served from here too, so
// no other site's code runs beside the GitHub sign-in and the checks work whenever the site does (D-060).
// It also adds the few Vietnamese texts the CMS does not have yet (cms-vietnamese.ts) and makes
// config.en.yml, the editor's settings in English (cms-english.ts).
// Runs before `npm run build` and `npm run dev`. The files it writes are git-ignored.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, stringify } from 'yaml';
import { inEnglish } from './cms-english.ts';
import { MISSING } from './cms-vietnamese.ts';

const cms = 'node_modules/@sveltia/cms';
const from = join(cms, 'dist');
const to = 'public/admin/cms';
if (!existsSync(join(from, 'sveltia-cms.js'))) {
  console.error('Sveltia CMS is not installed: run `npm ci` first.');
  process.exit(1);
}
for (const dir of ['chunks', 'npm']) rmSync(join(to, dir), { recursive: true, force: true });
mkdirSync(to, { recursive: true });

const CDN = 'https://unpkg.com/';
const script = readFileSync(join(from, 'sveltia-cms.js'), 'utf8');
if (!script.includes(CDN)) throw new Error(`Sveltia CMS no longer loads files from ${CDN}: check what it loads instead, and worker/headers.ts`);
writeFileSync(join(to, 'sveltia-cms.js'), script.replaceAll(CDN, '/admin/cms/npm/'));
// The script loads parts of itself from chunks/ next to it. Source maps stay behind (about 27 MB).
cpSync(join(from, 'chunks'), join(to, 'chunks'), { recursive: true, filter: (src) => !src.endsWith('.map') });

// Under the addresses the script asks for: the package's name with the version it was built with.
const { version, dependencies } = JSON.parse(readFileSync(join(cms, 'package.json'), 'utf8'));
const own = (name, files, v = dependencies[name].replace(/^\D/, '')) => {
  for (const f of files) cpSync(join('node_modules', name, f), join(to, 'npm', `${name}@${v}`, f));
};
own('immutable', ['dist/immutable.es.js']);
own('@sindresorhus/transliterate', ['index.js', 'replacements.js', 'locale-replacements.js']);
own('@sveltia/cms', ['locales/vi.json', 'locales/en-US.json', 'locales/en-GB.json'], version);
const vi = join(to, `npm/@sveltia/cms@${version}/locales/vi.json`);
writeFileSync(vi, JSON.stringify({ ...JSON.parse(readFileSync(vi, 'utf8')), ...MISSING }));
// It asks for this one to see whether a newer version is out: the version is pinned here, so never.
cpSync(join(cms, 'package.json'), join(to, 'npm/@sveltia/cms/package.json'));
writeFileSync(join(to, 'config.en.yml'), stringify(inEnglish(parse(readFileSync(join(to, 'config.yml'), 'utf8')))));
console.log('Sveltia CMS copied to public/admin/cms/.');
