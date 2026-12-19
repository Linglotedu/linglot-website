/**
 * Keeps Vietnamese two-syllable words together in headings (critique item 17). Headings use
 * text-wrap: balance, which may break between the syllables of one word ("Kiểm tra trình / độ qua
 * Zoom"); to a Vietnamese reader that looks careless. At build time, src/middleware.ts runs
 * `bindHeadings` over every page, which swaps the space inside each listed word for U+00A0 in
 * the text of h1, h2 and h3. Only whole words match, in any letter case ("HỌC SINH" too).
 */
export const NBSP = '\u00A0';
/** Invisible; keeps a number range such as "6–12" on one line ("lớp 6– / 12" looked broken). */
export const WJ = '\u2060';

/** Two-syllable words that headings on this site use; add to it when a new heading splits one. */
export const COMPOUNDS = [
  'trình độ', 'kiểm tra', 'đăng ký', 'tin nhắn', 'học sinh', 'thầy cô', 'học phí', 'chuyên Toán',
  'thi chuyên', 'Tiếng Anh', 'bố mẹ', 'phụ huynh', 'giáo viên', 'thành tích', 'liên hệ', 'lịch học',
  'hỏi đáp', 'đội ngũ', 'kết quả', 'Nghệ An', 'buổi học', 'lớp học', 'miễn phí', 'trực tiếp',
  'chương trình', 'thế nào', 'năm học', 'bảng vàng', 'sáng lập', 'bảo mật', 'pháp lý', 'hoàn phí',
  'học bù', 'sĩ số', 'mã lớp', 'cảm ơn', 'ôn thi', 'mỗi lớp',
];

const L = '[\\p{L}\\p{M}]';
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PATTERN = new RegExp(
  `(?<!${L})(?:${COMPOUNDS.map((w) => w.split(' ').map(escape).join('[ \\t\\n]+')).join('|')})(?!${L})`,
  'giu',
);

/**
 * Binds every listed word in a plain text with a no-break space. Words that overlap ("thi chuyên"
 * and "chuyên Toán" in "thi chuyên Toán") are all bound, so a second run changes nothing.
 */
export function bindCompounds(text: string): string {
  let out = text;
  for (let prev = ''; prev !== out; ) {
    prev = out;
    out = out.replace(PATTERN, (m) => m.replace(/[ \t\n]+/g, NBSP));
  }
  // "lớp 6–12", "lớp 10": a class number stays with "lớp" (the /toan H1 split "mỗi / lớp 3–5").
  out = out.replace(new RegExp(`(?<!${L})(lớp)[ \\t\\n]+(?=\\d)`, 'giu'), `$1${NBSP}`);
  return out.replace(/(\d)–(?=\d)/g, `$1${WJ}–${WJ}`);
}

/** Applies `bindCompounds` to the text (never the tags or attributes) inside every h1–h3 of a page. */
export function bindHeadings(html: string): string {
  return html.replace(/<(h[1-3])\b([^>]*)>([\s\S]*?)<\/\1>/gi, (_, tag: string, attrs: string, inner: string) => {
    const body = inner
      .split(/(<[^>]*>)/)
      .map((part) => (part.startsWith('<') ? part : bindCompounds(part)))
      .join('');
    return `<${tag}${attrs}>${body}</${tag}>`;
  });
}
