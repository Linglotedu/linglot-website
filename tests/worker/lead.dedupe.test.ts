import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { fakeMail, leads, noJsForm, postLead } from './helpers';

const mailEnv = () => ({ MAIL: fakeMail() as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' });

describe('POST /api/lead dedupe', () => {
  it('two identical posts: both 303, one row, one alert', async () => {
    const e = mailEnv();
    const a = await postLead(noJsForm(), { env: e });
    const b = await postLead(noJsForm({ phone: '+84 961 704 435' }), { env: e });
    expect([a.status, b.status]).toEqual([303, 303]);
    expect(b.headers.get('location')).toBe('/cam-on');
    expect(await leads()).toHaveLength(1);
    expect((e.MAIL as unknown as ReturnType<typeof fakeMail>).send).toHaveBeenCalledTimes(1);
  });

  it('two simultaneous identical posts store one row', async () => {
    const [a, b] = await Promise.all([postLead(noJsForm()), postLead(noJsForm())]);
    expect([a.status, b.status]).toEqual([303, 303]);
    expect(await leads()).toHaveLength(1);
  });

  it('a corrected resend from the same phone (different details) is kept, not dropped', async () => {
    await postLead(noJsForm());
    await postLead(noJsForm({ note: 'Sửa lại: con học lớp 9' , grade: '9' }));
    expect(await leads()).toHaveLength(2);
  });

  it('the same phone after 10 minutes is a new lead', async () => {
    await postLead(noJsForm());
    await env.DB.prepare('UPDATE leads SET created_at = created_at - 11 * 60 * 1000').run();
    await postLead(noJsForm());
    expect(await leads()).toHaveLength(2);
  });
});

describe('dedupe and the news consent', () => {
  it('a resend that newly ticks "receive news" is stored as a new consent record', async () => {
    await postLead(noJsForm());
    await postLead(noJsForm({ consent_news: 'on' }));
    const rows = await leads();
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.consent_news)).toEqual([0, 1]);
  });
});
