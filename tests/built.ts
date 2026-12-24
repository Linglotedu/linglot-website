/**
 * The built pages as text, for tests/dist. A save in the editor must never fail a check of the deploy
 * (D-060): the editor refuses what its rules forbid, and tests/unit/content.test.ts holds every file to
 * the same rules. So a wording check on the pages reads `own`, the words written in the code, and a
 * check on a text from the editor takes its expectation from the content file.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { PRIZES, prizeShort } from '../src/lib/results';
import { entries, isTyped, linesOf, valuesOfEntry, type Entry } from './cms';

export const DIST = join(process.cwd(), 'dist');

export const decode = (s: string) =>
  s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&amp;/g, '&');
/** Plain spaces, whatever the page uses to keep words together. */
export const flat = (s: string) => s.replace(/\u2060/g, '').replace(/[\s\u00a0]+/g, ' ').trim();

/** The pieces of a page or of a part of it: the text between two tags, then description, alt and aria-label texts. */
const pieces = (html: string) =>
  [
    ...html.replace(/<!--[\s\S]*?-->|<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ').split(/<[^>]+>/),
    ...[...html.matchAll(/\s(?:content|alt|aria-label|title|placeholder)="([^"]*)"/g)].map((m) => `. ${m[1]}`),
  ].map((x) => flat(decode(x))).filter(Boolean);
/** What a page says. */
export const textOf = (html: string) => pieces(html).join(' ');

const everything = () => true;
const typed = new Map<(e: Entry) => boolean, Set<string>>();
/** An address in the middle of a sentence starts with a small letter ("tại số 1 …"). */
const midSentence = (s: string) => s[0].toLowerCase() + s.slice(1);
function typedIn(of: (e: Entry) => boolean) {
  if (!typed.has(of)) typed.set(of, new Set(entries().filter(of).flatMap(valuesOfEntry).filter(isTyped).flatMap((v) => linesOf(v.value)).map(flat).filter(Boolean).flatMap((s) => [s, midSentence(s)]).sort((a, b) => b.length - a.length)));
  return typed.get(of)!;
}
/**
 * What a page says in words written in the code: without the texts typed in the editor (in every entry,
 * or in the entries `of` picks). A short one ("Toán") counts only where it stands alone, and so does
 * the prize in a list of winners ("Nhất").
 */
const prizes = PRIZES.map((p) => prizeShort(p, 'vi'));
export function ownText(html: string, of: (e: Entry) => boolean = everything) {
  const texts = typedIn(of);
  const long = [...texts].flatMap((t) => t.split(/\[[^\]]*\]/)).filter((t) => t.length > 11);
  return pieces(html).map((x) => (texts.has(x.replace(/^\. /, '')) || prizes.includes(x) ? '¦' : long.reduce((t, s) => t.replaceAll(s, '¦'), x))).join(' ');
}

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    // The editor (dist/admin/) is a separate app, not a page of the site.
    e.isDirectory() ? (e.name === 'admin' ? [] : files(join(dir, e.name))) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
  );
export const builtPages = () =>
  files(DIST).map((f) => {
    const html = readFileSync(f, 'utf8');
    return { page: relative(DIST, f).replace(/\\/g, '/'), html, text: textOf(html), own: ownText(html), en: /<html[^>]*lang="en"/.test(html) };
  });
