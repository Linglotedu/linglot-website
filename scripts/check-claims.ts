/**
 * `npm run lint:claims`: what linglot.vn may not say, looked for in the content files (every rule the
 * editor checks before it saves) and in the page templates (the banned claims). Copy that lives in
 * src/views, src/components and src/i18n is checked where it matters, in the built HTML:
 * tests/dist/pages.test.ts runs findClaims over every page's visible text.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { findClaims, namesIn, problems } from '../public/admin/cms/rules.js';

export { findClaims };

/** Blank out a span but keep its line breaks, so line numbers stay true. */
const blank = (s: string) => s.replace(/[^\n]/g, '');

/** Attributes whose values are read on screen or aloud. */
const SPOKEN = /\b(?:alt|aria-label|title|placeholder)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

/** Replace each HTML tag with only its spoken attribute values (tag names, classes, styles go). */
function stripTags(src: string): string {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '<' && /[A-Za-z/!]/.test(src[i + 1] ?? '')) {
      let j = i + 1;
      let depth = 0;
      let quote = '';
      for (; j < src.length; j++) {
        const d = src[j];
        if (quote) { if (d === quote) quote = ''; continue; }
        if (d === '"' || d === "'" || d === '`') quote = d;
        else if (d === '{') depth++;
        else if (d === '}') depth--;
        else if (d === '>' && depth <= 0) break;
      }
      const tag = src.slice(i, j + 1);
      const spoken = [...tag.matchAll(SPOKEN)].map((m) => m[1] ?? m[2]).join(' ');
      out += (spoken ? ` ${spoken} ` : ' ') + blank(tag);
      i = j + 1;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/**
 * The text of an .astro file a visitor can see or hear (ruling R6): without the frontmatter, <style> and
 * <script> blocks, comments, tag names and attribute values, but with alt, aria-label, title and
 * placeholder text. Line breaks are kept, so a hit still points at its line.
 */
export function visibleText(source: string): string {
  return stripTags(
    source
      .replace(/^---\r?\n[\s\S]*?\r?\n---/, blank)
      .replace(/<!--[\s\S]*?-->/g, blank)
      .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, blank),
  );
}

function* walk(dir: string, ext: string): Generator<string> {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* walk(p, ext);
    else if (n.endsWith(ext)) yield p;
  }
}

/** One content file as the editor sees it. `vi` is the whole of a file that has no language halves. */
export interface Entry {
  path: string;
  collection: string;
  slug: string;
  /** Whatever the file holds: the schemas in src/content say what it must be. */
  vi: any;
  en?: any;
}

export const contentEntries = (root = 'src/content'): Entry[] =>
  [...walk(root, '.yaml')].map((path) => {
    const data = parse(readFileSync(path, 'utf8')) ?? {};
    const halves = data.vi && typeof data.vi === 'object';
    return { path, collection: basename(dirname(path)), slug: basename(path, '.yaml'), vi: halves ? data.vi : data, en: halves ? data.en : undefined };
  });

/**
 * Every proper noun typed into a name or address field (final review FE2-3): a legal address "Số 1 Lê
 * Lợi" or a teacher "Nguyễn Nhất Linh" cannot be reworded, so these never count as "số 1" or "nhất".
 */
export const properNames = (root = 'src/content'): string[] =>
  contentEntries(root).flatMap(({ collection, slug, vi, en }) => {
    const kind = collection === 'settings' ? slug : collection;
    return [...namesIn(kind, vi), ...namesIn(kind, en)];
  });

/** What the editor would refuse in the content files, as "file: what to change". */
export const contentProblems = (root = 'src/content'): string[] => contentEntries(root).flatMap((e) => problems(e).map((p) => `${e.path}: ${p.vi}`));

function main(): number {
  const bad = contentProblems();
  const names = properNames();
  for (const file of walk('src/pages', '.astro')) {
    visibleText(readFileSync(file, 'utf8')).split(/\r?\n/).forEach((line, i) => {
      const hits = findClaims(line, names);
      if (hits.length) bad.push(`${file}:${i + 1}: ${hits.join(', ')}`);
    });
  }
  for (const b of bad) console.error(b);
  console.log(bad.length ? `${bad.length} place(s) to change.` : 'No banned claims found.');
  return bad.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exit(main());
