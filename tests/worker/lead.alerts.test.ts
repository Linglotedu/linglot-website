import { describe, expect, it, vi } from 'vitest';
import { fakeMail, leads, noJsForm, postLead } from './helpers';

const addr = { ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' };

describe('lead alerts', () => {
  it('emails the lead to ALERT_TO with a link to /staff/leads', async () => {
    const mail = fakeMail();
    await postLead(noJsForm({ website: 'x' }), { env: { ...addr, MAIL: mail as unknown as SendEmail } });
    expect(mail.send).toHaveBeenCalledTimes(1);
    const m = mail.send.mock.calls[0][0] as { to: string; from: unknown; subject: string; text: string };
    expect(m.to).toBe('staff@example.com');
    expect(m.subject).toContain('Nguyễn Thị Lan');
    expect(m.subject).not.toMatch(/[\r\n]/);
    for (const s of ['Nguyễn Thị Lan', '0961 704 435', 'Lớp 8', 'Tiếng Anh', 'Toán', 'Con cần ôn thi vào lớp 10', 'home', 'https://linglot.vn/staff/leads', 'https://zalo.me/0961704435'])
      expect(m.text).toContain(s);
    expect(m.subject + m.text).toMatch(/nghi spam/i);
  });

  it('sends no email when ALERT_TO is empty', async () => {
    const mail = fakeMail();
    const res = await postLead(noJsForm(), { env: { MAIL: mail as unknown as SendEmail, ALERT_TO: '', ALERT_FROM: '' } });
    expect(res.status).toBe(303);
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('a failing email never fails the lead', async () => {
    const mail = { send: vi.fn(async () => { throw new Error('mail down'); }) };
    const res = await postLead(noJsForm(), { env: { ...addr, MAIL: mail as unknown as SendEmail } });
    expect(res.status).toBe(303);
    expect(await leads()).toHaveLength(1);
  });

  it('posts to Telegram when both Telegram settings are set', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"ok":true}'));
    try {
      await postLead(noJsForm(), { env: { TELEGRAM_TOKEN: 'tok', TELEGRAM_CHAT: '42' } });
      const call = fetchSpy.mock.calls.find(([u]) => String(u).startsWith('https://api.telegram.org/'));
      expect(call).toBeDefined();
      expect(String(call![0])).toBe('https://api.telegram.org/bottok/sendMessage');
      expect(String((call![1] as RequestInit).body)).toContain('0961 704 435');
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('if D1 fails, the alert still carries the lead and the parent sees the thank-you', async () => {
    const mail = fakeMail();
    const brokenDb = { prepare: () => { throw new Error('D1 down'); }, batch: async () => { throw new Error('D1 down'); } } as unknown as D1Database;
    const res = await postLead(noJsForm(), { env: { ...addr, MAIL: mail as unknown as SendEmail, DB: brokenDb } });
    expect(res.status).toBe(303);
    expect(mail.send).toHaveBeenCalledTimes(1);
    const m = mail.send.mock.calls[0][0] as { subject: string; text: string };
    expect(m.text).toContain('0961 704 435');
    expect(m.subject + m.text).toMatch(/chưa lưu|not saved/i);
  });

  it('if D1 and email both fail, the form comes back (503) with values kept and the Zalo button', async () => {
    const brokenDb = { prepare: () => { throw new Error('D1 down'); }, batch: async () => { throw new Error('D1 down'); } } as unknown as D1Database;
    const res = await postLead(noJsForm(), { env: { ...addr, MAIL: undefined, DB: brokenDb } });
    expect(res.status).toBe(503);
    const html = await res.text();
    expect(html).toContain('Chưa gửi được đăng ký');
    expect(html).toContain('value="Nguyễn Thị Lan"');
    expect(html).toContain('https://zalo.me/0961704435');
  });
});
