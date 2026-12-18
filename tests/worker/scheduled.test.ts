import { createExecutionContext, createScheduledController, env, waitOnExecutionContext } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import worker from '../../worker/index';
import type { Env } from '../../worker/env';
import { fakeMail } from './helpers';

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

  it('deletes events older than 400 days and rate rows older than a day', async () => {
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO events (created_at, name) VALUES (?, 'form_start')`).bind(now - 401 * DAY),
      env.DB.prepare(`INSERT INTO events (created_at, name) VALUES (?, 'form_start')`).bind(now - 10 * DAY),
      env.DB.prepare(`INSERT INTO rate (ip_hash, created_at) VALUES ('a', ?)`).bind(now - 2 * DAY),
      env.DB.prepare(`INSERT INTO rate (ip_hash, created_at) VALUES ('b', ?)`).bind(now - 60_000),
    ]);
    await runCron();
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM events').first<{ n: number }>())!.n).toBe(1);
    expect((await env.DB.prepare('SELECT ip_hash FROM rate').all()).results).toEqual([{ ip_hash: 'b' }]);
  });

  it('emails a morning digest of new leads older than 12 hours', async () => {
    await addLead('waiting', 13 * 3600_000, 'new', '0869026403');
    await addLead('fresh', 2 * 3600_000);
    await addLead('done', 20 * 3600_000, 'contacted', '0912345678');
    const mail = fakeMail();
    await runCron({ MAIL: mail as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' });
    expect(mail.send).toHaveBeenCalledTimes(1);
    const m = mail.send.mock.calls[0][0] as { subject: string; text: string };
    expect(m.text).toContain('0869 026 403');
    expect(m.text).toContain('Phụ huynh waiting');
    expect(m.text).not.toContain('Phụ huynh fresh');
    expect(m.text).not.toContain('0912 345 678');
    expect(m.subject).toContain('1');
  });

  it('sends no digest when nothing is waiting', async () => {
    await addLead('fresh', 2 * 3600_000);
    const mail = fakeMail();
    await runCron({ MAIL: mail as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' });
    expect(mail.send).not.toHaveBeenCalled();
  });
});
