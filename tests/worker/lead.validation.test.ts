import { describe, expect, it } from 'vitest';
import { settings } from '../../worker/settings';
import { leads, noJsForm, postLead } from './helpers';

describe('POST /api/lead validation', () => {
  it('a missing phone re-renders the form (400) with the entered name kept and a Vietnamese error', async () => {
    const res = await postLead(noJsForm({ phone: '' }));
    expect(res.status).toBe(400);
    expect(res.headers.get('content-type')).toMatch(/text\/html/);
    const html = await res.text();
    expect(html).toContain('lang="vi"');
    expect(html).toContain('value="Nguyễn Thị Lan"');
    expect(html).toContain('Số điện thoại chưa đúng');
    expect(html).toMatch(/name="phone"[^>]*aria-invalid="true"/);
    expect(html).toContain('Con cần ôn thi vào lớp 10');
    expect(await leads()).toHaveLength(0);
  });

  it('a landline-length typo keeps every other field, including grade and subjects', async () => {
    const html = await (await postLead(noJsForm({ phone: '0261234567' }))).text();
    expect(html).toContain('value="0261234567"');
    expect(html).toMatch(/value="8"[^>]*checked/);
    expect(html).toMatch(/value="maths"[^>]*checked/);
    expect(html).toMatch(/name="consent_contact"[^>]*checked/);
  });

  it('answers in English for an English form', async () => {
    const res = await postLead(noJsForm({ phone: '12345', lang: 'en' }));
    expect(res.status).toBe(400);
    const html = await res.text();
    expect(html).toContain('lang="en"');
    expect(html).toContain('Please enter a Vietnamese mobile number');
  });

  it('requires the consent box, a name and a grade from 6 to 12', async () => {
    for (const over of [{ consent_contact: undefined }, { parent_name: '  ' }, { grade: '5' }, { grade: '13' }, { grade: 'x' }]) {
      const res = await postLead(noJsForm(over));
      expect(res.status, JSON.stringify(over)).toBe(400);
    }
    expect(await leads()).toHaveLength(0);
  });

  it('rejects a name over 80 characters and a note over 1000', async () => {
    expect((await postLead(noJsForm({ parent_name: 'A'.repeat(81) }))).status).toBe(400);
    expect((await postLead(noJsForm({ note: 'x'.repeat(1001) }))).status).toBe(400);
  });

  it('escapes what the parent typed', async () => {
    const html = await (await postLead(noJsForm({ phone: '', parent_name: '<script>alert(1)</script>' }))).text();
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('shows the Zalo and call buttons and an error summary on the error page', async () => {
    const html = await (await postLead(noJsForm({ phone: '' }))).text();
    // The centre's own numbers, from the settings: the day they change, this still passes.
    expect(html).toContain(`https://zalo.me/${settings.zalo}`);
    expect(html).toContain(`tel:+84${settings.phones[0].replace(/\D/g, '').slice(1)}`);
    expect(html).toContain('role="alert"');
  });
  it('ties the grade error to the whole grade group', async () => {
    const html = await (await postLead(noJsForm({ grade: undefined }))).text();
    expect(html).toMatch(/<fieldset class="field" role="radiogroup" aria-invalid="true" aria-describedby="e-grade">/);
    expect(html).toContain('id="e-grade"');
    expect(html).not.toMatch(/name="grade"[^>]*aria-describedby/);
  });

  it('keeps Vietnamese words together in the error page headings, as on the static pages (item 17)', async () => {
    const html = await (await postLead(noJsForm({ phone: '' }))).text();
    expect(html).toContain('<h1>Đăng\u00a0ký kiểm\u00a0tra trình\u00a0độ miễn\u00a0phí</h1>');
    expect(html).toContain('<h2>Có thông tin cần kiểm\u00a0tra lại:</h2>');
  });
});
