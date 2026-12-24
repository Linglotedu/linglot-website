/**
 * The rules the editor checks before it saves (public/admin/cms/rules.js, D-060). A refusal is read by a
 * person in the middle of their work: it quotes the place and says what to write instead.
 */
import { describe, expect, it } from 'vitest';
import { namesIn, problems } from '../../public/admin/cms/rules.js';

const TODAY = new Date('2026-12-25T05:00:00Z');
type Half = Record<string, unknown>;
const vi = (collection: string, slug: string, data: Half, en?: Half) => problems({ collection, slug, vi: data, en }, TODAY).map((p) => p.vi);
const page = (text: string, en?: string) => vi('pages', 'home', { lead: text }, en === undefined ? undefined : { lead: en });

describe('wording', () => {
  it.each([
    ['Trung tâm tốt nhất Nghệ An', /không dùng chữ “tốt nhất”/],
    ['Cam kết đầu ra', /không dùng chữ “cam kết”/],
    ['The best teachers in Vinh', /không dùng chữ “best”/],
    ['Học phí 500k một buổi', /không ghi số tiền/],
    ['Khóa học 2.500.000đ', /không ghi số tiền/],
    ['Mỗi buổi 200 nghìn đồng', /không ghi số tiền/],
    ['Lớp B1.7 học thứ Hai', /không ghi mã lớp/],
    ['Lớp Toán 9.1 còn chỗ', /không ghi mã lớp/],
    ['Địa chỉ đang cập nhật', /chưa viết xong/],
    ['Giờ học: [điền sau]', /chưa viết xong/],
    ['Học trực tiếp tại [địa chỉ].', /chưa viết xong/],
    ['<b>Tiếng Anh</b> cho học sinh', /chưa viết xong/],
    ['Nhắn Zalo để được báo giá', /“nhắn Zalo để biết học phí”/],
    ['Các học viên lớp 9', /“học sinh” thay cho “học viên”/],
    ['Đạt 12 giải HSG Toán', /số giải do website tự ghi/],
    ['Toàn bộ thành tích của Linglot', /“thành tích nổi bật”/],
    ['   ', /chỉ gồm dấu cách/],
  ])('refuses "%s"', (text, why) => {
    const found = page(text);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatch(why);
  });

  it.each([
    'Tiếng Anh và Toán lớp 6–12, online và tại Vinh',
    'Giải Nhất HSG Toán; IELTS 8.0, Reading 9.0',
    'Bố mẹ báo trước ít nhất một ngày, hai bên thống nhất lịch học bù.',
    'Theo khóa, mỗi khóa 20 buổi, mỗi buổi 120 phút',
    'Trình độ B1 hoặc B2, học 2–3 buổi mỗi tuần',
    'Đề thi 50 câu, làm trong 90 phút',
    'Lớp còn chỗ. Nếu có thể, bố mẹ gửi bài kiểm tra gần đây.',
    'Con được 9 điểm; lớp 10 đến 25 học sinh',
    '',
  ])('accepts "%s"', (text) => {
    expect(page(text)).toEqual([]);
  });

  it('quotes the words around the mistake, and says when it is in the English text', () => {
    expect(page('Linglot dạy Tiếng Anh và Toán cho học sinh lớp 6 đến lớp 12, học phí 500k một buổi, học online hoặc trực tiếp.')[0]).toMatch(/^“….*500k.*…”: website/);
    expect(page('Lớp nhỏ', 'Top teachers')).toEqual([expect.stringMatching(/^Phần tiếng Anh – “Top teachers”: website/)]);
    expect(page('Lớp nhỏ', '  ')).toEqual([expect.stringMatching(/^Phần tiếng Anh – Có ô chỉ gồm dấu cách/)]);
    expect(problems({ collection: 'pages', slug: 'home', vi: {}, en: { lead: 'Top teachers' } })[0].en).toMatch(/^English text – “Top teachers”: the website does not use “top”/);
  });

  it('knows the one place where the site fills in the address itself', () => {
    expect(vi('pages', 'about', { lead: 'Học trực tiếp tại [địa chỉ].' }, { lead: 'Classes at [address].' })).toEqual([]);
    expect(vi('pages', 'about', { lead: 'Học tại [số nhà].' })).toHaveLength(1);
    expect(vi('pages', 'about', { title: 'Linglot, [địa chỉ]' })).toHaveLength(1);
  });

  it('looks inside lists and groups', () => {
    expect(vi('pages', 'about', { ways: [{ h: 'Lớp nhỏ', p: 'Kèm sát từng con' }, { h: 'Thầy cô hàng đầu', p: 'x' }] })).toHaveLength(1);
    expect(vi('settings', 'classes', { notes: ['Có ghi hình', 'Mã lớp B2.10'] })).toHaveLength(1);
  });

  it('leaves names, links and photos alone, but not a claim put next to a name', () => {
    expect(vi('results', 'a', { student: 'Lê Nhất Huy', school: 'THCS Số 1 Vinh', exam: 'HSG Toán', prize: 'Giải Nhất', date: '12/2026', sourceUrl: 'https://www.facebook.com/x/posts/top' })).toEqual([]);
    expect(vi('settings', 'contact', { phones: ['0961704435'], address: 'Số 1 Lê Lợi, Vinh' })).toEqual([]);
    expect(vi('teachers', 'a', { name: 'Nguyễn Nhất Linh', photo: '../../assets/uploads/top.webp' })).toEqual([]);
    // A name still to be filled in is not a name.
    for (const name of ['<tên công ty>', '[Tên công ty]', 'Đang cập nhật']) expect(vi('settings', 'company', { name }), name).toHaveLength(1);
    expect(vi('results', 'a', { student: 'Lê Huy, học sinh tốt nhất', exam: 'IELTS', date: '12/2026' })).toHaveLength(1);
    expect(vi('settings', 'classes', { hours: 'Trung tâm số 1' })).toHaveLength(1);
  });

  it('lets a parent speak in their own words, short of a claim or a price', () => {
    const quote = (text: string) => vi('quotes', 'an', { child: 'An', text });
    expect(quote('Cảm ơn thầy cô đã báo giá, con là học viên cũ, đạt 2 giải HSG.')).toEqual([]);
    expect(quote('Đây là trung tâm tốt nhất')[0]).toMatch(/kể cả trong lời phụ huynh.*thay bằng dấu …/);
    expect(quote('Học phí 500k rất hợp lý')).toHaveLength(1);
  });

  it('lets a teacher give the prizes of their own students', () => {
    expect(vi('teachers', 'a', { name: 'Trần Thị Mai', bio: 'Cô có 5 giải Nhất cấp tỉnh.' })).toEqual([]);
    expect(vi('teachers', 'a', { name: 'Trần Thị Mai', bio: 'Cô dạy học viên lớp 9.' })).toHaveLength(1);
  });
});

describe('facts that do not fit together', () => {
  const result = (x: Half) => vi('results', 'a', { student: 'Trần Văn Bình', consent: true, ...x });
  const hsg = { exam: 'HSG Toán', prize: 'Giải Nhì', date: '12/2026' };

  it('an HSG prize has a month and no champion', () => {
    expect(result(hsg)).toEqual([]);
    expect(result({ ...hsg, date: '2026' })).toEqual([expect.stringContaining('cần cả tháng thi')]);
    expect(result({ ...hsg, prize: 'Quán quân' })).toEqual([expect.stringContaining('Hãy chọn Giải Nhất')]);
    expect(result({ exam: 'English Challenge', prize: 'Quán quân', season: 9, date: '2026' })).toEqual([]);
  });

  it('a result brought back from before 25/12/2026, when files named exams differently, has its exam chosen again', () => {
    for (const exam of ['hsg-toan', 'ielts', 'cambridge']) expect(result({ exam, date: '2026-12' }), exam).toEqual([expect.stringContaining('Hãy chọn lại Kỳ thi')]);
  });

  it.each([['31/2/2026'], ['30/2/2026'], ['29/2/2026'], ['31/4/2026'], ['2026-02-31']])('%s is no date', (date) => {
    expect(result({ ...hsg, date })).toEqual([expect.stringContaining('Không có ngày')]);
  });
  it('an exam that is still to come has no result', () => {
    expect(result({ ...hsg, date: '1/2027' })).toEqual([expect.stringContaining('chưa tới')]);
    expect(result({ ...hsg, date: '28/12/2026' })).toEqual([expect.stringContaining('chưa tới')]);
    for (const date of ['25/12/2026', '26/12/2026', '12/2026', '2026-12-05', '2026-12']) expect(result({ ...hsg, date }), date).toEqual([]);
  });

  it('an IELTS score is the average of its four skills, to the nearest half', () => {
    const ielts = (overall: string, L: number, R: number, W: number, S: number) => result({ exam: 'IELTS', overall, date: '2026', scores: { L, R, W, S } });
    expect(ielts('8.0', 8, 9, 7, 7)).toEqual([]); // 7.75
    expect(ielts('7.5', 7.5, 8, 7, 6.5)).toEqual([]); // 7.25
    expect(ielts('6.0', 6.5, 6, 6, 6)).toEqual([]); // 6.125
    expect(ielts('8.0', 7, 8, 6.5, 7)).toEqual([expect.stringContaining('IELTS 7.0, không phải 8.0')]);
    expect(result({ exam: 'IELTS', overall: '8.0', date: '2026' })).toEqual([]);
  });

  it('a parent\'s words name the child without a surname', () => {
    expect(vi('quotes', 'a', { child: 'Lê Mai Chi', text: 'Cảm ơn' })).toEqual([expect.stringContaining('không ghi họ')]);
    for (const child of ['Mai Chi', 'Hà Vi', 'Thùy Dương', 'Lê Na']) expect(vi('quotes', 'a', { child, text: 'Cảm ơn' }), child).toEqual([]);
  });

  it('a teacher on the site has a role and a subject', () => {
    const t = { name: 'Trần Thị Mai', role: 'Giáo viên Toán', subjects: ['Toán'], shown: true };
    expect(vi('teachers', 'a', t)).toEqual([]);
    expect(vi('teachers', 'a', { name: 'Trần Thị Mai', shown: false })).toEqual([]);
    for (const x of [{ role: ' ' }, { role: undefined }, { subjects: [] }, { subjects: undefined }]) expect(vi('teachers', 'a', { ...t, ...x }).join(), JSON.stringify(x)).toContain('Môn dạy và Vai trò');
  });

  it('a phone number has all its digits', () => {
    const phones = (...x: string[]) => vi('settings', 'contact', { phones: x });
    expect(phones('096 170 44 35', '0869.026.403', '+84 961 704 435', '02383 123 456')).toEqual([]);
    for (const bad of ['096170443', '961704435', 'Zalo', '0961 704 435 6', '0238 312 345', '0161 704 435']) expect(phones(bad), bad).toEqual([expect.stringContaining('chưa đủ hoặc chưa đúng')]);
  });

  it('a school year is two years in a row', () => {
    expect(vi('settings', 'totals', { maths: { year: '2026–2027' }, english: { year: '2026-2027' } })).toEqual([]);
    expect(vi('settings', 'totals', { maths: { year: '2026–2028' } })).toEqual([expect.stringContaining('không phải hai năm liền nhau')]);
  });
});

it('namesIn gives the proper nouns of an entry, for the checks on the built pages', () => {
  expect(namesIn('company', { name: 'Công ty A', taxCode: '1', licenceIssuedBy: 'Sở B', founderName: ' Cô Hà ' })).toEqual(['Công ty A', 'Sở B', 'Cô Hà']);
  expect(namesIn('faq', { q: 'x' })).toEqual([]);
});
