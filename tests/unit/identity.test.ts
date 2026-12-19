import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { settingsSchema } from '../../src/content/schemas';
import { CITY, companyParts, founderAndTeachers, founderOf, inPersonPlace, legalRows, mapsHref, offlineHoursOf, replierOf } from '../../src/lib/identity';
import { qrSvg } from '../../src/lib/qr';
import { buildVcard } from '../../src/lib/vcard';
import { zaloHref } from '../../src/lib/contact';

const site = settingsSchema.parse(parse(readFileSync('src/content/settings/site.yaml', 'utf8')));
const empty = settingsSchema.parse({ zalo: '0961704435', phones: ['096 170 44 35'], messenger: 'https://m.me/x', facebook: 'https://facebook.com/x', replyPromise: { vi: 'x' } });
const filled = settingsSchema.parse({
  ...empty,
  founder: { name: { vi: 'Cô Hà', en: 'Ms Hà' }, role: { vi: 'người sáng lập', en: 'founder' }, voice: { vi: 'Tôi dạy…' }, repliesOnZalo: true },
  offlineAddress: { vi: '12 Lê Lợi, phường Thành Vinh' },
  company: { name: 'Hộ kinh doanh Linglot', taxCode: '2901234567', address: '12 Lê Lợi', founded: '2019' },
});

describe('identity from settings (critique items 1, 2, 4)', () => {
  it('names nobody and gives the city while the fields are empty', () => {
    expect(founderOf(empty, 'vi')).toBeNull();
    expect(replierOf(empty, 'vi')).toBeNull();
    expect(inPersonPlace(empty, 'vi')).toEqual({ text: 'TP Vinh, Nghệ An', street: false });
    expect(inPersonPlace(empty, 'en').text).toBe('Vinh, Nghệ An');
    expect(mapsHref(empty)).toBeNull();
    expect(companyParts(empty, 'vi')).toEqual([]);
  });

  it('uses the filled fields, with the honorific in lower case mid-sentence', () => {
    expect(founderOf(filled, 'en')).toEqual({ name: 'Ms Hà', role: 'founder', voice: 'Tôi dạy…' });
    expect(replierOf(filled, 'vi')).toBe('cô Hà');
    expect(replierOf(filled, 'en')).toBe('Ms Hà');
    expect(replierOf({ ...filled, founder: { ...filled.founder, repliesOnZalo: false } }, 'vi')).toBeNull();
    expect(inPersonPlace(filled, 'vi').text).toBe('12 Lê Lợi, phường Thành Vinh, Nghệ An');
    expect(mapsHref(filled)).toBe(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('12 Lê Lợi, phường Thành Vinh, Nghệ An')}`);
    expect(companyParts(filled, 'vi')).toEqual(['Hộ kinh doanh Linglot', 'MST 2901234567', '12 Lê Lợi', 'thành lập 2019']);
  });

  it('adds the city to a street address that does not name it', () => {
    const s = { ...filled, offlineAddress: { vi: '12 Lê Lợi' } };
    expect(inPersonPlace(s, 'vi').text).toBe(`12 Lê Lợi, ${CITY.vi}`);
  });

  it('does not add the province twice to an unaccented address, and drops a final full stop (FE3-6)', () => {
    const en = { ...filled, offlineAddress: { vi: '12 Lê Lợi, Vinh, Nghệ An', en: '12 Le Hong Phong, Vinh, Nghe An' } };
    expect(inPersonPlace(en, 'en').text).toBe('12 Le Hong Phong, Vinh, Nghe An');
    const dot = { ...filled, offlineAddress: { vi: '12 Lê Hồng Phong, Thành phố Vinh, tỉnh Nghệ An.' } };
    expect(inPersonPlace(dot, 'vi').text).toBe('12 Lê Hồng Phong, Thành phố Vinh, tỉnh Nghệ An');
    expect(inPersonPlace({ ...filled, offlineAddress: { vi: '12 Lê Lợi, TP VINH' } }, 'vi').text).toBe('12 Lê Lợi, TP VINH, Nghệ An');
  });

  // The owner facts may be filled at any time in the CMS, so nothing here pins them empty (D-035).
  it('the live settings file parses, whether the owner facts are filled or not', () => {
    expect(typeof site.founder.name.vi).toBe('string');
    expect(site.company.founded).toMatch(/^(\d{4})?$/);
  });
});

describe('education licence and in-person opening hours (D-044)', () => {
  it('shows neither while empty', () => {
    expect(offlineHoursOf(empty, 'vi')).toBe('');
    expect(offlineHoursOf(empty, 'en')).toBe('');
    expect(legalRows(empty).map((r) => r.k)).toEqual([]);
    expect(empty.company.licence).toEqual({ number: '', date: '', issuedBy: '' });
  });

  it('shows the filled ones: licence rows on the legal page, hours in each language', () => {
    const s = settingsSchema.parse({
      ...filled,
      email: 'lienhe@example.com',
      company: { ...filled.company, licence: { number: '123/QĐ-SGDĐT', issuedBy: 'Sở Giáo dục và Đào tạo tỉnh Nghệ An' } },
      offlineHours: { vi: 'Thứ Hai đến thứ Bảy, 14h–21h.', en: 'Monday to Saturday, 2pm–9pm' },
    });
    const rows = legalRows(s);
    expect(rows).toContainEqual({ k: 'Giấy phép hoạt động giáo dục', v: '123/QĐ-SGDĐT' });
    expect(rows).toContainEqual({ k: 'Cơ quan cấp giấy phép', v: 'Sở Giáo dục và Đào tạo tỉnh Nghệ An' });
    expect(rows.map((r) => r.k)).not.toContain('Ngày cấp giấy phép');
    expect(rows.at(-1)).toEqual({ k: 'Email', v: 'lienhe@example.com' });
    expect(offlineHoursOf(s, 'vi')).toBe('Thứ Hai đến thứ Bảy, 14h–21h');
    expect(offlineHoursOf(s, 'en')).toBe('Monday to Saturday, 2pm–9pm');
    expect(offlineHoursOf({ offlineHours: { vi: 'Thứ Bảy 8h–11h' } }, 'en')).toBe('Thứ Bảy 8h–11h');
  });
});

describe('the founder and her teacher profile on /doi-ngu (D-038)', () => {
  const teachers = [
    { id: 'co-ha', data: { draft: false } },
    { id: 'lam-nhi', data: { draft: false } },
    { id: 'nhap', data: { draft: true } },
  ];
  const withTeacher = (teacher: string) => ({ ...filled, founder: { ...filled.founder, teacher } });

  it('changes nothing while founder.teacher is empty', () => {
    const r = founderAndTeachers(filled, teachers, 'vi');
    expect(r.profile).toBeNull();
    expect(r.others).toBe(teachers);
    expect(r.founder?.name).toBe('Cô Hà');
  });

  it('pairs the founder block with her published profile and lists her only once', () => {
    const r = founderAndTeachers(withTeacher('co-ha'), teachers, 'en');
    expect(r.profile?.id).toBe('co-ha');
    expect(r.others.map((t) => t.id)).toEqual(['lam-nhi', 'nhap']);
  });

  it('ignores a profile that is a draft or does not exist, and a profile without a named founder', () => {
    expect(founderAndTeachers(withTeacher('nhap'), teachers, 'vi').profile).toBeNull();
    expect(founderAndTeachers(withTeacher('khong-co'), teachers, 'vi').others).toHaveLength(3);
    const unnamed = { ...empty, founder: { ...empty.founder, teacher: 'co-ha' } };
    const r = founderAndTeachers(unnamed, teachers, 'vi');
    expect(r.founder).toBeNull();
    expect(r.profile).toBeNull();
    expect(r.others).toHaveLength(3);
  });
});

describe('Zalo QR and contact card', () => {
  it('the QR encodes the Zalo link from the settings', () => {
    const qr = qrSvg(zaloHref(site.zalo));
    expect(qr.text).toBe(`https://zalo.me/${site.zalo}`);
    expect(qr.size).toBeGreaterThanOrEqual(21 + 8);
    expect(qr.path).toMatch(/^M4 4h7v1h-7z/); // the top-left finder pattern starts the path
  });

  it('the vCard carries the Zalo number first and no personal data', () => {
    const v = buildVcard({ zalo: '0961704435', phones: ['096 170 44 35', '0869 026 403'] });
    expect(v).toBe(
      [
        'BEGIN:VCARD', 'VERSION:3.0', 'FN:Linglot Academy', 'N:;Linglot Academy;;;', 'ORG:Linglot Academy',
        'TEL;TYPE=CELL,PREF:+84961704435', 'TEL;TYPE=CELL:+84869026403', 'URL:https://linglot.vn/', 'NOTE:Zalo 0961 704 435', 'END:VCARD', '',
      ].join('\r\n'),
    );
  });
});
