import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { counters, fakeMail, leads, noJsForm, postLead } from './helpers';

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

  // The day's numbers also limit what is written to the database (D-061). If repeats did not count, the
  // same form sent from ever new addresses would write without end.
  it('a repeat is not stored, but counts towards the day', async () => {
    await postLead(noJsForm());
    await postLead(noJsForm());
    expect(await leads()).toHaveLength(1);
    expect(await counters()).toMatchObject({ ip: 2, stored: 2 });
  });

  it('a corrected resend from the same phone (different details) is kept, not dropped', async () => {
    await postLead(noJsForm());
    await postLead(noJsForm({ note: 'Sửa lại: con học lớp 9' , grade: '9' }));
    expect(await leads()).toHaveLength(2);
  });

  it('one number sent over and over costs no more to check than a few forms (D-061)', async () => {
    const at = Date.now() - 60_000;
    await env.DB.batch(
      Array.from({ length: 300 }, (_, i) =>
        env.DB.prepare(
          `INSERT INTO leads (id, created_at, parent_name, phone, grade, lang, consent_contact, consent_text_version, updated_at)
           VALUES (?, ?, ?, '0961704435', 8, 'vi', 1, '2026-12-18', ?)`,
        ).bind(crypto.randomUUID(), at + i, `PH ${i}`, at),
      ),
    );
    let read = 0;
    const DB = {
      prepare: (sql: string) => env.DB.prepare(sql),
      batch: async (statements: D1PreparedStatement[]) => {
        const results = await env.DB.batch(statements);
        for (const r of results) read += r.meta.rows_read;
        return results;
      },
    } as unknown as D1Database;
    // The first is new and kept, the second repeats it.
    for (let i = 0; i < 2; i++) expect((await postLead(noJsForm(), { env: { DB } })).status).toBe(303);
    expect(await leads()).toHaveLength(301);
    expect(read).toBeLessThan(100);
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
