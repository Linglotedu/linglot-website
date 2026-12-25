import { createExecutionContext, createScheduledController, env, waitOnExecutionContext } from 'cloudflare:test';
import { describe, expect, it, vi } from 'vitest';
import worker from '../../worker/index';
import type { Env } from '../../worker/env';
import { fakeMail } from './helpers';
import { vnTime as vnTimeOf } from '../../worker/mail';

const DAY = 86_400_000;

async function addLead(id: string, ageMs: number, status = 'new', phone = '0961704435') {
  const t = Date.now() - ageMs;
  await env.DB.prepare(
    `INSERT INTO leads (id, created_at, parent_name, phone, grade, lang, consent_contact, consent_text_version, status, updated_at)
     VALUES (?, ?, 'Phụ huynh ' || ?, ?, 8, 'vi', 1, '2026-12-18', ?, ?)`,
  ).bind(id, t, id, phone, status, t).run();
}

async function runCron(over: Partial<Env> = {}) {
  const ctx = createExecutionContext();
  await worker.scheduled(createScheduledController({ cron: '0 0 * * *', scheduledTime: Date.now() }), { ...env, ...over } as Env, ctx);
  await waitOnExecutionContext(ctx);
}

const ids = async () => (await env.DB.prepare('SELECT id FROM leads ORDER BY id').all<{ id: string }>()).results.map((r) => r.id);

describe('scheduled()', () => {
  it('deletes unconverted leads older than 365 days and keeps enrolled ones', async () => {
    await addLead('old-new', 400 * DAY);
    await addLead('old-closed', 366 * DAY, 'closed');
    await addLead('old-enrolled', 400 * DAY, 'enrolled');
    await addLead('recent', 30 * DAY, 'contacted');
    await runCron();
    expect(await ids()).toEqual(['old-enrolled', 'recent']);
  });

  it('deletes events older than 400 days and the counters of earlier days', async () => {
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO events (created_at, name) VALUES (?, 'form_start')`).bind(now - 401 * DAY),
      env.DB.prepare(`INSERT INTO events (created_at, name) VALUES (?, 'form_start')`).bind(now - 10 * DAY),
      env.DB.prepare(`INSERT INTO counters (day, key, n) VALUES (?, 'ip:yesterday', 3)`).bind(Math.floor(now / DAY) - 1),
      env.DB.prepare(`INSERT INTO counters (day, key, n) VALUES (?, 'ip:today', 2)`).bind(Math.floor(now / DAY)),
      env.DB.prepare(`INSERT INTO rate (ip_hash, created_at) VALUES ('a', ?)`).bind(now - 60_000),
    ]);
    await runCron();
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM events').first<{ n: number }>())!.n).toBe(1);
    expect((await env.DB.prepare('SELECT key FROM counters').all()).results).toEqual([{ key: 'ip:today' }]);
    // The table the counters replaced: whatever an older version left there goes at once.
    expect((await env.DB.prepare('SELECT ip_hash FROM rate').all()).results).toEqual([]);
  });

  it('a flood of suspect ones does not hide parents in the morning email: they come first, 100 rows at most, with the full count (D-061)', async () => {
    const t = Date.now() - 20 * 3600_000;
    const add = (i: number, suspect: number) =>
      env.DB.prepare(
        `INSERT INTO leads (id, created_at, parent_name, phone, grade, lang, suspect, consent_contact, consent_text_version, updated_at)
         VALUES (?, ?, ?, ?, 8, 'vi', ?, 1, '2026-12-18', ?)`,
      ).bind(`${suspect}-${i}`, t + (suspect ? i : 1000 + i), `${suspect ? 'Rác' : 'Phụ huynh'} ${i}.`, `0912345${String(i).padStart(3, '0')}`, suspect, t);
    await env.DB.batch([...Array.from({ length: 130 }, (_, i) => add(i, 1)), ...Array.from({ length: 20 }, (_, i) => add(200 + i, 0))]);
    const mail = fakeMail();
    await runCron({ MAIL: mail as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' });
    const m = mail.send.mock.calls.map((c) => c[0] as { subject: string; text: string }).find((x) => x.subject.startsWith('Còn '))!;
    expect(m.subject).toBe('Còn 150 đăng ký chưa liên hệ (đã quá 12 giờ; trong đó 130 nghi spam)');
    const lines = m.text.split('\n').filter((l) => l.startsWith('- '));
    expect(lines).toHaveLength(100);
    expect(lines.slice(0, 20).every((l) => l.includes('Phụ huynh 2'))).toBe(true);
    expect(lines.slice(20).every((l) => l.includes('[nghi spam]'))).toBe(true);
    expect(m.text).toContain('… và 50 đăng ký khác.');
  });

  it('after a day when alerts were paused, the morning email starts with the newest enquiries, which had none (D-061)', async () => {
    await env.DB.prepare(`INSERT INTO counters (day, key, n) VALUES (?, 'paused:alerts', 1)`).bind(Math.floor(Date.now() / 86_400_000) - 1).run();
    // 120 in the afternoon, then one in the evening.
    const t = Date.now() - 15 * 3600_000;
    await env.DB.batch(
      Array.from({ length: 120 }, (_, i) =>
        env.DB.prepare(
          `INSERT INTO leads (id, created_at, parent_name, phone, grade, lang, consent_contact, consent_text_version, updated_at)
           VALUES (?, ?, 'Buổi chiều', '0912345678', 8, 'vi', 1, '2026-12-18', ?)`,
        ).bind(`afternoon-${i}`, t + i, t),
      ),
    );
    await addLead('evening', 3 * 3600_000);
    const mail = fakeMail();
    await runCron({ MAIL: mail as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' });
    const m = mail.send.mock.calls.map((c) => c[0] as { subject: string; text: string }).find((x) => x.subject.startsWith('Còn '))!;
    expect(m.subject).toBe('Còn 121 đăng ký chưa liên hệ');
    const lines = m.text.split('\n').filter((l) => l.startsWith('- '));
    expect(lines).toHaveLength(100);
    expect(lines[0]).toContain('Phụ huynh evening');
    expect(m.text).toContain('… và 21 đăng ký khác.');
    expect(m.text).toContain('tạm dừng một số email báo');
    expect(m.text).toContain('gần nhất lên đầu');
    expect(m.text).not.toContain('mọi đăng ký');
  });

  it('emails a morning digest of new leads older than 12 hours', async () => {
    await addLead('waiting', 13 * 3600_000, 'new', '0869026403');
    await addLead('fresh', 2 * 3600_000);
    await addLead('done', 20 * 3600_000, 'contacted', '0912345678');
    const mail = fakeMail();
    await runCron({ MAIL: mail as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' });
    // On a Monday the weekly heartbeat goes out as well (D-041).
    const sent = mail.send.mock.calls.map((c) => c[0] as { subject: string; text: string }).filter((m) => !m.subject.startsWith('Tuần qua'));
    expect(sent).toHaveLength(1);
    const m = sent[0];
    expect(m.text).toContain('0869 026 403');
    expect(m.text).toContain('Phụ huynh waiting');
    expect(m.text).not.toContain('Phụ huynh fresh');
    expect(m.text).not.toContain('0912 345 678');
    expect(m.subject).toBe('Còn 1 đăng ký chưa liên hệ (đã quá 12 giờ)');
    expect(m.text).toContain('chọn “Đã liên hệ” và bấm Lưu');
    // The tab where enquiries marked suspect come last (D-061).
    expect(m.text).toContain('https://linglot.vn/staff/leads?status=new');
  });

  it('sends no digest when nothing is waiting', async () => {
    await addLead('fresh', 2 * 3600_000);
    const mail = fakeMail();
    await runCron({ MAIL: mail as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' });
    expect(mail.send.mock.calls.filter((c) => !(c[0] as { subject: string }).subject.startsWith('Tuần qua'))).toEqual([]);
  });
});

describe('the "no leads for 48 hours" alert (spec §14, enrolment season)', async () => {
  const { runDaily } = await import('../../worker/scheduled');
  const H = 3600_000;
  // 07:00 Vietnam time on Tuesday 10 Feb 2027 (season) and on Tuesday 14 Sep 2027 (not season).
  const FEB = Date.UTC(2027, 1, 10, 0, 0);
  const SEP = Date.UTC(2027, 8, 14, 0, 0);
  const MON = Date.UTC(2027, 1, 15, 0, 0);
  const at = async (id: string, t: number, suspect = 0) =>
    env.DB.prepare(
      `INSERT INTO leads (id, created_at, parent_name, phone, grade, lang, consent_contact, consent_text_version, status, updated_at, suspect)
       VALUES (?, ?, 'PH', '0961704435', 8, 'vi', 1, '2026-12-18', 'contacted', ?, ?)`,
    ).bind(id, t, t, suspect).run();
  const mailEnv = () => {
    const mail = fakeMail();
    return { mail, env: { ...env, MAIL: mail as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' } as Env };
  };
  const subjects = (mail: ReturnType<typeof fakeMail>) => mail.send.mock.calls.map((c) => (c[0] as { subject: string }).subject);

  it('emails once the newest lead is 48 hours old in season', async () => {
    await at('a', FEB - 50 * H);
    const { mail, env: e } = mailEnv();
    await runDaily(e, FEB);
    expect(subjects(mail)).toEqual(['Không có đăng ký nào từ website trong 2 ngày']);
    expect((mail.send.mock.calls[0][0] as { text: string }).text).toContain('https://linglot.vn/lien-he');
  });

  it('stays quiet when a lead came in the last 48 hours', async () => {
    await at('a', FEB - 30 * H);
    const { mail, env: e } = mailEnv();
    await runDaily(e, FEB);
    expect(subjects(mail)).toEqual([]);
  });

  it('stays quiet out of season, and before the first lead ever', async () => {
    await at('a', SEP - 50 * H);
    const { mail, env: e } = mailEnv();
    await runDaily(e, SEP);
    await env.DB.prepare('DELETE FROM leads').run();
    await runDaily(e, FEB);
    expect(subjects(mail)).toEqual([]);
  });

  it('after the first alert, reminds only on Mondays', async () => {
    await at('a', FEB - 100 * H);
    const { mail, env: e } = mailEnv();
    await runDaily(e, FEB);
    expect(subjects(mail)).toEqual([]);
    await runDaily(e, MON);
    expect(subjects(mail).filter((s) => !s.startsWith('Tuần qua'))).toEqual(['Không có đăng ký nào từ website trong 2 ngày']);
  });

  it('does not count suspect leads: spam in the last 48 hours does not hide a quiet form (D-042)', async () => {
    await at('real', FEB - 50 * H);
    await at('bot', FEB - 2 * H, 1);
    const { mail, env: e } = mailEnv();
    await runDaily(e, FEB);
    expect(subjects(mail)).toEqual(['Không có đăng ký nào từ website trong 2 ngày']);
    expect((mail.send.mock.calls[0][0] as { text: string }).text).toContain(vnTimeOf(FEB - 50 * H));
  });

  it('stays quiet while only suspect leads have ever come in', async () => {
    await at('bot', FEB - 50 * H, 1);
    const { mail, env: e } = mailEnv();
    await runDaily(e, FEB);
    expect(subjects(mail)).toEqual([]);
  });
});

describe('the Monday heartbeat (D-041)', async () => {
  const { runDaily } = await import('../../worker/scheduled');
  const H = 3600_000;
  // 07:00 Vietnam time = 00:00 UTC. Monday 15 Feb 2027 and the Tuesday after it.
  const MON = Date.UTC(2027, 1, 15, 0, 0);
  const TUE = MON + 24 * H;
  // 23:30 UTC Sunday is already 06:30 Monday in Vietnam.
  const SUN_UTC_MON_VN = Date.UTC(2027, 1, 14, 23, 30);
  const lead = async (id: string, t: number, opts: { suspect?: number; status?: string } = {}) =>
    env.DB.prepare(
      `INSERT INTO leads (id, created_at, parent_name, phone, grade, lang, consent_contact, consent_text_version, status, updated_at, suspect)
       VALUES (?, ?, 'Nguyễn Thị Lan', '0912345678', 8, 'vi', 1, '2026-12-18', ?, ?, ?)`,
    ).bind(id, t, opts.status ?? 'contacted', t, opts.suspect ?? 0).run();
  const mailEnv = () => {
    const mail = fakeMail();
    return { mail, env: { ...env, MAIL: mail as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' } as Env };
  };
  const weeklyOf = (mail: ReturnType<typeof fakeMail>) =>
    mail.send.mock.calls.map((c) => c[0] as { subject: string; text: string; to: string }).filter((m) => m.subject.startsWith('Tuần qua'));

  it('sends the week’s counts to ALERT_TO on Monday, with the staff link and no personal data', async () => {
    await lead('a', MON - 2 * DAY, { status: 'new' });
    await lead('b', MON - 3 * DAY, { suspect: 1 });
    await lead('c', MON - 6 * DAY);
    await lead('old-open', MON - 9 * DAY, { status: 'new' });
    const { mail, env: e } = mailEnv();
    await runDaily(e, MON);
    const w = weeklyOf(mail);
    expect(w).toHaveLength(1);
    expect(w[0].to).toBe('staff@example.com');
    expect(w[0].subject).toBe('Tuần qua: 3 đăng ký mới (1 nghi spam), tổng cộng 2 chưa liên hệ');
    // The total is not only this week's: the body says so (D-049).
    expect(w[0].text).toContain('kể cả đăng ký từ trước tuần này và đăng ký nghi spam): 2');
    expect(w[0].text).toContain('Tuần nào không thấy, báo anh Trí.');
    expect(w[0].text).toContain('https://linglot.vn/staff/leads');
    for (const personal of ['Nguyễn Thị Lan', '0912', '912 345']) expect(w[0].subject + w[0].text).not.toContain(personal);
  });

  it('is sent even when every count is zero', async () => {
    const { mail, env: e } = mailEnv();
    await runDaily(e, MON);
    expect(weeklyOf(mail).map((m) => m.subject)).toEqual(['Tuần qua: 0 đăng ký mới (0 nghi spam), tổng cộng 0 chưa liên hệ']);
  });

  it('goes by the Vietnam day, and is not sent on other days', async () => {
    const { mail, env: e } = mailEnv();
    await runDaily(e, TUE);
    expect(weeklyOf(mail)).toEqual([]);
    await runDaily(e, SUN_UTC_MON_VN);
    expect(weeklyOf(mail)).toHaveLength(1);
  });

  // A D1 that fails every query whose SQL matches `bad` (D-048).
  const failingDb = (bad: RegExp): D1Database =>
    new Proxy(env.DB, {
      get(target, prop) {
        if (prop === 'prepare')
          return (sql: string) => {
            if (bad.test(sql)) throw new Error('D1_ERROR: transient');
            return target.prepare(sql);
          };
        if (prop === 'batch')
          return (stmts: D1PreparedStatement[]) => (bad.test('batch') ? Promise.reject(new Error('D1_ERROR: transient')) : target.batch(stmts));
        const v = Reflect.get(target, prop);
        return typeof v === 'function' ? v.bind(target) : v;
      },
    });

  it('is still sent when the quiet-alert query fails on an in-season Monday, and the run then reports the failure (D-048)', async () => {
    await lead('real', MON - 100 * H);
    const { mail, env: e } = mailEnv();
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(runDaily({ ...e, DB: failingDb(/MAX\(created_at\)/) }, MON)).rejects.toThrow('D1_ERROR');
    expect(weeklyOf(mail).map((m) => m.subject)).toEqual(['Tuần qua: 1 đăng ký mới (0 nghi spam), tổng cộng 0 chưa liên hệ']);
    expect(err.mock.calls.map((c) => String(c[0]))).toContain('quiet alert failed:');
    err.mockRestore();
  });

  it('is still sent when the clean-up and the digest query fail (D-048)', async () => {
    const { mail, env: e } = mailEnv();
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(runDaily({ ...e, DB: failingDb(/^batch$|status = 'new' AND created_at/) }, MON)).rejects.toThrow('D1_ERROR');
    expect(weeklyOf(mail)).toHaveLength(1);
    expect(err.mock.calls.map((c) => String(c[0]))).toEqual(expect.arrayContaining(['retention failed:', 'digest failed:']));
    err.mockRestore();
  });

  it('marks the run as failed when its own count query fails (D-048)', async () => {
    const { mail, env: e } = mailEnv();
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(runDaily({ ...e, DB: failingDb(/SUM\(suspect\)/) }, MON)).rejects.toThrow('D1_ERROR');
    expect(weeklyOf(mail)).toEqual([]);
    expect(err.mock.calls.map((c) => String(c[0]))).toContain('weekly heartbeat failed:');
    err.mockRestore();
  });

  it('a failing send is logged, never thrown', async () => {
    const e = { ...env, MAIL: { send: async () => { throw new Error('mail down'); } } as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' } as Env;
    await expect(runDaily(e, MON)).resolves.toBeUndefined();
  });
});
