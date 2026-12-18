import { describe, expect, it } from 'vitest';
import { bindCompounds, bindHeadings, NBSP, WJ } from '../../src/lib/nbsp';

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
      `Toán lớp${NBSP}6${WJ}–${WJ}12, mỗi${NBSP}lớp${NBSP}3${WJ}–${WJ}5 học${NBSP}sinh`,
    );
    expect(bindCompounds('Lớp 10 chuyên')).toBe(`Lớp${NBSP}10 chuyên`);
    expect(bindCompounds('các lớp mới')).toBe('các lớp mới');
  });

  it('keeps a number range on one line', () => {
    expect(bindCompounds('Toán lớp 6–12')).toBe(`Toán lớp${NBSP}6${WJ}–${WJ}12`);
    expect(bindCompounds(bindCompounds('lớp 6–12'))).toBe(`lớp${NBSP}6${WJ}–${WJ}12`);
  });

  it('joins words broken over source lines too', () => {
    expect(bindCompounds('kiểm\n  tra')).toBe(`kiểm${NBSP}tra`);
  });
});
