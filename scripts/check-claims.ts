import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Vietnamese phrases: matched as case-insensitive substrings.
const VI = [
  'duy nhất', 'tốt nhất', 'hàng đầu', 'uy tín nhất', 'cam kết', 'đảm bảo đầu ra',
  'bao đậu', 'bao đỗ', '100%', 'nhất',
];
// English: whole words only, so "stop" and "laptop" are not "top".
const EN = ['best', 'top', 'guarantee', 'guarantees', 'guaranteed'];
const SYMBOLS = ['#1'];

const norm = (s: string) => s.normalize('NFC').toLowerCase();

const isWordChar = (c: string | undefined) => !!c && /[\p{L}\p{N}_]/u.test(c);

function hasWord(text: string, word: string): boolean {
  let i = text.indexOf(word);
  while (i !== -1) {
    if (!isWordChar(text[i - 1]) && !isWordChar(text[i + word.length])) return true;
    i = text.indexOf(word, i + 1);
  }
  return false;
}

/**
 * Returns the banned phrases found in the text (each once). `names`: students' and schools' names
 * from the result files ("THCS Thống Nhất", "Lê Nhất Huy"); the bare word "nhất" inside one of them
 * is a name, not a claim (final review C7). Every other phrase is still checked inside names.
 */
export function findClaims(text: string, names: readonly string[] = []): string[] {
  // "Giải Nhất" is the official name of a first prize, not a claim (it is what the certificate says).
  const t = norm(text).replace(/giải nhất/g, 'giải ');
  let unnamed = t;
  for (const n of names.map(norm).filter((n) => n.trim()).sort((a, b) => b.length - a.length)) unnamed = unnamed.split(n).join(' ');
  const found: string[] = [];
  for (const p of VI) {
    // "nhất" is only a claim as its own word; longer phrases above already cover compounds.
    if (p === 'nhất' ? hasWord(unnamed, p) : t.includes(norm(p))) found.push(p);
  }
  if (/số 1(?!\d)/u.test(t)) found.push('số 1');
  for (const w of EN) if (hasWord(t, w)) found.push(w);
  for (const s of SYMBOLS) if (t.includes(s)) found.push(s);
  // Drop "nhất" when a longer phrase containing it already matched.
  return found.filter((p) => p !== 'nhất' || !found.some((q) => q !== p && q.includes('nhất')));
}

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
 * The text of a source file a visitor can see or hear (ruling R6). For .astro files this drops the
 * frontmatter, <style> and <script> blocks, comments, tag names and attribute values, keeping
 * alt, aria-label, title and placeholder text. Other files are returned whole. Line breaks are
 * kept, so a hit still points at its line.
 */
export function visibleText(source: string, ext: string): string {
  if (ext !== '.astro') return source;
  return stripTags(
    source
      .replace(/^---\r?\n[\s\S]*?\r?\n---/, blank)
      .replace(/<!--[\s\S]*?-->/g, blank)
      .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, blank),
  );
}

function* walk(dir: string): Generator<string> {
  let names: string[];
  try { names = readdirSync(dir); } catch { return; }
  for (const n of names) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(md|mdx|ya?ml|astro|json|txt)$/.test(n)) yield p;
  }
}

/**
 * Lints the content files staff edit (src/content) and the page templates (src/pages). Copy that
 * lives in src/views, src/components and src/i18n is checked where it matters, in the built HTML:
 * tests/dist/pages.test.ts runs findClaims over every page's visible text, so that is the gate.
 */
/** The `student` and `school` values of every result file: names, exempt from the bare "nhất" rule. */
export function resultNames(dir = 'src/content/results'): string[] {
  const out: string[] = [];
  let files: string[];
  try { files = readdirSync(dir); } catch { return out; }
  for (const f of files.filter((x) => /\.ya?ml$/.test(x))) {
    for (const m of readFileSync(join(dir, f), 'utf8').matchAll(/^(?:student|school):[ \t]*["']?(.*?)["']?[ \t]*$/gm)) {
      if (m[1]) out.push(m[1]);
    }
  }
  return out;
}

function main(): number {
  let bad = 0;
  const names = resultNames();
  for (const root of ['src/content', 'src/pages']) {
    for (const file of walk(root)) {
      const lines = visibleText(readFileSync(file, 'utf8'), extname(file)).split(/\r?\n/);
      lines.forEach((line, i) => {
        const hits = findClaims(line, names);
        if (hits.length) {
          bad++;
          console.error(`${file}:${i + 1}: ${hits.join(', ')}`);
        }
      });
    }
  }
  if (bad) console.error(`${bad} line(s) with banned claims.`);
  else console.log('No banned claims found.');
  return bad ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exit(main());
