import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Vietnamese phrases: matched as case-insensitive substrings.
const VI = [
  'số 1', 'duy nhất', 'tốt nhất', 'hàng đầu', 'uy tín nhất', 'cam kết', 'đảm bảo đầu ra',
  'bao đậu', 'bao đỗ', '100%', 'nhất',
];
// English: whole words only, so "stop" and "laptop" are not "top".
const EN = ['best', 'top', 'guarantee', 'guarantees', 'guaranteed'];
const SYMBOLS = ['#1'];

const norm = (s: string) => s.normalize('NFC').toLowerCase();

// A highest score stated as a number is a fact, not a claim ("Reading cao nhất 9.0", "top Reading 9.0").
const FACTUAL = /cao nhất\s+\d|top\s+(?:reading|listening|writing|speaking|score)\s+\d/gu;
const isWordChar = (c: string | undefined) => !!c && /[\p{L}\p{N}_]/u.test(c);

function hasWord(text: string, word: string): boolean {
  let i = text.indexOf(word);
  while (i !== -1) {
    if (!isWordChar(text[i - 1]) && !isWordChar(text[i + word.length])) return true;
    i = text.indexOf(word, i + 1);
  }
  return false;
}

/** Returns the banned phrases found in the text (each once). */
export function findClaims(text: string): string[] {
  const t = norm(text).replace(FACTUAL, ' ');
  const found: string[] = [];
  for (const p of VI) {
    // "nhất" is only a claim as its own word; longer phrases above already cover compounds.
    if (p === 'nhất' ? hasWord(t, p) : t.includes(norm(p))) found.push(p);
  }
  for (const w of EN) if (hasWord(t, w)) found.push(w);
  for (const s of SYMBOLS) if (t.includes(s)) found.push(s);
  // Drop "nhất" when a longer phrase containing it already matched.
  return found.filter((p) => p !== 'nhất' || !found.some((q) => q !== p && q.includes('nhất')));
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

function main(): number {
  let bad = 0;
  for (const root of ['src/content', 'src/pages']) {
    for (const file of walk(root)) {
      const lines = readFileSync(file, 'utf8').split(/\r?\n/);
      lines.forEach((line, i) => {
        const hits = findClaims(line);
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
