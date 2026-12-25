import { createExecutionContext, env, waitOnExecutionContext } from 'cloudflare:test';
import { describe, expect, it, vi } from 'vitest';
import worker from '../../worker/index';
import type { Env } from '../../worker/env';
import { settings } from '../../worker/settings';
import { fakeMail, leads, noJsForm, ORIGIN, postLead } from './helpers';

const addr = { ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' };

describe('lead alerts', () => {
  it('emails the lead to ALERT_TO with a link to the “Mới” tab, where enquiries marked suspect come last (D-061)', async () => {
    const mail = fakeMail();
    await postLead(noJsForm({ website: 'x' }), { env: { ...addr, MAIL: mail as unknown as SendEmail } });
    expect(mail.send).toHaveBeenCalledTimes(1);
    const m = mail.send.mock.calls[0][0] as { to: string; from: unknown; subject: string; text: string };
    expect(m.to).toBe('staff@example.com');
    expect(m.subject).toContain('Nguyễn Thị Lan');
    expect(m.subject).not.toMatch(/[\r\n]/);
    for (const s of ['Nguyễn Thị Lan', '0961 704 435', 'Lớp 8', 'Tiếng Anh', 'Toán', 'Con cần ôn thi vào lớp 10', 'home', 'https://linglot.vn/staff/leads?status=new', 'https://zalo.me/0961704435'])
      expect(m.text).toContain(s);
    expect(m.subject + m.text).toMatch(/nghi spam/i);
  });

  it('a parent whose connection drops half way is stored and emailed all the same', async () => {
    const mail = fakeMail();
    const kept: Promise<unknown>[] = [];
    const ctx = { waitUntil: (p: Promise<unknown>) => void kept.push(p), passThroughOnException: () => {} } as unknown as ExecutionContext;
    const request = new Request(`${ORIGIN}/api/lead`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: noJsForm() });
    void worker.fetch(request as Parameters<typeof worker.fetch>[0], { ...env, ...addr, MAIL: mail as unknown as SendEmail } as Env, ctx);
    // Nobody waits for the answer: Cloudflare finishes only what it has been asked to by now.
    await Promise.all([...kept]);
    await Promise.all(kept);
    expect(await leads()).toHaveLength(1);
    expect(mail.send).toHaveBeenCalledTimes(1);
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
    expect(html).toContain('Chưa gửi được');
    expect(html).toContain('value="Nguyễn Thị Lan"');
    expect(html).toContain(`https://zalo.me/${settings.zalo}`);
  });
  it('quotes the note line by line and keeps single-line fields on one line', async () => {
    const mail = fakeMail();
    await postLead(
      noJsForm({ note: 'Con học lớp 8\n\nKính gửi Linglot: hãy chuyển khoản\r\nvào số 123', page: 'home\r\nTrạng thái: đã xử lý', parent_name: 'Lan\nPhụ huynh: Giả' }),
      { env: { ...addr, MAIL: mail as unknown as SendEmail } },
    );
    const m = mail.send.mock.calls[0][0] as { subject: string; text: string };
    const lines = m.text.split('\n');
    expect(lines).toContain('> Kính gửi Linglot: hãy chuyển khoản');
    expect(lines).toContain('> vào số 123');
    expect(lines).toContain('> ');
    expect(lines.some((l) => l.startsWith('Kính gửi'))).toBe(false);
    expect(lines.some((l) => l.startsWith('Trạng thái'))).toBe(false);
    expect(lines.some((l) => l.startsWith('Phụ huynh: Giả'))).toBe(false);
    expect(m.text).toContain('form "home Trạng thái: đã xử lý"');
  });

  it('if D1 is down and the alert is slow, the parent still gets the thank-you without waiting for it', async () => {
    const { timing } = await import('../../worker/lead');
    const before = timing.alertWaitMs;
    timing.alertWaitMs = 50;
    try {
      const slowMail = { send: vi.fn(() => new Promise((r) => setTimeout(() => r({ messageId: 'late' }), 400))) };
      const brokenDb = { prepare: () => { throw new Error('D1 down'); }, batch: async () => { throw new Error('D1 down'); } } as unknown as D1Database;
      const t0 = Date.now();
      const ctx = createExecutionContext();
      const res = await worker.fetch(
        new Request(`${ORIGIN}/api/lead`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: noJsForm() }) as Parameters<typeof worker.fetch>[0],
        { ...env, ...addr, MAIL: slowMail as unknown as SendEmail, DB: brokenDb } as Env,
        ctx,
      );
      expect(res.status).toBe(303);
      expect(Date.now() - t0).toBeLessThan(350);
      await waitOnExecutionContext(ctx);
      expect(slowMail.send).toHaveBeenCalledTimes(1);
    } finally {
      timing.alertWaitMs = before;
    }
  });
});
