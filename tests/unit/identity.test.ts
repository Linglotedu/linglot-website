import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { settingsSchema } from '../../src/content/schemas';
import { CITY, companyParts, founderOf, inPersonPlace, mapsHref, replierOf } from '../../src/lib/identity';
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
