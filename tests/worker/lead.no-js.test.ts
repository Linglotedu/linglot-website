import { describe, expect, it } from 'vitest';
import { CONSENT_VERSION } from '../../src/i18n/ui';
import { ORIGIN, leads, noJsForm, postLead } from './helpers';

describe('POST /api/lead without JavaScript', () => {
  it('stores the lead and redirects to /cam-on (no ts, no UTM is not spam)', async () => {
    const res = await postLead(noJsForm(), { headers: { 'User-Agent': 'Mozilla/5.0 Zalo iOS' } });
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/cam-on');
    const rows = await leads();
    expect(rows).toHaveLength(1);
    const r = rows[0];
    expect(r.phone).toBe('0961704435');
    expect(r.parent_name).toBe('Nguyễn Thị Lan');
    expect(r.grade).toBe(8);
    expect(r.subjects).toBe('english,maths');
    expect(r.suspect).toBe(0);
    expect(r.in_app).toBe(1);
    expect(r.consent_contact).toBe(1);
    expect(r.consent_news).toBe(0);
    expect(r.consent_text_version).toBe(CONSENT_VERSION);
    expect(r.status).toBe('new');
    expect(r.lang).toBe('vi');
    expect(r.page).toBe('home');
    expect(r.page_path).toBe('/lien-he');
    expect(r.utm_source).toBeNull();
  });

  it('a build-time ts (hours old) is not spam either', async () => {
    await postLead(noJsForm({ ts: String(Date.now() - 6 * 3600_000) }));
    expect((await leads())[0].suspect).toBe(0);
  });

  it('redirects an English lead to /en/thank-you', async () => {
    const res = await postLead(noJsForm({ lang: 'en' }));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/en/thank-you');
  });

  it('accepts multipart/form-data and the plain "subjects" name', async () => {
    const fd = new FormData();
    for (const [k, v] of noJsForm({ 'subjects[]': undefined, consent_news: 'on' })) fd.append(k, v);
    fd.append('subjects', 'ielts');
    fd.append('subjects', 'hack');
    const res = await postLead(fd);
    expect(res.status).toBe(303);
    const r = (await leads())[0];
    expect(r.subjects).toBe('ielts');
    expect(r.consent_news).toBe(1);
  });

  it('keeps UTM tags when the script filled them', async () => {
    await postLead(noJsForm({ utm_source: 'facebook', utm_medium: 'post', utm_campaign: 'k10' }));
    const r = (await leads())[0];
    expect([r.utm_source, r.utm_medium, r.utm_campaign]).toEqual(['facebook', 'post', 'k10']);
  });

  it('stores UTM tags and the page as one line (final review SEC5-2)', async () => {
    await postLead(noJsForm({ utm_source: 'fb\r\n=1+1;', utm_medium: 'a\nb', utm_campaign: 'k10\n@x', page: 'home\n-1' }));
    const r = (await leads())[0];
    expect([r.utm_source, r.utm_medium, r.utm_campaign, r.page]).toEqual(['fb =1+1;', 'a b', 'k10 @x', 'home -1']);
  });

  it('never stores the raw IP', async () => {
    await postLead(noJsForm());
    const r = (await leads())[0];
    expect(JSON.stringify(r)).not.toContain('203.0.113.7');
  });
});

describe('the consent record keeps the page the form was sent from', () => {
  it('uses the form\'s own path when the in-app browser sends no Referer', async () => {
    await postLead(noJsForm({ path: '/toan' }), { headers: { Referer: '' } });
    expect((await leads())[0].page_path).toBe('/toan');
  });

  it('prefers a same-site Referer, and ignores a path that is not a site path', async () => {
    await postLead(noJsForm({ path: '/toan' }));
    expect((await leads())[0].page_path).toBe('/lien-he');
    await postLead(noJsForm({ path: 'https://evil.example/x', phone: '0869026403' }), { headers: { Referer: '' } });
    expect((await leads())[1].page_path).toBeNull();
  });

  it('keeps the path through a validation error', async () => {
    const res = await postLead(noJsForm({ path: '/toan', phone: '123' }));
    expect(await res.text()).toContain('name="path" value="/toan"');
  });

  it('stores the form\'s page, not /api/lead, when the parent resubmits from the error page (SEC3-2)', async () => {
    await postLead(noJsForm({ path: '/toan' }), { headers: { Referer: `${ORIGIN}/api/lead` } });
    expect((await leads())[0].page_path).toBe('/toan');
  });
});
