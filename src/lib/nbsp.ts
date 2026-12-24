/**
 * Keeps Vietnamese two-syllable words together in headings (critique item 17). Headings use
 * text-wrap: balance, which may break between the syllables of one word ("Kiểm tra trình / độ qua
 * Zoom"); to a Vietnamese reader that looks careless. At build time, src/middleware.ts runs
 * `bindHeadings` over every page, which swaps the space inside each listed word for U+00A0 in
 * the text of h1, h2 and h3. Only whole words match, in any letter case ("HỌC SINH" too).
 * `bindNumbers` keeps a number range ("10–25", "14h–22h") and a count with its noun ("60 phút",
 * "2 honourable mentions") on one line in the rest of the page. No line starts with a separator dot.
 */
export const NBSP = '\u00A0';
/** Invisible; keeps a number range such as "6–12" on one line ("lớp 6– / 12" looked broken). */
export const WJ = '\u2060';

/** Two-syllable words that headings on this site use; add to it when a new heading splits one. */
export const COMPOUNDS = [
  'trình độ', 'kiểm tra', 'đăng ký', 'tin nhắn', 'học sinh', 'thầy cô', 'học phí', 'chuyên Toán',
  'thi chuyên', 'Tiếng Anh', 'bố mẹ', 'phụ huynh', 'giáo viên', 'thành tích', 'nổi bật', 'liên hệ', 'lịch học',
  'hỏi đáp', 'đội ngũ', 'kết quả', 'Nghệ An', 'buổi học', 'lớp học', 'miễn phí', 'trực tiếp',
  'chương trình', 'thế nào', 'năm học', 'bảng vàng', 'sáng lập', 'bảo mật', 'pháp lý', 'hoàn phí',
  'học bù', 'sĩ số', 'cảm ơn', 'ôn thi', 'mỗi lớp', 'quy trình', 'cảm nhận', 'câu hỏi', 'thường gặp',
  'thông tin', 'đối tượng', 'giờ học', 'địa điểm', 'theo dõi', 'tiến độ', 'giới thiệu', 'điện thoại',
  'củng cố', 'nền tảng', 'tốt nghiệp', 'an toàn',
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
  return joinNumbers(out);
}

/** What the site counts; the number before one of these never ends a line alone ("· 2 / honourable mentions"). */
const COUNTED = ['giải', 'phút', 'giờ', 'buổi', 'học sinh', 'bạn', 'minutes', 'hours', 'lessons', 'students', 'second', 'third', 'honourable'];
const COUNT = new RegExp(`(\\d) (${COUNTED.map((w) => w.replace(' ', `[ ${NBSP}]`)).join('|')})(?!${L})`, 'gu');

/**
 * "6–12", "14h–22h", "8am–10pm": no line break on either side of the dash; "60 phút": none after the
 * number; "Nghệ An · 2026": the dot stays at the end of its line.
 */
const joinNumbers = (text: string) =>
  text
    .replace(/(\d(?:h|am|pm)?)–(?=\d)/g, `$1${WJ}–${WJ}`)
    .replace(COUNT, (_, digit: string, noun: string) => `${digit}${NBSP}${noun.replace(' ', NBSP)}`)
    .replace(/[ \t\n]+·(?=[ \t\n])/g, `${NBSP}·`);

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

/** Applies `joinNumbers` to the text of the whole body, but never to tags, attributes, scripts, styles or drawings. */
export function bindNumbers(html: string): string {
  const start = html.search(/<body\b/i);
  if (start < 0) return html;
  const body = html
    .slice(start)
    .split(/(<(?:script|style|svg|textarea)\b[\s\S]*?<\/(?:script|style|svg|textarea)>|<[^>]*>)/i)
    .map((part) => (part.startsWith('<') ? part : joinNumbers(part)))
    .join('');
  return html.slice(0, start) + body;
}
