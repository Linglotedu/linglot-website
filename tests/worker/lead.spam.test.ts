import { env } from 'cloudflare:test';
import guide from '../../docs/huong-dan/khi-bi-tan-cong.md?raw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { counters, fakeMail, leads, noJsForm, ORIGIN, postLead, setCounter } from './helpers';

const withMail = (mail: ReturnType<typeof fakeMail>) => ({
  MAIL: mail as unknown as SendEmail,
  ALERT_TO: 'staff@example.com',
  ALERT_FROM: 'web@example.com',
});
const subjects = (mail: ReturnType<typeof fakeMail>) => mail.send.mock.calls.map((c) => (c[0] as { subject: string }).subject);
const texts = (mail: ReturnType<typeof fakeMail>) => mail.send.mock.calls.map((c) => (c[0] as { text: string }).text);
/** A form a bot filled: the hidden field has something in it. */
const botForm = (over: Record<string, string> = {}) => noJsForm({ website: 'http://spam.example', ...over });
/** The emails that say something is wrong today, by their subject. */
const JUNK_PAUSED = 'Nhiều đăng ký nghi spam: website tạm dừng email báo cho loại này';
const ALL_PAUSED = 'Quá nhiều đăng ký trong ngày: website tạm dừng email báo đăng ký mới';
const CLOSED = 'Form đăng ký đã ngừng nhận đến 7 giờ sáng';
/** Every one of them says until when: the next time the day's counters start again. */
const until = () => `7 giờ sáng ngày ${new Date((Math.floor(Date.now() / 86_400_000) + 1) * 86_400_000 + 7 * 3600_000).toISOString().slice(5, 10).split('-').reverse().join('/')}`;

describe('POST /api/lead spam signals (they mark, never refuse)', () => {
  it('honeypot filled: 303 and suspect = 1', async () => {
    const res = await postLead(botForm());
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

  it.each([
    ['a web address in the note', { note: 'Vay vốn nhanh https://vay.example/abc' }],
    ['a www address in the note', { note: 'Thiết kế web, xem www.example.com' }],
    ['a link written in HTML in the name', { parent_name: '<a href="//x.example">Lan</a>' }],
    ['a link written for a forum in the note', { note: '[url=x.example]rẻ[/url]' }],
  ])('%s: suspect, and the alert says not to open it', async (_, over) => {
    const mail = fakeMail();
    expect((await postLead(noJsForm(over), { env: withMail(mail) })).status).toBe(303);
    expect((await leads())[0].suspect).toBe(1);
    expect(subjects(mail)[0]).toContain('[Nghi spam]');
    expect(texts(mail)[0]).toMatch(/đường link.*đừng bấm/);
  });

  it('an ordinary note is not suspect', async () => {
    await postLead(noJsForm({ note: 'Con học lớp 8/2, điểm TB 8.5. Muốn thi IELTS 6.5; gọi sau 17h30.' }));
    expect((await leads())[0].suspect).toBe(0);
  });

  it('the 11th form of a day from one address is suspect; all are stored', async () => {
    for (let i = 10; i < 21; i++) {
      const res = await postLead(noJsForm({ phone: `09123456${i}` }));
      expect(res.status).toBe(303);
    }
    const rows = await leads();
    expect(rows).toHaveLength(11);
    expect(rows.filter((r) => r.suspect === 1).map((r) => r.phone)).toEqual(['0912345620']);
  });

  it('other addresses are not affected', async () => {
    await postLead(noJsForm({ phone: '0912345601' }));
    await setCounter('ip', 50);
    await postLead(noJsForm({ phone: '0912345602' }), { headers: { 'CF-Connecting-IP': '198.51.100.9' } });
    expect((await leads()).map((r) => r.suspect)).toEqual([0, 0]);
  });

  it('keeps only a salted SHA-256 of the address', async () => {
    await postLead(noJsForm());
    const { results } = await env.DB.prepare("SELECT key FROM counters WHERE key LIKE 'ip%'").all<{ key: string }>();
    expect(results).toHaveLength(1);
    expect(results[0].key).toMatch(/^ip:[0-9a-f]{64}$/);
    expect(JSON.stringify((await env.DB.prepare('SELECT * FROM counters').all()).results)).not.toContain('203.0.113.7');
  });

  it('counts no address when IP_SALT is missing', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await postLead(noJsForm(), { env: { IP_SALT: undefined } });
    expect(res.status).toBe(303);
    expect(await counters()).not.toHaveProperty('ip');
    expect(await leads()).toHaveLength(1);
    err.mockRestore();
  });
});

describe('IPv6 addresses count per /64, the block one subscriber controls (final review SEC4-2)', () => {
  it.each([
    ['2001:db8:1:2::1', '2001:db8:1:2:5::6'],
    ['2001:db8:1:2::1', '2001:0DB8:0001:0002:aaaa::1'],
    ['2001:db8::1', '2001:0db8:0000:0000:1:2:3:4'],
    ['2001:db8::1', '2001:db8:0:0::9'],
  ])('%s and %s count together', async (first, second) => {
    await postLead(noJsForm({ phone: '0912345601' }), { headers: { 'CF-Connecting-IP': first } });
    await setCounter('ip', 10);
    await postLead(noJsForm({ phone: '0912345602' }), { headers: { 'CF-Connecting-IP': second } });
    expect((await leads()).at(-1)!.suspect).toBe(1);
  });

  it('another /64 counts apart', async () => {
    await postLead(noJsForm({ phone: '0912345601' }), { headers: { 'CF-Connecting-IP': '2001:db8::1' } });
    await setCounter('ip', 10);
    await postLead(noJsForm({ phone: '0912345602' }), { headers: { 'CF-Connecting-IP': '2001:db8:0:1::1' } });
    expect((await leads()).at(-1)!.suspect).toBe(0);
  });

  // Some networks give one customer a whole /48. By its /64s alone it would count as 65,536 addresses,
  // and could use up the day's room for everybody.
  it('past 100 forms a day from one /48 the next are suspect, whatever their /64; other networks are not (D-061)', async () => {
    const mail = fakeMail();
    const post = (i: number, ip: string) => postLead(noJsForm({ phone: `091234560${i}` }), { headers: { 'CF-Connecting-IP': ip }, env: withMail(mail) });
    await post(1, '2001:db8:1:1::1');
    await setCounter('block', 99);
    await post(2, '2001:db8:1:2::1');
    await post(3, '2001:DB8:0001:3::1');
    await post(4, '2001:db8:2:1::1');
    await post(5, '203.0.113.9');
    expect((await leads()).map((r) => [r.phone, r.suspect])).toEqual([
      ['0912345601', 0], ['0912345602', 0], ['0912345603', 1], ['0912345604', 0], ['0912345605', 0],
    ]);
    expect(texts(mail)[2]).toContain('hơn 100 đăng ký từ cùng một dải địa chỉ mạng trong ngày');
    expect(JSON.stringify((await env.DB.prepare('SELECT * FROM counters').all()).results)).not.toContain('2001:');
  });
});

describe('floods: a day has room for far more than a centre gets, and past it nothing is written (D-061)', () => {
  /** Turned away: the form comes back filled in, with Zalo and the phone beside it. */
  async function expectFormBack(res: Response) {
    expect(res.status).toBe(429);
    const html = await res.text();
    expect(html).toContain('Chưa gửi được');
    expect(html).toContain('value="Nguyễn Thị Lan"');
    expect(html).toContain('Con cần ôn thi vào lớp 10');
    expect(html).toContain('https://zalo.me/');
    expect(html).toContain('href="tel:+84');
  }

  it('one address: the 100th form of a day is stored, the 101st comes back', async () => {
    await postLead(noJsForm({ phone: '0912345601' }));
    await setCounter('ip', 99);
    expect((await postLead(noJsForm({ phone: '0912345602' }))).status).toBe(303);
    await expectFormBack(await postLead(noJsForm({ phone: '0912345603' })));
    expect(await leads()).toHaveLength(2);
  });

  it('one address past its limit: one email tells staff, and nothing else is written', async () => {
    await postLead(noJsForm({ phone: '0912345601' }));
    await setCounter('ip', 100);
    const mail = fakeMail();
    expect((await postLead(noJsForm({ phone: '0912345602' }), { env: withMail(mail) })).status).toBe(429);
    const before = await counters();
    for (let i = 3; i < 6; i++) expect((await postLead(noJsForm({ phone: `091234560${i}` }), { env: withMail(mail) })).status).toBe(429);
    expect(await counters()).toEqual(before);
    expect(await leads()).toHaveLength(1);
    expect(subjects(mail)).toEqual([JUNK_PAUSED]);
  });

  it('one address past its limit: other addresses are served, and the same one again the next day', async () => {
    await postLead(noJsForm({ phone: '0912345601' }));
    await setCounter('ip', 100);
    expect((await postLead(noJsForm({ phone: '0912345602' }), { headers: { 'CF-Connecting-IP': '198.51.100.9' } })).status).toBe(303);
    expect((await postLead(noJsForm({ phone: '0912345603' }))).status).toBe(429);
    await env.DB.prepare('UPDATE counters SET day = day - 1').run();
    expect((await postLead(noJsForm({ phone: '0912345603' }))).status).toBe(303);
  });

  it('the command in the guide opens a closed form again on the same day, and a second flood is reported again', async () => {
    const command = /--command "(UPDATE counters [^"]+)"/.exec(guide)![1];
    const mail = fakeMail();
    const post = (i: number) => postLead(noJsForm({ phone: `091234560${i}` }), { env: withMail(mail) });
    /** The day's alerts are used up, then its room for enquiries. */
    const flood = async (i: number) => {
      await setCounter('alerts', 500);
      expect((await post(i)).status).toBe(303);
      await setCounter('stored', 3000);
      expect((await post(i + 1)).status).toBe(429);
    };
    await flood(1);
    expect(subjects(mail)).toEqual([ALL_PAUSED, CLOSED]);
    await env.DB.prepare(command).run();
    // The morning email still knows that alerts were paused.
    expect(await counters()).toHaveProperty(['paused:alerts']);
    mail.send.mockClear();
    expect((await post(3)).status).toBe(303);
    expect(subjects(mail)[0]).toContain('Đăng ký mới');
    mail.send.mockClear();
    await flood(4);
    expect(subjects(mail)).toEqual([ALL_PAUSED, CLOSED]);
  });

  it('junk has its own share: past 1,000 suspect ones a day they come back, and a parent is still stored', async () => {
    await setCounter('stored:suspect', 999);
    expect((await postLead(botForm({ phone: '0912345601' }))).status).toBe(303);
    await expectFormBack(await postLead(botForm({ phone: '0912345602' })));
    expect((await postLead(noJsForm({ phone: '0912345603' }))).status).toBe(303);
    expect((await leads()).map((r) => r.phone)).toEqual(['0912345601', '0912345603']);
  });

  it('past 3,000 ordinary ones a day the form comes back, and one email tells staff at once', async () => {
    const mail = fakeMail();
    const from = (i: number) => ({ headers: { 'CF-Connecting-IP': `198.51.100.${i}` }, env: withMail(mail) });
    await setCounter('stored', 2999);
    expect((await postLead(noJsForm({ phone: '0912345601' }), from(1))).status).toBe(303);
    mail.send.mockClear();
    await expectFormBack(await postLead(noJsForm({ phone: '0912345602' }), from(2)));
    expect(subjects(mail)).toEqual([CLOSED]);
    expect(texts(mail)[0]).toContain('docs/huong-dan/khi-bi-tan-cong.md');
    expect(texts(mail)[0]).toContain(until());
    const before = await counters();
    await expectFormBack(await postLead(noJsForm({ phone: '0912345603' }), from(3)));
    expect(await counters()).toEqual(before);
    expect(mail.send).toHaveBeenCalledTimes(1);
    expect(await leads()).toHaveLength(1);
  });

  it('answers an English form in English', async () => {
    await setCounter('stored', 3000);
    const res = await postLead(noJsForm({ lang: 'en' }));
    expect(res.status).toBe(429);
    expect(await res.text()).toContain('Not sent');
  });
});

describe('floods: the inbox (D-061)', () => {
  it('past 30 suspect alerts a day: one email says they are paused, and a parent’s alert still arrives', async () => {
    const mail = fakeMail();
    await setCounter('alerts:suspect', 29);
    for (let i = 1; i < 5; i++) expect((await postLead(botForm({ phone: `091234560${i}` }), { env: withMail(mail) })).status).toBe(303);
    await postLead(noJsForm({ phone: '0912345609' }), { env: withMail(mail) });
    expect(await leads()).toHaveLength(5);
    const sent = subjects(mail);
    expect(sent).toHaveLength(3);
    expect(sent[0]).toContain('0912 345 601');
    expect(sent[1]).toBe(JUNK_PAUSED);
    expect(texts(mail)[1]).toContain(`${ORIGIN}/staff/leads?suspect=1`);
    // What comes next, because no other email says it: past the limits these are not stored either.
    expect(texts(mail)[1]).toMatch(/tạm ngừng lưu đăng ký nghi spam.*Zalo/);
    expect(texts(mail)[1]).toContain(until());
    expect(sent[2]).toContain('0912 345 609');
  });

  it('past 500 ordinary alerts a day: every form is stored, and one email says alerts are paused', async () => {
    const mail = fakeMail();
    await setCounter('alerts', 500);
    for (let i = 1; i < 4; i++) await postLead(noJsForm({ phone: `091234560${i}` }), { env: withMail(mail) });
    expect(await leads()).toHaveLength(3);
    expect(subjects(mail)).toEqual([ALL_PAUSED]);
    expect(texts(mail)[0]).toContain(`${ORIGIN}/staff/leads?status=new`);
    expect(texts(mail)[0]).toContain(until());
  });

  it('the email about junk does not use up the one about parents', async () => {
    const mail = fakeMail();
    await setCounter('alerts:suspect', 30);
    await setCounter('alerts', 500);
    await postLead(botForm({ phone: '0912345601' }), { env: withMail(mail) });
    await postLead(noJsForm({ phone: '0912345602' }), { env: withMail(mail) });
    expect(subjects(mail)).toEqual([JUNK_PAUSED, ALL_PAUSED]);
  });

  it('a form sent three times uses one alert', async () => {
    const mail = fakeMail();
    for (let i = 0; i < 3; i++) await postLead(noJsForm(), { env: withMail(mail) });
    expect(mail.send).toHaveBeenCalledTimes(1);
    expect((await counters()).alerts).toBe(1);
  });

  it('many at the same moment: no more alerts than the day allows, and one email about the pause', async () => {
    const mail = fakeMail();
    await setCounter('alerts:suspect', 20);
    await Promise.all(
      Array.from({ length: 25 }, (_, i) =>
        postLead(botForm({ phone: `09123456${10 + i}` }), { headers: { 'CF-Connecting-IP': `198.51.100.${i}` }, env: withMail(mail) }),
      ),
    );
    expect(await leads()).toHaveLength(25);
    expect(subjects(mail).filter((s) => s.startsWith('[Nghi spam]'))).toHaveLength(10);
    expect(subjects(mail).filter((s) => s === JUNK_PAUSED)).toHaveLength(1);
  });

  it('an email about the pause that could not be sent is tried again after ten minutes, not at every form', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const mail = fakeMail();
    mail.send.mockRejectedValueOnce(new Error('mail down'));
    await setCounter('alerts', 500);
    const post = (i: number) => postLead(noJsForm({ phone: `091234560${i}` }), { env: withMail(mail) });
    await post(1);
    await post(2);
    expect(mail.send).toHaveBeenCalledTimes(1);
    await env.DB.prepare("UPDATE counters SET n = n - 600000 WHERE key = 'paused:alerts'").run();
    await post(3);
    await post(4);
    expect(subjects(mail)).toEqual([ALL_PAUSED, ALL_PAUSED]);
    err.mockRestore();
  });

  it('an enquiry that is stored is emailed even when its alert cannot be counted', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const DB = {
      prepare: (sql: string) => {
        if (sql.includes('WHERE n <')) throw new Error('D1 down');
        return env.DB.prepare(sql);
      },
      batch: (s: D1PreparedStatement[]) => env.DB.batch(s),
    } as unknown as D1Database;
    const mail = fakeMail();
    expect((await postLead(noJsForm(), { env: { ...withMail(mail), DB } })).status).toBe(303);
    expect(await leads()).toHaveLength(1);
    expect(subjects(mail)[0]).toContain('Đăng ký mới');
    err.mockRestore();
  });

  it('without its counters the form still works: the alert carries the enquiry', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await env.DB.prepare('ALTER TABLE counters RENAME TO away').run();
    try {
      const mail = fakeMail();
      expect((await postLead(noJsForm(), { env: withMail(mail) })).status).toBe(303);
      expect(subjects(mail)[0]).toContain('[CHƯA LƯU]');
    } finally {
      await env.DB.prepare('ALTER TABLE away RENAME TO counters').run();
      err.mockRestore();
    }
  });

  describe('while the database is down', async () => {
    const { unsaved } = await import('../../worker/lead');
    const brokenDb = { prepare: () => { throw new Error('D1 down'); } } as unknown as D1Database;
    const day = () => Math.floor(Date.now() / 86_400_000);
    beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}));
    afterEach(() => {
      Object.assign(unsaved, { day: 0, sent: 0 });
      vi.restoreAllMocks();
    });

    it('one running copy sends at most 500 alerts a day, then the form comes back', async () => {
      const mail = fakeMail();
      const post = () => postLead(noJsForm(), { env: { ...withMail(mail), DB: brokenDb } });
      Object.assign(unsaved, { day: day(), sent: 499 });
      expect((await post()).status).toBe(303);
      const res = await post();
      expect(res.status).toBe(503);
      expect(await res.text()).toContain('value="Nguyễn Thị Lan"');
      expect(mail.send).toHaveBeenCalledTimes(1);
      unsaved.day -= 1;
      expect((await post()).status).toBe(303);
    });

    it('junk uses at most 30 of them, so a parent’s enquiry still arrives', async () => {
      const mail = fakeMail();
      Object.assign(unsaved, { day: day(), sent: 30 });
      expect((await postLead(botForm(), { env: { ...withMail(mail), DB: brokenDb } })).status).toBe(503);
      expect(mail.send).not.toHaveBeenCalled();
      expect((await postLead(noJsForm(), { env: { ...withMail(mail), DB: brokenDb } })).status).toBe(303);
      expect(subjects(mail)[0]).toContain('[CHƯA LƯU]');
    });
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
