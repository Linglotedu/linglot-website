/**
 * What a text on linglot.vn may not say, and the facts the site could not publish (AGENTS.md, sections 5
 * and 6; D-060). Everything that checks content uses this one list: the editor before it saves
 * (checks.js), tests/unit/content.test.ts on every content file, and scripts/check-claims.ts on the
 * page templates. So a save the editor accepts is a save that deploys.
 * Plain JavaScript, because the browser loads this file as it is.
 */

// Vietnamese phrases: matched as case-insensitive substrings.
const VI = ['duy nhất', 'tốt nhất', 'hàng đầu', 'uy tín nhất', 'cam kết', 'đảm bảo đầu ra', 'bao đậu', 'bao đỗ', '100%', 'nhất'];
// English: whole words only, so "stop" and "laptop" are not "top".
const EN = ['best', 'top', 'guarantee', 'guarantees', 'guaranteed'];
const SYMBOLS = ['#1'];

const norm = (/** @type {string} */ s) => s.normalize('NFC').toLowerCase();
const isWordChar = (/** @type {string | undefined} */ c) => !!c && /[\p{L}\p{N}_]/u.test(c);

/** @param {string} text @param {string} word */
function hasWord(text, word) {
  let i = text.indexOf(word);
  while (i !== -1) {
    if (!isWordChar(text[i - 1]) && !isWordChar(text[i + word.length])) return true;
    i = text.indexOf(word, i + 1);
  }
  return false;
}

/**
 * The banned phrases found in the text (each once). `names`: proper nouns from the content (see
 * NAME_FIELDS). The bare word "nhất" and "số 1" inside one of them are part of a name or a street
 * number ("THCS Thống Nhất", "Số 1 Lê Lợi"), not a claim (final review C7, FE2-3). Every other phrase
 * is still checked inside names.
 * @param {string} text
 * @param {readonly string[]} [names]
 * @returns {string[]}
 */
export function findClaims(text, names = []) {
  // "Giải Nhất" is the official name of a first prize, "ít nhất" (at least) and "thống nhất" (agree)
  // compare nobody: none of them is a claim.
  const t = norm(text).replace(/(?<!\p{L})(giải|ít|thống) nhất(?!\p{L})/gu, '$1');
  let unnamed = t;
  for (const n of names.map(norm).filter((x) => x.trim()).sort((a, b) => b.length - a.length)) {
    unnamed = unnamed.split(n).join(' ').split(n.replace(/(?<!\p{L})(giải|ít|thống) nhất(?!\p{L})/gu, '$1')).join(' ');
  }
  /** @type {string[]} */
  const found = [];
  for (const p of VI) {
    // "nhất" is only a claim as its own word; the longer phrases above already cover compounds.
    if (p === 'nhất' ? hasWord(unnamed, p) : t.includes(p)) found.push(p);
  }
  if (/số 1(?!\d)/u.test(unnamed)) found.push('số 1');
  for (const w of EN) if (hasWord(t, w)) found.push(w);
  for (const s of SYMBOLS) if (t.includes(s)) found.push(s);
  // Drop "nhất" when a longer phrase containing it already matched.
  return found.filter((p) => p !== 'nhất' || !found.some((q) => q !== p && q.includes('nhất')));
}

/** Wording the site never uses, in any text. tests/dist/copy.test.ts looks for the same on the built pages. */
export const WORDING = {
  price: /\d[\d.,]*\s?(?:đ|đồng|vnđ|vnd|k)(?![\p{L}\p{M}])|\d\s?(?:nghìn|ngàn|triệu)\s?(?:đồng|\/|một|mỗi)|(?<![\p{L}\p{M}])vnđ(?![\p{L}\p{M}])/iu,
  feeQuote: /báo phí|báo giá/i,
  // A blank left in brackets, or a word that stands in for text to come.
  blank: /\[[^\]]*\]|<[^>]*>|đang cập nhật|coming soon|\b(?:TODO|TBD|XXX|lorem)\b/iu,
  // "B1.7", "Toán 9.1": the names of running classes, not levels (D-057). Levels ("B2") and scores stay.
  classCode: /(?<![\p{L}\d.])[A-C][12]\.\d{1,2}(?!\d)|(?:Toán|Maths) \d{1,2}\.\d|mã lớp|class codes?/iu,
  student: /học viên/i,
  // A number of prizes typed by hand goes stale; the site writes the announced one itself (D-058).
  prizeCount:
    /(?<![\p{L}\d.–-])\d{1,3} (?:giải (?:HSG|học sinh giỏi|Nhất|Nhì|Ba|Khuyến khích)|(?:Nghệ An )?provincial (?:Maths|English) prizes?|(?:first|second|third) prizes?|honourable mentions?|(?:học sinh|students)(?: Linglot)? (?:đạt giải|won))/iu,
  allResults: /(?:tất cả|toàn bộ) (?:các )?(?:thành tích|giải)|\ball (?:our |the |student )*(?:results|prizes)\b/iu,
};

/**
 * Fields that hold a proper noun, by collection (by file for the settings). They may contain "nhất" or
 * "số 1", and of the wording rules only the one about unfinished text applies to them.
 * @type {Record<string, readonly string[]>}
 */
export const NAME_FIELDS = {
  results: ['student', 'school'],
  teachers: ['name'],
  quotes: ['child'],
  contact: ['email', 'address'],
  company: ['name', 'issuedBy', 'address', 'representative', 'licenceNumber', 'licenceIssuedBy', 'founderName'],
};

/**
 * Every text of an entry with the path of its field; list items share the path of their list.
 * @param {unknown} value
 * @param {string} [path]
 * @returns {[string, string][]}
 */
function texts(value, path = '') {
  if (typeof value === 'string') return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((v) => texts(v, path));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => texts(v, path ? `${path}.${k}` : k));
  return [];
}

/**
 * The proper nouns of an entry.
 * @param {string} kind the collection, or the file name of a settings file
 * @param {unknown} data
 */
export const namesIn = (kind, data) =>
  texts(data).filter(([path, s]) => NAME_FIELDS[kind]?.includes(path) && s.trim()).map(([, s]) => s.trim());

/** The exams a result can have: the options of its form in config.yml. */
export const EXAMS = ['HSG Toán', 'HSG Tiếng Anh', 'IELTS', 'Cambridge', 'English Challenge', 'Thi chuyên', 'Kỳ thi khác'];

/** @typedef {{ vi: string, en: string }} Message */

/** The part of a text around a word, short enough to recognise. @param {string} s @param {number} at */
function excerpt(s, at) {
  const from = Math.max(0, s.lastIndexOf(' ', Math.max(0, at - 24)));
  const cut = s.slice(from, at + 40).replace(/\s+/g, ' ').trim();
  return `${from ? '…' : ''}${at + 40 < s.length ? cut.replace(/ \S*$/, '…') : cut}`;
}

/**
 * What is wrong with one text.
 * @param {string} s
 * @param {{ quote: boolean, bio: boolean, name: boolean }} of what kind of text it is
 * @returns {Message[]}
 */
function wordingProblems(s, { quote, bio, name }) {
  /** @type {Message[]} */
  const out = [];
  const [claim] = findClaims(s, name ? [s] : []);
  if (claim) {
    const at = excerpt(s, Math.max(0, norm(s).indexOf(claim)));
    out.push(
      quote
        ? { vi: `“${at}”: website không dùng chữ “${claim}”, kể cả trong lời phụ huynh. Hãy bỏ đoạn đó và thay bằng dấu …`, en: `“${at}”: the website does not use “${claim}”, even in a parent’s words. Leave that part out and put … in its place.` }
        : { vi: `“${at}”: website không dùng chữ “${claim}”. Hãy viết lại bằng một sự thật cụ thể.`, en: `“${at}”: the website does not use “${claim}”. Give a plain fact instead.` },
    );
  }
  /** @param {RegExp} re @param {string} vi @param {string} en */
  const refuse = (re, vi, en) => {
    const m = re.exec(s);
    if (m) out.push({ vi: `“${excerpt(s, m.index)}”: ${vi}`, en: `“${excerpt(s, m.index)}”: ${en}` });
  };
  refuse(WORDING.blank, 'chỗ này chưa viết xong. Chưa có thông tin thì để trống ô.', 'this is not finished. If you do not have the information yet, leave the box empty.');
  if (name) return out;
  refuse(WORDING.price, 'website không ghi số tiền. Hãy mời bố mẹ nhắn Zalo để hỏi học phí.', 'the website gives no amounts of money. Invite parents to ask about fees on Zalo.');
  refuse(WORDING.classCode, 'website không ghi mã lớp. Hãy viết trình độ (B1, B2…) hoặc khối lớp.', 'the website shows no class codes. Give the level (B1, B2…) or the grade.');
  if (quote) return out;
  refuse(WORDING.feeQuote, 'hãy viết “nhắn Zalo để biết học phí”.', 'do not use “báo phí” or “báo giá”. Write “nhắn Zalo để biết học phí” (message us on Zalo about fees).');
  refuse(WORDING.student, 'hãy viết “học sinh” thay cho “học viên”.', 'write “học sinh” (school student), not “học viên” (course member).');
  if (bio) return out;
  refuse(WORDING.prizeCount, 'số giải do website tự ghi, lấy từ mục Thông tin chung, Số liệu thành tích. Hãy bỏ con số ở đây.', 'the website adds the number of prizes itself, from Totals in General information. Remove the number from this text.');
  refuse(WORDING.allResults, 'website chỉ đăng một phần thành tích. Hãy viết “thành tích nổi bật”.', 'the website lists only some of the results. Write “highlights” or “results”.');
  return out;
}

/** A date typed as "31/12/2026", "12/2026" or "2026", or as files had it before, "2026-12". @param {string} typed */
function dateProblem(typed, today = new Date()) {
  const parts = typed.trim().split(/\s*[/.-]\s*/).map(Number);
  const [y, m, d] = parts[0] > 31 ? parts : parts.reverse();
  const real = new Date(y, (m || 1) - 1, d || 1);
  if (real.getMonth() !== (m || 1) - 1 || real.getDate() !== (d || 1)) return { vi: `Không có ngày ${typed.trim()}. Hãy xem lại Tháng thi.`, en: `There is no such date as ${typed.trim()}. Check the exam month.` };
  // A day of grace: the check also runs on a server whose clock is hours behind Vietnam.
  if (real.getTime() > today.getTime() + 864e5) return { vi: `${typed.trim()} chưa tới. Hãy xem lại Tháng thi.`, en: `${typed.trim()} is still to come. Check the exam month.` };
}

const SURNAME = /^(?:Nguyễn|Trần|Lê|Phạm|Hoàng|Huỳnh|Phan|Vũ|Võ|Đặng|Bùi|Đỗ|Hồ|Ngô|Đinh|Trương|Thái|Cao|Lương)\s+\S+\s+\S+/u;

/**
 * Facts that do not fit together, by collection.
 * @param {string} kind
 * @param {any} d the Vietnamese half, or the whole of a file without halves
 * @param {Date} [today]
 * @returns {(Message | undefined | false)[]}
 */
function factProblems(kind, d, today) {
  if (kind === 'results') {
    const hsg = String(d.exam ?? '').startsWith('HSG');
    const date = String(d.date ?? '');
    const s = d.exam === 'IELTS' && d.scores;
    // The overall band is the average of the four skills, rounded to the nearest half (a quarter rounds up).
    const band = s && (Math.round(((s.L + s.R + s.W + s.S) / 4) * 2) / 2).toFixed(1);
    return [
      // History can bring back a version from before 25/12/2026, when the files held codes such as "hsg-toan".
      d.exam !== undefined && !EXAMS.includes(d.exam) && { vi: 'Bản cũ này ghi kỳ thi theo cách khác. Hãy chọn lại Kỳ thi.', en: 'This older version names the exam in another way. Choose the exam again.' },
      hsg && d.prize === 'Quán quân' && { vi: 'Kỳ thi HSG không có giải Quán quân. Hãy chọn Giải Nhất.', en: 'An HSG competition has no champion. Choose Giải Nhất (first).' },
      hsg && /^\s*\d{4}\s*$/.test(date) && { vi: 'Giải HSG cần cả tháng thi, ví dụ 12/2026.', en: 'An HSG prize needs the month too, for example 12/2026.' },
      date ? dateProblem(date, today) : undefined,
      band && band !== d.overall && { vi: `Điểm bốn kỹ năng tính ra IELTS ${band}, không phải ${d.overall}. Hãy xem lại điểm.`, en: `The four skill scores make IELTS ${band}, not ${d.overall}. Check the scores.` },
    ];
  }
  if (kind === 'quotes') {
    return [SURNAME.test(String(d.child ?? '').trim()) && { vi: `“${d.child}”: chỉ ghi tên gọi của con, không ghi họ.`, en: `“${d.child}”: write the child’s first name only.` }];
  }
  if (kind === 'teachers') {
    return [d.shown === true && !(d.role?.trim() && d.subjects?.length) && { vi: 'Muốn hiện thầy cô trên website, hãy điền Môn dạy và Vai trò.', en: 'To show the teacher on the website, fill in Subjects and Role.' }];
  }
  if (kind === 'contact') {
    const bad = (d.phones ?? []).find((/** @type {string} */ p) => !/^(?:\+?84|0)(?:[35789]\d{8}|2\d{9})$/.test(String(p).replace(/[\s.()-]/g, '')));
    return [bad !== undefined && { vi: `Số “${bad}” chưa đủ hoặc chưa đúng. Hãy viết đủ số, ví dụ 0961704435.`, en: `“${bad}” is not a phone number. Write it in full, for example 0961704435.` }];
  }
  if (kind === 'totals') {
    return ['maths', 'english'].map((k) => {
      const [from, to] = String(d[k]?.year ?? '').split(/\s*[-–]\s*/).map(Number);
      return !!to && to !== from + 1 && { vi: `Năm học “${d[k].year}” không phải hai năm liền nhau.`, en: `“${d[k].year}” is not a school year: the two years must follow each other.` };
    });
  }
  return [];
}

/**
 * Everything that would stop an entry from being published, in words for the person who wrote it.
 * @param {{ collection: string, slug: string, vi: any, en?: any }} entry
 * @param {Date} [today]
 * @returns {Message[]}
 */
export function problems({ collection, slug, vi, en }, today) {
  const kind = collection === 'settings' ? slug : collection;
  /** @type {Message[]} */
  const found = [];
  for (const [half, side] of /** @type {const} */ ([[vi, false], [en, true]])) {
    for (const [path, typed] of texts(half ?? {})) {
      if (path === 'photo' || /^\s*https:\/\//.test(typed)) continue;
      // The one blank that is meant: the site puts the address there (withAddress, src/lib/identity.ts).
      const s = slug === 'about' && path === 'lead' ? typed.replace(/\[(địa chỉ|address)\]/giu, '$1') : typed;
      const is = { quote: kind === 'quotes', bio: kind === 'teachers', name: !!NAME_FIELDS[kind]?.includes(path) };
      const here = s && !s.trim() ? [{ vi: 'Có ô chỉ gồm dấu cách. Hãy viết nội dung hoặc xóa trống ô đó.', en: 'A box contains only spaces. Type something in it or clear it.' }] : wordingProblems(s, is);
      found.push(...(side ? here.map((m) => ({ vi: `Phần tiếng Anh – ${m.vi}`, en: `English text – ${m.en}` })) : here));
    }
  }
  for (const p of factProblems(kind, vi ?? {}, today)) if (p) found.push(p);
  return found;
}
