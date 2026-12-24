/**
 * Identity, contact and the thank-you step in the built site (critique items 1, 2, 4, 7, 19, 21):
 * the desktop Zalo QR encodes the settings' Zalo link, the thank-you pages say who replies from
 * which number and offer the contact card, the in-person city is stated, the placement-test note
 * sits only under the placement-test button, the reply time is not stamped on every hero, header and
 * footer, and blocks that need facts the centre has not given yet stay hidden.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { routes } from '../../src/i18n/routes';
import { formatPhone, telHref, zaloHref } from '../../src/lib/contact';
import { companyParts, founderAndTeachers, founderOf, inPersonPlace, legalRows, mapsHref, offlineHoursOf, replierOf } from '../../src/lib/identity';
import { teacherPath } from '../../src/i18n/routes';
import { pageText } from '../../src/content/pages';
import { getSettings } from '../../src/lib/settings';
import { decode, DIST, flat, ownText } from '../built';
import { loadTeachers } from '../content';

const fileFor = (path: string) => (path === '/' ? join(DIST, 'index.html') : join(DIST, `${path.slice(1)}.html`));
const html = (path: string) => readFileSync(fileFor(path), 'utf8');
const text = (h: string) =>
  flat(decode(h.replace(/<head[\s\S]*?<\/head>/i, '').replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')));
/** The same without the texts from the editor, which may say what they like about hours. */
const own = (h: string) => ownText(h.replace(/<head[\s\S]*?<\/head>/i, ''));
const part = (h: string, re: RegExp) => h.match(re)?.[0] ?? '';

const site = getSettings();
const zaloLink = zaloHref(site.zalo);
const all = Object.values(routes).flatMap((r) => [r.vi, r.en]).filter((p): p is string => !!p);
const unique = [...new Set(all)];
const contact = [routes.contact.vi, routes.contact.en!];
const hasForm = (h: string) => /<form[^>]*action="\/api\/lead"/.test(h);

describe('desktop Zalo QR (item 19)', () => {
  it('sits beside every form except on the contact pages, and encodes the settings Zalo link', () => {
    for (const p of unique) {
      const h = html(p);
      if (!hasForm(h) || contact.includes(p)) continue;
      const side = part(h, /<aside class="lead-side[\s\S]*?<\/aside>/);
      expect(side, p).toContain(`data-qr="${zaloLink}"`);
      expect(side, p).toMatch(/<path d="M4 4h7v1h-7z[^"]+"/);
      expect(text(side), p).toMatch(/Quét bằng Zalo trên điện thoại|Scan with Zalo on your phone/);
    }
  });

  it('on the contact pages the QR is in the hero’s right column (item 6) and the form has no duplicate aside', () => {
    for (const p of contact) {
      const h = html(p);
      expect(h).not.toContain('class="lead-side');
      const hero = part(h, /<section[^>]*data-hero[\s\S]*?<\/section>/);
      expect(part(hero, /<div[^>]*data-hero-aside[\s\S]*$/)).toContain(`data-qr="${zaloLink}"`);
      expect(h.match(/data-qr=/g)).toHaveLength(1);
    }
    for (const lang of ['vi', 'en'] as const) expect(text(html(routes.contact[lang]!))).toContain(flat(pageText('contact', lang).formTitle));
  });
});

describe('thank-you pages (item 4)', () => {
  it('say when, from which number, ask to save it, and offer Zalo, call and the contact card', () => {
    // The name of the person who replies once the settings give it, in a sentence of its own (item 4).
    const who = { vi: replierOf(site, 'vi'), en: replierOf(site, 'en') };
    const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const cap = (x: string) => `${x[0].toUpperCase()}${x.slice(1)}`;
    for (const [p, re] of [
      [routes.thanks.vi, new RegExp(`Linglot đã nhận được đăng ký${who.vi ? `\\. ${esc(cap(who.vi))}` : ' và'} sẽ nhắn Zalo cho bố mẹ từ số (\\d{4} \\d{3} \\d{3}), thường trong 1–2 giờ \\(8h–22h\\)`)],
      [routes.thanks.en!, new RegExp(`We have your request${who.en ? `\\. ${esc(cap(who.en))}` : ' and'} will message you on Zalo from (\\d{4} \\d{3} \\d{3}), usually within 1–2 hours, 8am–10pm`)],
    ] as const) {
      const h = html(p);
      expect(text(h).match(re)?.[1], p).toBe(formatPhone(site.zalo));
      expect(text(h), p).toMatch(/Tin nhắn từ người lạ|Messages from strangers/);
      expect(text(h), p).not.toMatch(/tư vấn/);
      expect(h, p).toContain(`href="${zaloLink}"`);
      expect(h, p).toContain(`href="${telHref(site.phones[0])}"`);
      expect(h, p).toMatch(/href="\/linglot\.vcf"/);
    }
  });

  it('builds the contact card from the settings', () => {
    const v = readFileSync(join(DIST, 'linglot.vcf'), 'utf8');
    expect(v).toMatch(/^BEGIN:VCARD\r\n/);
    expect(v).toContain(`TEL;TYPE=CELL,PREF:${telHref(site.zalo).slice(4)}\r\n`);
    expect(v).toContain('FN:Linglot Academy');
  });
});

describe('where Linglot is (item 2)', () => {
  it('states the in-person city in every footer and on the contact pages', () => {
    for (const p of unique) {
      const f = text(part(html(p), /<footer[\s\S]*?<\/footer>/));
      // The city until the street address is filled, then the address (inPersonPlace).
      const en = /<html[^>]*lang="en"/.test(html(p));
      const at = inPersonPlace(site, en ? 'en' : 'vi');
      expect(f, p).toContain(en ? `In-person classes ${at.street ? 'at' : 'in'} ${at.text}` : `Lớp trực tiếp: ${at.text}`);
    }
    const hours = offlineHoursOf(site, 'vi');
    expect(text(part(html(routes.contact.vi), /<li class="way-place[\s\S]*?<\/li>/))).toContain(
      `Lớp học trực tiếp ${inPersonPlace(site, 'vi').text} ${hours ? `Giờ mở cửa: ${hours} ` : ''}${mapsHref(site) ? 'Xem trên Google Maps ' : ''}${pageText('contact', 'vi').placeNote}`.trim(),
    );
  });

  it('do not invite a second sign-up: the sticky bar offers the contact card instead (visual-2-V4)', () => {
    for (const p of [routes.thanks.vi, routes.thanks.en!]) {
      const bar = part(html(p), /<nav class="sticky-bar[\s\S]*?<\/nav>/);
      expect(bar, p).not.toBe('');
      expect(bar, p).not.toMatch(/#dang-ky|data-cta="form"/);
      expect(bar, p).toMatch(/href="\/linglot\.vcf"/);
    }
    // Every other page keeps "Đăng ký" / "Sign up".
    expect(part(html(routes.home.vi), /<nav class="sticky-bar[\s\S]*?<\/nav>/)).toMatch(/data-cta="form"/);
  });

  it('shows the map link, founder block and legal line only once their settings are filled', () => {
    // Empty until the centre fills them in the CMS (D-017): absent while empty, shown once filled,
    // so filling a field never fails the deploy check.
    const maps = mapsHref(site);
    const founder = founderOf(site, 'vi');
    const company = { vi: companyParts(site, 'vi'), en: companyParts(site, 'en') };
    for (const p of unique) {
      const h = html(p);
      const en = /<html[^>]*lang="en"/.test(h);
      if (!maps) expect(h, p).not.toContain('google.com/maps');
      if (!founder) expect(h, p).not.toMatch(/<h2 class="h">(Người\s+sáng\s+lập|Founder)<\/h2>/);
      const legal = company[en ? 'en' : 'vi'];
      const footer = text(part(h, /<footer[\s\S]*?<\/footer>/));
      if (legal.length) expect(footer, p).toContain(legal.join(' · '));
      else expect(footer, p).not.toMatch(/MST |Tax code |thành lập \d{4}|founded \d{4}/);
    }
    for (const p of contact) {
      if (maps) expect(html(p), p).toContain(`href="${maps.replace(/&/g, '&amp;')}"`);
    }
    for (const [p, lang] of [[routes.about.vi, 'vi'], [routes.about.en!, 'en']] as const) {
      const f = founderOf(site, lang);
      if (f) expect(text(html(p)), p).toMatch(new RegExp(`(Người sáng lập|Founder) ${f.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
    }
  });

  it('shows the founder with her own profile once founder.teacher names a published one, and lists her once (D-038)', () => {
    // `npm run rehearse full` publishes a founder profile with a photo (D-047), so this branch is built
    // and checked before the real one goes live.
    if (process.env.REHEARSAL === 'full') expect(founderAndTeachers(site, loadTeachers(), 'vi').profile?.data.photo).toBeTruthy();
    for (const lang of ['vi', 'en'] as const) {
      const { founder, profile } = founderAndTeachers(site, loadTeachers(), lang);
      for (const p of [routes.teachers[lang]!, routes.about[lang]!]) {
        const h = html(p);
        if (!founder || !profile) {
          expect(h, p).not.toContain('data-founder-profile');
          continue;
        }
        const block = part(h, /<div[^>]*class="[^"]*founder[\s\S]*?data-founder-profile[^>]*>/);
        expect(block, p).toContain(`href="${teacherPath(profile.id, lang)}"`);
        expect(text(block), p).toContain(founder.name);
        const img = part(block, /<img[^>]*class="f-photo[^>]*>/);
        if (profile.data.photo) {
          expect(img, p).toMatch(/src="\/_astro\/[^"]+\.(webp|jpe?g|png|avif)"/);
          expect(img, p).toMatch(/srcset="[^"]*96w[^"]*192w/);
          // Decorative: her name is written next to it. Astro writes an empty alt as a bare `alt`.
          expect(img, p).toMatch(/\salt(=""|\s|>)/);
          // In the /ve-linglot hero it loads first (the budget check requires it); on /doi-ngu it is below the hero.
          if (p === routes.about[lang]) expect(img, p).toMatch(/fetchpriority="high"/);
          else expect(img, p).not.toMatch(/fetchpriority/);
          // The image file is in the build.
          const src = img.match(/src="([^"]+)"/)![1];
          expect(existsSync(join(DIST, src.slice(1))), p).toBe(true);
        } else expect(img, p).toBe('');
      }
      // On /doi-ngu her profile link appears in the founder block only, never again as a card.
      if (founder && profile) expect(html(routes.teachers[lang]!).split(`href="${teacherPath(profile.id, lang)}"`)).toHaveLength(2);
    }
  });

  it('shows the licence rows and the in-person opening hours only once filled (D-044)', () => {
    const legal = text(html(routes.legal.vi));
    for (const r of legalRows(site)) expect(legal).toContain(`${r.k} ${r.v}`);
    if (!site.company.licence.number) expect(legal).not.toContain('Giấy phép hoạt động giáo dục');
    for (const lang of ['vi', 'en'] as const) {
      const h = html(routes.contact[lang]!);
      const hours = offlineHoursOf(site, lang);
      if (!hours) expect(h).not.toContain('data-offline-hours');
      else expect(text(part(h, /<li class="way-place[\s\S]*?<\/li>/))).toContain(hours);
    }
  });

  it('never shows a placeholder in angle brackets', () => {
    for (const p of unique) expect(text(html(p)), p).not.toMatch(/<[^<>]{1,30}>/);
  });
});

describe('level-check note and reply time (items 7, 21)', () => {
  const quiet = [routes.results.vi, routes.results.en!, routes.contact.vi, routes.contact.en!, routes.faq.vi, routes.about.vi, routes.about.en!];

  it('writes the note "Miễn phí · 60 phút" only under the sign-up button of a hero, and not on the pages about something else', () => {
    for (const p of unique) {
      const hero = part(html(p), /<section[^>]*data-hero[\s\S]*?<\/section>/);
      if (!hero) continue;
      const { button, buttonNote } = pageText('signup', p.startsWith('/en') ? 'en' : 'vi');
      const note = text(part(hero, /<p class="note"[\s\S]*?<\/p>/));
      if (quiet.includes(p) || !buttonNote) expect(note, p).toBe('');
      else if (text(hero).includes(flat(button))) expect(note, p).toBe(flat(buttonNote));
      // The reply time belongs to the contact pages and the form button (item 21).
      if (!contact.includes(p)) expect(own(hero), p).not.toMatch(/1–2 giờ|1–2 hours/);
    }
  });

  it('keeps the reply time out of the header and footer, and says "(Vietnam time)" only on /en/contact', () => {
    for (const p of unique) {
      const h = html(p);
      expect(own(part(h, /<header[\s\S]*?<\/header>/)), p).not.toMatch(/1–2 giờ|1–2 hours/);
      expect(own(part(h, /<footer[\s\S]*?<\/footer>/)), p).not.toMatch(/1–2 giờ|1–2 hours/);
      if (p !== routes.contact.en) expect(own(h), p).not.toContain('Vietnam time');
    }
    expect(text(html(routes.contact.en!))).toContain('(Vietnam time)');
  });

  it('puts the reply promise next to every form button', () => {
    for (const p of unique) {
      const h = html(p);
      if (!hasForm(h)) continue;
      const form = part(h, /<form[^>]*action="\/api\/lead"[\s\S]*?<\/form>/);
      expect(text(form), p).toMatch(/Thường trả lời trong 1–2 giờ, 8h–22h|We usually reply within 1–2 hours, 8am–10pm/);
    }
  });
});

it('the dist folder exists', () => expect(existsSync(join(DIST, 'index.html'))).toBe(true));
