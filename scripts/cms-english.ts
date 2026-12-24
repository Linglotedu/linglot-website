/**
 * The editor in English (D-060): config.en.yml is config.yml with English words, made by copy-cms.mjs and
 * loaded by language.js for anyone who does not use the editor in Vietnamese. Fields carry their English in
 * config.yml, because the English side of a form shows it too; WORDS has what Sveltia takes in one language.
 */
export const WORDS: Record<string, string> = {
  'Linglot · Sửa nội dung website': 'Linglot · Website editor',
  'Thêm {{collection}}: {{slug}}': 'Add {{collection}}: {{slug}}',
  'Sửa {{collection}}: {{slug}}': 'Change {{collection}}: {{slug}}',
  'Xóa {{collection}}: {{slug}}': 'Delete {{collection}}: {{slug}}',
  'Tải ảnh lên: {{path}}': 'Upload image: {{path}}',
  'Xóa ảnh: {{path}}': 'Delete image: {{path}}',

  // After "Add" on the button under a list.
  'bằng cấp': 'qualification',
  'số điện thoại': 'phone number',
  'ghi chú': 'note',
  'khóa học': 'course',
  mục: 'point',
  bước: 'step',

  'Thành tích nổi bật': 'Notable results',
  'thành tích': 'result',
  'Website tự viết tên kết quả bằng tiếng Việt, tiếng Anh và xếp theo kỳ thi. Dấu ★ là thành tích được ưu tiên lên trang chủ.':
    'The website writes the name of each result in both languages and sorts them by exam. ★ marks the ones shown first on the home page.',
  'Kỳ thi': 'Exam',
  // Stored in Vietnamese and shown so in the lists; the English is an explanation.
  'HSG Toán': 'HSG Toán',
  'HSG Tiếng Anh': 'HSG Tiếng Anh',
  'Thi chuyên': 'Thi chuyên (specialised school entrance)',
  'Kỳ thi khác': 'Kỳ thi khác (another exam)',
  'Quán quân': 'Quán quân (champion)',
  'Giải Nhất': 'Giải Nhất (first)',
  'Giải Nhì': 'Giải Nhì (second)',
  'Giải Ba': 'Giải Ba (third)',
  'Giải Khuyến khích': 'Giải Khuyến khích (honourable mention)',
  'Viết tháng và năm, ví dụ 12/2026.': 'Write the month and year, for example 12/2026.',
  'Chép cả đường link, bắt đầu bằng https://': 'Copy the whole link, starting with https://',
  'Rồi, gia đình đã đồng ý': 'Yes, the family has agreed',

  'Giáo viên': 'Teachers',
  'giáo viên': 'teacher',
  'Chỉ nhập bằng cấp, ảnh và lời của thầy cô khi thầy cô đã đồng ý.': 'Add a teacher’s qualifications, photo and words only once they have agreed.',
  "{{name}}{{shown | ternary('', ' (chưa hiện trên website)')}}": "{{name}}{{shown | ternary('', ' (not on the website yet)')}}",
  'Tiếng Anh': 'English',
  Toán: 'Maths',
  'Mỗi ô một bằng cấp kèm năm, ví dụ IELTS 8.5 (2024).': 'One per box, with its year, for example IELTS 8.5 (2024).',

  'Cảm nhận phụ huynh': 'What parents say',
  'cảm nhận': 'quote',
  'Hiện ở trang chủ và trang Thành tích nổi bật. Bấm “Sắp xếp lại” để đổi thứ tự.': 'Shown on the home page and the results page. Press “Reorder” to change the order.',
  '{{from}} của {{child}}': '{{child}} · {{from}}',
  Mẹ: 'Mẹ (mother)',
  Bố: 'Bố (father)',
  'Phụ huynh': 'Phụ huynh (parent)',
  'Chép đúng lời phụ huynh. Bỏ bớt đoạn nào thì thay bằng dấu …': 'The parent’s exact words. Put … where you leave something out.',
  'Rồi, người viết đã đồng ý': 'Yes, the writer has agreed',

  'Câu hỏi thường gặp': 'FAQ',
  'câu hỏi': 'question',
  'Mọi câu hỏi đều hiện ở trang Câu hỏi thường gặp, theo thứ tự này. Bấm “Sắp xếp lại” để đổi thứ tự.': 'All of them are on the FAQ page, in this order. Press “Reorder” to change it.',
  'Xuống dòng để tách đoạn.': 'Start a new line for a new paragraph.',
  'Thi chuyên và HSG Tiếng Anh': 'Entrance exams and competitions',
  'Học online': 'Online classes',
  'Liên hệ': 'Contact',

  'Thông tin chung': 'General information',
  'thông tin': 'information',
  'Ô nào để trống thì website bỏ dòng đó.': 'Where a box is empty, the website leaves that line out.',
  'Chỉ ghi chữ số, ví dụ 0961704435.': 'Digits only, for example 0961704435.',
  'Lịch học và học phí': 'Lessons and fees',
  'Chỉ ghi số phút, ví dụ 90.': 'Minutes only, for example 90.',
  'Chỉ ghi số phút, ví dụ 5.': 'Minutes only, for example 5.',
  'Viết số buổi, ví dụ 2 hoặc 1–2.': 'Write a number or a range, for example 2 or 1–2.',
  'Số liệu thành tích': 'Totals',
  'Viết như 2026–2027.': 'Write it like 2026–2027.',
  'Viết như 2026.': 'Write it like 2026.',
  Nghe: 'Listening',
  Nói: 'Speaking',
  Đọc: 'Reading',
  Viết: 'Writing',
  'Công ty': 'Company',
  'Chỉ ghi chữ số.': 'Digits only.',
  'Bốn chữ số, ví dụ 2019.': 'Four digits, for example 2019.',
  'Người sáng lập': 'Founder',

  'Chữ trên các trang': 'Page texts',
  trang: 'page',
  'Mỗi mục là một trang của website. Các ô xếp theo thứ tự trên trang.': 'One entry for each page of the website. The boxes follow the order of the page.',
  'Trang chủ': 'Home',
  'Nội dung': 'Text',
  'Trong danh sách': 'In lists',
  'Trên Google': 'On Google',
  'Luyện thi chuyên Anh và HSG Tiếng Anh': 'English for entrance exams and competitions',
  'Luyện thi IELTS': 'IELTS preparation',
  'Giới thiệu': 'About us',
  'Lịch học và đăng ký': 'Timetable and sign-up',

  'Phần dùng chung': 'Shared blocks',
  'phần dùng chung': 'shared block',
  'Những phần có ở nhiều trang. Sửa một lần, mọi trang đổi theo.': 'Blocks that appear on several pages. Change one here and every page follows.',
  'Nút và form đăng ký': 'Sign-up button and form',
  'Kiểm tra trình độ': 'Placement test',
  'Quy trình học': 'How it works',
  'Nhận xét mẫu sau buổi học': 'Example of feedback after a lesson',
  'Tiêu đề các mục': 'Headings',
};

function english(text: string): string {
  if (text in WORDS) return WORDS[text];
  // "IELTS", "Email" and "{{q}}" are the same in both; anything with an accent needs its English.
  if (/^[\x20-\x7e·★]*$/.test(text)) return text;
  throw new Error(`scripts/cms-english.ts has no English for "${text}"`);
}

type Settings = Record<string, any>;

/** The same settings in English: what a form asks for and how it is stored do not change. */
export function inEnglish(node: unknown, key = ''): unknown {
  if (key === 'options') return (node as unknown[]).map((o) => (typeof o === 'string' ? { label: english(o), value: o } : inEnglish(o)));
  if (key === 'pattern') return [(node as string[])[0], english((node as string[])[1])];
  if (key === 'commit_messages') return Object.fromEntries(Object.entries(node as Settings).map(([k, v]) => [k, english(v)]));
  if (Array.isArray(node)) return node.map((x) => inEnglish(x));
  if (!node || typeof node !== 'object') return node;
  const from = node as Settings;
  const to: Settings = Object.fromEntries(Object.entries(from).map(([k, v]) => [k, inEnglish(v, k)]));
  for (const k of ['label', 'label_singular', 'hint', 'description', 'summary', 'app_title']) {
    if (typeof from[k] === 'string') to[k] = from[`${k}_localized`]?.en ?? english(from[k]);
  }
  // The hint of the Vietnamese side, where the one of the English side says something else.
  if (from.hint in WORDS && from.hint_localized) to.hint_localized = { vi: WORDS[from.hint], en: from.hint_localized.en };
  return to;
}
