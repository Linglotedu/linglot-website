import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { CONSENT_VERSION, ui, t } from '../../src/i18n/ui';

const banned = /số 1|nhất|duy nhất|hàng đầu|bao đậu|100%|\bbest\b|#1|\btop\b|guarantee|\bkids\b/i;

describe('ui strings', () => {
  it('has the same keys in vi and en, none empty', () => {
    expect(Object.keys(ui.en).sort()).toEqual(Object.keys(ui.vi).sort());
    for (const lang of ['vi', 'en'] as const)
      for (const [k, v] of Object.entries(ui[lang])) expect(v.trim(), `${lang}.${k}`).not.toBe('');
  });
  it('contains no banned claims', () => {
    for (const lang of ['vi', 'en'] as const)
      for (const [k, v] of Object.entries(ui[lang])) expect(v, `${lang}.${k}`).not.toMatch(banned);
  });
  it('uses the exact reply promise and language links', () => {
    expect(t('vi', 'reply.promise')).toBe('Thường trả lời trong 1–2 giờ, 8h–22h');
    expect(t('en', 'reply.promise')).toBe('We usually reply within 1–2 hours, 8am–10pm');
    expect(t('vi', 'lang.switch')).toBe('English');
    expect(t('en', 'lang.switch')).toBe('Tiếng Việt');
  });
  it('the reply promise in the settings file is the same as the one written across the site', () => {
    // The CMS shows it read-only: it also appears beside every form button and in /lien-he prose.
    const site = parse(readFileSync('src/content/settings/site.yaml', 'utf8'));
    expect(site.replyPromise.vi).toBe(t('vi', 'reply.promise'));
    expect(site.replyPromise.en).toBe(t('en', 'reply.promise'));
  });
  it('the English phone error shows overseas families another way in', () => {
    expect(t('en', 'error.phone')).toMatch(/Vietnamese mobile number/);
    expect(t('en', 'error.phone')).toMatch(/Zalo or Messenger/);
  });
  it('the save pill on the thank-you bar says what it saves, in both languages (copy-3-C2)', () => {
    expect(t('vi', 'bar.save')).toBe('Lưu số');
    expect(t('en', 'bar.save')).toBe('Save number');
  });
  it('exports the consent version', () => {
    expect(CONSENT_VERSION).toBe('2026-12-18');
  });
});
