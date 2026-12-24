import { env } from 'cloudflare:test';
import { describe, expect, it, vi } from 'vitest';
import { leads, noJsForm, ORIGIN, postLead } from './helpers';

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

describe('a flood past any real use: more than 60 forms in 10 minutes from one address (D-059)', () => {
  const MIN = 60_000;
  const rows = async () => (await env.DB.prepare('SELECT COUNT(*) AS n FROM rate').first<{ n: number }>())!.n;
  /** One real post, then the same address made to look as if it had posted n times, `ago` ms ago. */
  async function posted(n: number, ago = MIN) {
    await postLead(noJsForm());
    const hash = (await env.DB.prepare('SELECT ip_hash FROM rate').first<{ ip_hash: string }>())!.ip_hash;
    await env.DB.prepare('DELETE FROM rate').run();
    const add = env.DB.prepare('INSERT INTO rate (ip_hash, created_at) VALUES (?, ?)');
    await env.DB.batch(Array.from({ length: n }, (_, i) => add.bind(hash, Date.now() - ago - i)));
    await env.DB.prepare('DELETE FROM leads').run();
  }

  it('the 60th is still stored; the 61st is not, and the form comes back filled in, with Zalo and the phone', async () => {
    await posted(59);
    expect((await postLead(noJsForm({ phone: '0912345601' }))).status).toBe(303);
    const res = await postLead(noJsForm({ phone: '0912345602' }));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
    const html = await res.text();
    expect(html).toContain('Gửi quá nhiều lần');
    expect(html).toContain('value="Nguyễn Thị Lan"');
    expect(html).toContain('Con cần ôn thi vào lớp 10');
    expect(html).toContain('https://zalo.me/');
    expect(html).toContain('href="tel:+84');
    expect(await leads()).toHaveLength(1);
  });

  it('writes nothing more to the database and sends no email while it lasts', async () => {
    const { fakeMail } = await import('./helpers');
    const mail = fakeMail();
    await posted(60);
    for (let i = 0; i < 3; i++) {
      const res = await postLead(noJsForm({ phone: `091234561${i}` }), {
        env: { MAIL: mail as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' },
      });
      expect(res.status).toBe(429);
    }
    expect(await rows()).toBe(60);
    expect(await leads()).toHaveLength(0);
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('answers an English form in English', async () => {
    await posted(60);
    const res = await postLead(noJsForm({ lang: 'en' }));
    expect(res.status).toBe(429);
    expect(await res.text()).toContain('Too many requests');
  });

  it('another address is not affected, and the same one can send again after 10 minutes', async () => {
    await posted(60);
    expect((await postLead(noJsForm(), { headers: { 'CF-Connecting-IP': '198.51.100.9' } })).status).toBe(303);
    await env.DB.prepare('UPDATE rate SET created_at = created_at - ?').bind(10 * MIN).run();
    expect((await postLead(noJsForm({ phone: '0912345603' }))).status).toBe(303);
  });
});

describe('IPv6 addresses count per /64, the block one subscriber controls (final review SEC4-2)', () => {
  it('six posts from six addresses in one /64: the 6th is suspect', async () => {
    for (let i = 0; i < 6; i++) {
      await postLead(noJsForm({ phone: `091234567${i}` }), { headers: { 'CF-Connecting-IP': `2001:db8:1:2:${i}::${i + 1}` } });
    }
    expect((await leads()).map((r) => r.suspect)).toEqual([0, 0, 0, 0, 0, 1]);
  });

  it('a compressed and a full spelling of the same /64 count together; another /64 does not', async () => {
    const ips = ['2001:db8::1', '2001:0db8:0000:0000:aaaa::1', '2001:DB8:0:0:1:2:3:4', '2001:db8::ffff', '2001:db8:0:0::9', '2001:db8::7'];
    for (const [i, ip] of ips.entries()) await postLead(noJsForm({ phone: `091234567${i}` }), { headers: { 'CF-Connecting-IP': ip } });
    expect((await leads()).at(-1)!.suspect).toBe(1);
    await postLead(noJsForm({ phone: '0912345699' }), { headers: { 'CF-Connecting-IP': '2001:db8:0:1::1' } });
    expect((await leads()).at(-1)!.suspect).toBe(0);
  });
});

describe('a form posted from another website (final review SEC4-4)', () => {
  const mailEnv = () => {
    return { MAIL: { send: vi.fn(async () => ({ messageId: 't' })) }, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' };
  };
  it('is stored, marked suspect, and sends no alert', async () => {
    const e = mailEnv();
    const res = await postLead(noJsForm(), { headers: { Origin: 'https://evil.example' }, env: e as never });
    expect(res.status).toBe(303);
    const [row] = await leads();
    expect(row.suspect).toBe(1);
    expect(e.MAIL.send).not.toHaveBeenCalled();
  });

  it('a missing Origin, "null" or the site itself is normal when the browser does not say cross-site', async () => {
    const cases: Array<[string | undefined, string | undefined]> = [
      [undefined, undefined], ['null', undefined], [ORIGIN, undefined],
      [undefined, 'same-origin'], ['null', 'same-origin'], [ORIGIN, 'same-origin'], ['null', 'none'],
    ];
    for (const [i, [origin, site]] of cases.entries()) {
      const e = mailEnv();
      const headers: Record<string, string> = { 'CF-Connecting-IP': `203.0.113.${20 + i}` };
      if (origin) headers.Origin = origin;
      if (site) headers['Sec-Fetch-Site'] = site;
      await postLead(noJsForm({ phone: `09123456${String(i).padStart(2, '0')}` }), { headers, env: e as never });
      const label = `${origin} ${site}`;
      expect((await leads()).at(-1)!.suspect, label).toBe(0);
      expect(e.MAIL.send, label).toHaveBeenCalledTimes(1);
    }
  });

  it('"null" or no Origin from a cross-site page is marked too (final review SEC5-1)', async () => {
    // A hostile page with referrer policy no-referrer, or a sandboxed iframe, sends Origin: null;
    // the browser still says Sec-Fetch-Site: cross-site, which a page cannot change.
    for (const [i, origin] of ['null', undefined, 'https://evil.example'].entries()) {
      const e = mailEnv();
      const headers: Record<string, string> = { 'Sec-Fetch-Site': 'cross-site' };
      if (origin) headers.Origin = origin;
      await postLead(noJsForm({ phone: `098765432${i}` }), { headers, env: e as never });
      const row = (await leads()).at(-1)!;
      expect(row.suspect, String(origin)).toBe(1);
      expect(e.MAIL.send, String(origin)).not.toHaveBeenCalled();
    }
  });
});
