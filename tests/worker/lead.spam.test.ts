import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { leads, noJsForm, postLead } from './helpers';

describe('POST /api/lead spam signals (never rejected)', () => {
  it('honeypot filled: 303 and suspect = 1', async () => {
    const res = await postLead(noJsForm({ website: 'http://spam.example' }));
    expect(res.status).toBe(303);
    expect((await leads())[0].suspect).toBe(1);
  });

  it('sent less than 3 s after the page set ts: suspect = 1', async () => {
    await postLead(noJsForm({ ts: String(Date.now() - 1000) }));
    expect((await leads())[0].suspect).toBe(1);
  });

  it('sent 20 s after ts: not suspect', async () => {
    await postLead(noJsForm({ ts: String(Date.now() - 20_000) }));
    expect((await leads())[0].suspect).toBe(0);
  });

  it('a ts in the future (phone clock ahead) is not suspect', async () => {
    await postLead(noJsForm({ ts: String(Date.now() + 120_000) }));
    expect((await leads())[0].suspect).toBe(0);
  });

  it('more than 5 leads from one IP in 10 minutes: the 6th is suspect, all stored', async () => {
    for (let i = 0; i < 6; i++) {
      const res = await postLead(noJsForm({ phone: `091234567${i}` }));
      expect(res.status).toBe(303);
    }
    const rows = await leads();
    expect(rows).toHaveLength(6);
    expect(rows.map((r) => r.suspect)).toEqual([0, 0, 0, 0, 0, 1]);
  });

  it('other IPs are not affected', async () => {
    for (let i = 0; i < 6; i++) await postLead(noJsForm({ phone: `091234567${i}` }), { headers: { 'CF-Connecting-IP': `198.51.100.${i}` } });
    expect((await leads()).every((r) => r.suspect === 0)).toBe(true);
  });

  it('stores only a salted SHA-256 of the IP in the rate table', async () => {
    await postLead(noJsForm());
    const { results } = await env.DB.prepare('SELECT ip_hash FROM rate').all<{ ip_hash: string }>();
    expect(results).toHaveLength(1);
    expect(results[0].ip_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(results[0].ip_hash).not.toContain('203.0.113.7');
  });

  it('records no IP at all when IP_SALT is missing', async () => {
    const res = await postLead(noJsForm(), { env: { IP_SALT: undefined } });
    expect(res.status).toBe(303);
    const { results } = await env.DB.prepare('SELECT * FROM rate').all();
    expect(results).toHaveLength(0);
    expect(await leads()).toHaveLength(1);
  });
});

describe('a flood from one address (alerts capped, every lead still stored)', () => {
  it('stores all 25 leads but sends alerts only for the first 20', async () => {
    const { fakeMail } = await import('./helpers');
    const mail = fakeMail();
    for (let i = 0; i < 25; i++) {
      const res = await postLead(noJsForm({ phone: `0912345${String(i).padStart(3, '0')}` }), {
        env: { MAIL: mail as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' },
      });
      expect(res.status).toBe(303);
    }
    const rows = await leads();
    expect(rows).toHaveLength(25);
    expect(rows.filter((r) => r.suspect === 1)).toHaveLength(20);
    expect(mail.send).toHaveBeenCalledTimes(20);
  });
});
