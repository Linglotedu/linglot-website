import { describe, expect, it } from 'vitest';
import { bindCompounds, bindHeadings, bindNumbers, NBSP, WJ } from '../../src/lib/nbsp';

describe('binding Vietnamese words in headings (critique item 17)', () => {
  it('joins the syllables of listed words with a no-break space', () => {
    expect(bindCompounds('Kiểm tra trình độ qua Zoom')).toBe(`Kiểm${NBSP}tra trình${NBSP}độ qua Zoom`);
    expect(bindCompounds('Trước khi đăng ký')).toBe(`Trước khi đăng${NBSP}ký`);
    expect(bindCompounds('Bố mẹ nhận tin nhắn')).toBe(`Bố${NBSP}mẹ nhận tin${NBSP}nhắn`);
    expect(bindCompounds('Lớp chuyên Toán, học phí')).toBe(`Lớp chuyên${NBSP}Toán, học${NBSP}phí`);
  });

  it('matches any letter case and leaves the original letters as they were', () => {
    expect(bindCompounds('HỌC SINH ĐẠT GIẢI NHẤT TỈNH')).toBe(`HỌC${NBSP}SINH ĐẠT GIẢI NHẤT TỈNH`);
    expect(bindCompounds('Thầy cô Linglot')).toBe(`Thầy${NBSP}cô Linglot`);
  });

  it('matches whole words only', () => {
    // "học sinhh" or "chọc sinh" are not the word "học sinh".
    expect(bindCompounds('chọc sinh')).toBe('chọc sinh');
    expect(bindCompounds('học sinhh')).toBe('học sinhh');
    expect(bindCompounds('English and Maths')).toBe('English and Maths');
  });

  it('changes only the text inside h1–h3, never tags, attributes or other elements', () => {
    const html =
      '<p>học sinh</p><h2 class="x" data-t="học sinh">Học sinh <mark>đăng ký</mark></h2>' +
      '<h3>tin nhắn</h3><h4>thầy cô</h4><a title="trình độ">trình độ</a>';
    expect(bindHeadings(html)).toBe(
      `<p>học sinh</p><h2 class="x" data-t="học sinh">Học${NBSP}sinh <mark>đăng${NBSP}ký</mark></h2>` +
        `<h3>tin${NBSP}nhắn</h3><h4>thầy cô</h4><a title="trình độ">trình độ</a>`,
    );
  });

  it('binds overlapping words, so running it twice changes nothing', () => {
    const once = bindCompounds('Thi vào 10 và thi chuyên Toán');
    expect(once).toBe(`Thi vào 10 và thi${NBSP}chuyên${NBSP}Toán`);
    expect(bindCompounds(once)).toBe(once);
  });

  it('keeps "mỗi lớp" and a class number together, so the /toan H1 breaks after the comma', () => {
    expect(bindCompounds('Toán lớp 6–12, mỗi lớp 3–5 học sinh')).toBe(
      `Toán lớp${NBSP}6${WJ}–${WJ}12, mỗi${NBSP}lớp${NBSP}3${WJ}–${WJ}5${NBSP}học${NBSP}sinh`,
    );
    expect(bindCompounds('Lớp 10 chuyên')).toBe(`Lớp${NBSP}10 chuyên`);
    expect(bindCompounds('các lớp mới')).toBe('các lớp mới');
  });

  it('keeps a number range on one line', () => {
    expect(bindCompounds('Toán lớp 6–12')).toBe(`Toán lớp${NBSP}6${WJ}–${WJ}12`);
    expect(bindCompounds(bindCompounds('lớp 6–12'))).toBe(`lớp${NBSP}6${WJ}–${WJ}12`);
  });

  it('keeps ranges on one line in the text of the whole body, never in tags, attributes, scripts or the head', () => {
    const html =
      '<head><title>Lớp 6–12</title></head><body><p title="3–5">Lớp 10–25 bạn, <b>14h–22h</b>, 8am–10pm</p>' +
      '<script>"6–12"</script><textarea>6–12</textarea><p>2026 – nay</p></body>';
    const out =
      `<head><title>Lớp 6–12</title></head><body><p title="3–5">Lớp 10${WJ}–${WJ}25${NBSP}bạn, <b>14h${WJ}–${WJ}22h</b>, 8am${WJ}–${WJ}10pm</p>` +
      '<script>"6–12"</script><textarea>6–12</textarea><p>2026 – nay</p></body>';
    expect(bindNumbers(html)).toBe(out);
    expect(bindNumbers(out)).toBe(out);
    expect(bindNumbers('no body 6–12')).toBe('no body 6–12');
  });

  it('keeps a count with its noun, and leaves years and scores alone', () => {
    const html = '<body><p>2026 · 4 third prizes · 2 honourable mentions</p><p>Miễn phí · 60 phút, 3 học sinh đạt IELTS 8.0 năm 2026</p></body>';
    const out = `<body><p>2026${NBSP}· 4${NBSP}third prizes${NBSP}· 2${NBSP}honourable mentions</p><p>Miễn phí${NBSP}· 60${NBSP}phút, 3${NBSP}học${NBSP}sinh đạt IELTS 8.0 năm 2026</p></body>`;
    expect(bindNumbers(html)).toBe(out);
    expect(bindNumbers(out)).toBe(out);
  });

  it('never starts a line with a separator dot, in headings and text, also after a tag (D-058)', () => {
    expect(bindCompounds('HSG Toán tỉnh Nghệ An · 2026')).toBe(`HSG Toán tỉnh Nghệ${NBSP}An${NBSP}· 2026`);
    const out = `<body><p><b>IELTS</b>${NBSP}· 2026</p></body>`;
    expect(bindNumbers('<body><p><b>IELTS</b> · 2026</p></body>')).toBe(out);
    expect(bindNumbers(out)).toBe(out);
    // Already bound to what follows it (a teacher's certificate and its year): left as it is.
    expect(bindNumbers(`<body>IELTS 8.5 ·${NBSP}2024</body>`)).toBe(`<body>IELTS 8.5 ·${NBSP}2024</body>`);
  });

  it('joins words broken over source lines too', () => {
    expect(bindCompounds('kiểm\n  tra')).toBe(`kiểm${NBSP}tra`);
  });
});
