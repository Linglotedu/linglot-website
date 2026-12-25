import { env } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { accessEnv, mockCerts, token } from './access-helpers';
import { call, ORIGIN } from './helpers';

const ID1 = '11111111-1111-4111-8111-111111111111';
const ID2 = '22222222-2222-4222-8222-222222222222';

async function seed() {
  const base = Date.UTC(2026, 11, 18, 3, 5); // 10:05 in Vietnam
  const ins = (id: string, at: number, name: string, phone: string, status: string, extra: Partial<Record<string, unknown>> = {}) =>
    env.DB.prepare(
      `INSERT INTO leads (id, created_at, parent_name, phone, grade, subjects, note, lang, page, page_path, utm_source,
        in_app, suspect, consent_contact, consent_news, consent_text_version, status, handled_by, source_heard, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'home', '/', ?, ?, ?, 1, 0, '2026-12-18', ?, NULL, NULL, ?)`,
    ).bind(id, at, name, phone, extra.grade ?? 9, extra.subjects ?? 'english,maths', extra.note ?? '', extra.lang ?? 'vi',
      extra.utm ?? null, extra.in_app ?? 0, extra.suspect ?? 0, status, at);
  await env.DB.batch([
    ins(ID1, base, 'Nguyễn Thị Lan', '0961704435', 'new', { note: 'Con cần ôn thi <vào 10> & "chuyên"', utm: 'facebook', in_app: 1 }),
    ins(ID2, base + 3600_000, '=HYPERLINK("http://x")', '0869026403', 'contacted', { suspect: 1, lang: 'en' }),
  ]);
}

const auth = async (headers: Record<string, string> = {}) => ({ 'Cf-Access-Jwt-Assertion': await token(), ...headers });
const get = async (path: string, headers?: Record<string, string>) =>
  call(new Request(`${ORIGIN}${path}`, { headers: headers ?? (await auth()) }), accessEnv);
const post = async (path: string, fields: Record<string, string>, headers?: Record<string, string>) =>
  call(
    new Request(`${ORIGIN}${path}`, {
      method: 'POST',
      headers: headers ?? (await auth({ Origin: ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded' })),
      body: new URLSearchParams(fields),
    }),
    accessEnv,
  );
const row = (id: string) => env.DB.prepare('SELECT * FROM leads WHERE id = ?').bind(id).first<Record<string, unknown>>();

beforeEach(async () => {
  mockCerts();
  await seed();
});
afterEach(() => vi.restoreAllMocks());

describe('staff lead view: access', () => {
  it('answers 403 to every /staff path without an Access token, and never shows a lead', async () => {
    for (const path of ['/staff', '/staff/', '/staff/leads', '/staff/leads.csv', '/staff/anything']) {
      const res = await get(path, {});
      expect(res.status, path).toBe(403);
      const body = await res.text();
      expect(body).not.toContain('Nguyễn Thị Lan');
      expect(res.headers.get('x-robots-tag')).toContain('noindex');
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
    const p = await post(`/staff/leads/${ID1}`, { status: 'enrolled' }, { Origin: ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded' });
    expect(p.status).toBe(403);
    expect((await row(ID1))!.status).toBe('new');
  });

  it('answers 403 to a token for another Access app', async () => {
    const res = await get('/staff/leads', { 'Cf-Access-Jwt-Assertion': await token({ aud: ['other-app'] }) });
    expect(res.status).toBe(403);
  });

  it('stays closed when Access is not configured, even with a token', async () => {
    const res = await call(new Request(`${ORIGIN}/staff/leads`, { headers: await auth() }), { ACCESS_TEAM_DOMAIN: '', ACCESS_AUD: '' });
    expect(res.status).toBe(403);
  });
});

describe('staff lead view: list', () => {
  it('lists the seeded leads newest first, escaped, with call and Zalo links, in Vietnamese', async () => {
    const res = await get('/staff/leads');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(res.headers.get('x-robots-tag')).toContain('noindex');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const html = await res.text();
    expect(html).toContain('<html lang="vi">');
    expect(html).toContain('Nguyễn Thị Lan');
    expect(html).toContain('href="tel:+84961704435"');
    expect(html).toContain('href="https://zalo.me/0961704435"');
    expect(html).toContain('0961 704 435');
    expect(html).toContain('18/12/2026 10:05');
    expect(html).toContain('Con cần ôn thi &lt;vào 10&gt; &amp; &quot;chuyên&quot;');
    expect(html).not.toContain('<vào 10>');
    // newest first
    expect(html.indexOf('HYPERLINK')).toBeLessThan(html.indexOf('Nguyễn Thị Lan'));
    // one update form per lead, posting to its own URL
    expect(html).toContain(`action="/staff/leads/${ID1}"`);
    expect(html).toContain(`action="/staff/leads/${ID2}"`);
    // the signed-in email is shown
    expect(html).toContain('staff@linglot.vn');
    // suspect flag is visible
    expect(html).toContain('Nghi spam');
    // no script at all
    expect(html).not.toContain('<script');
  });

  it('filters by status', async () => {
    const html = await (await get('/staff/leads?status=new')).text();
    expect(html).toContain('Nguyễn Thị Lan');
    expect(html).not.toContain('HYPERLINK');
    const all = await (await get('/staff/leads?status=bogus')).text();
    expect(all).toContain('Nguyễn Thị Lan');
    expect(all).toContain('HYPERLINK');
  });

  it('sends /staff and /staff/ to the list', async () => {
    for (const p of ['/staff', '/staff/']) {
      const res = await get(p);
      expect(res.status).toBe(303);
      expect(res.headers.get('location')).toBe('/staff/leads');
    }
  });

  it('answers 404 to unknown staff paths once signed in', async () => {
    expect((await get('/staff/nope')).status).toBe(404);
  });
});

describe('staff lead view: updating a lead', () => {
  it('changes the status and "heard from", records who did it, and goes back to the list', async () => {
    const res = await post(`/staff/leads/${ID1}`, { status: 'contacted', source_heard: '  Facebook \n nhóm phụ huynh ', back: 'new' });
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe(`/staff/leads?status=new&saved=${ID1}#lead-${ID1}`);
    const r = (await row(ID1))!;
    expect(r.status).toBe('contacted');
    expect(r.handled_by).toBe('staff@linglot.vn');
    expect(r.source_heard).toBe('Facebook nhóm phụ huynh');
    expect(r.updated_at as number).toBeGreaterThan(Date.UTC(2026, 11, 18, 3, 5));
  });

  it('says what was saved when it goes back to the list, even if the lead left the filter', async () => {
    const res = await post(`/staff/leads/${ID1}`, { status: 'contacted', back: 'new' });
    const html = await (await get(res.headers.get('location')!.split('#')[0])).text();
    expect(html).toContain('Đã lưu: Nguyễn Thị Lan → Đã liên hệ');
    expect(html).not.toContain(`id="lead-${ID1}"`);
    expect(await (await get('/staff/leads?saved=<script>')).text()).not.toContain('Đã lưu');
  });

  it('ignores an unknown "back" filter', async () => {
    const res = await post(`/staff/leads/${ID1}`, { status: 'enrolled', back: 'https://evil.example' });
    expect(res.headers.get('location')).toBe(`/staff/leads?saved=${ID1}#lead-${ID1}`);
  });

  it('refuses an unknown status with 400 and changes nothing', async () => {
    const res = await post(`/staff/leads/${ID1}`, { status: 'deleted' });
    expect(res.status).toBe(400);
    expect((await row(ID1))!.status).toBe('new');
  });

  it('answers 404 for a lead that does not exist', async () => {
    const res = await post('/staff/leads/33333333-3333-4333-8333-333333333333', { status: 'contacted' });
    expect(res.status).toBe(404);
    expect((await post('/staff/leads/not-a-uuid', { status: 'contacted' })).status).toBe(404);
  });

  it('refuses a post from another site (CSRF), even with a valid token', async () => {
    for (const origin of ['https://evil.example', 'null']) {
      const res = await post(`/staff/leads/${ID1}`, { status: 'closed' }, await auth({ Origin: origin, 'Content-Type': 'application/x-www-form-urlencoded' }));
      expect(res.status).toBe(403);
    }
    const noOrigin = await post(`/staff/leads/${ID1}`, { status: 'closed' }, await auth({ 'Content-Type': 'application/x-www-form-urlencoded' }));
    expect(noOrigin.status).toBe(403);
    const viaReferer = await post(`/staff/leads/${ID1}`, { status: 'closed' }, await auth({ Referer: `${ORIGIN}/staff/leads`, 'Content-Type': 'application/x-www-form-urlencoded' }));
    expect(viaReferer.status).toBe(303);
    expect((await row(ID1))!.status).toBe('closed');
  });

  it('caps "heard from" at 120 characters', async () => {
    await post(`/staff/leads/${ID1}`, { status: 'contacted', source_heard: 'x'.repeat(500) });
    expect(((await row(ID1))!.source_heard as string).length).toBe(120);
  });

  it('answers 405 to other methods on a lead', async () => {
    const res = await call(new Request(`${ORIGIN}/staff/leads/${ID1}`, { method: 'DELETE', headers: await auth({ Origin: ORIGIN }) }), accessEnv);
    expect(res.status).toBe(405);
  });
});

describe('staff lead view: deleting a lead on request (spec §13.1)', () => {
  it('deletes the lead for good when the box is ticked, and says so', async () => {
    const res = await post(`/staff/leads/${ID1}/delete`, { confirm: 'on', back: 'new' });
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/staff/leads?status=new&deleted=1');
    expect(await row(ID1)).toBeNull();
    const html = await (await get('/staff/leads?deleted=1')).text();
    expect(html).toContain('Đã xóa vĩnh viễn 1 đăng ký');
    expect(html).not.toContain('Nguyễn Thị Lan');
  });

  it('erases every lead from the same phone, since the request covers all the parent sent (final review SEC-4)', async () => {
    const ID3 = '33333333-3333-4333-8333-333333333333';
    await env.DB.prepare(
      `INSERT INTO leads (id, created_at, parent_name, phone, grade, subjects, note, lang, page, page_path, in_app, suspect,
        consent_contact, consent_news, consent_text_version, status, updated_at)
       VALUES (?, 1, 'Lan', '0961704435', 8, 'maths', '', 'vi', 'home', '/', 0, 0, 1, 0, '2026-12-18', 'new', 1)`,
    ).bind(ID3).run();
    const res = await post(`/staff/leads/${ID1}/delete`, { confirm: 'on' });
    expect(res.headers.get('location')).toBe('/staff/leads?deleted=2');
    expect(await row(ID1)).toBeNull();
    expect(await row(ID3)).toBeNull();
    expect(await row(ID2)).not.toBeNull();
    const html = await (await get('/staff/leads?deleted=2')).text();
    expect(html).toContain('Đã xóa vĩnh viễn 2 đăng ký');
  });

  it('does nothing without the confirmation box', async () => {
    const res = await post(`/staff/leads/${ID1}/delete`, {});
    expect(res.status).toBe(400);
    expect(await row(ID1)).not.toBeNull();
  });

  it('refuses a delete from another site or without Access', async () => {
    const cross = await post(`/staff/leads/${ID1}/delete`, { confirm: 'on' }, await auth({ Origin: 'https://evil.example', 'Content-Type': 'application/x-www-form-urlencoded' }));
    expect(cross.status).toBe(403);
    const anon = await post(`/staff/leads/${ID1}/delete`, { confirm: 'on' }, { Origin: ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded' });
    expect(anon.status).toBe(403);
    expect(await row(ID1)).not.toBeNull();
  });

  it('answers 404 for a lead that does not exist', async () => {
    expect((await post('/staff/leads/33333333-3333-4333-8333-333333333333/delete', { confirm: 'on' })).status).toBe(404);
  });

  it('offers the delete form on every lead, behind a confirmation box', async () => {
    const html = await (await get('/staff/leads')).text();
    expect(html).toContain(`action="/staff/leads/${ID1}/delete"`);
    expect(html).toMatch(/<input type="checkbox" name="confirm" required/);
    expect(html).toContain('mọi đăng ký từ số điện thoại này');
  });
});

describe('staff lead view: long lists', () => {
  /** 105 enquiries, all older than the two of seed(): 107 in all. */
  const addMany = () => {
    const at = Date.UTC(2026, 0, 1);
    return env.DB.batch(
      Array.from({ length: 105 }, (_, i) =>
        env.DB.prepare(
          `INSERT INTO leads (id, created_at, parent_name, phone, grade, lang, consent_contact, consent_text_version, updated_at)
           VALUES (?, ?, ?, '0912345678', 8, 'vi', 1, '2026-12-18', ?)`,
        ).bind(crypto.randomUUID(), at + i, `PH ${i}`, at),
      ),
    );
  };
  const ids = (html: string) => [...html.matchAll(/<li id="lead-([^"]+)"/g)].map((m) => m[1]);

  // 50 at a time: Cloudflare's free plan allows a page 10 ms to build, and 100 with long notes took longer (D-061).
  it('shows 50 leads at a time, and a link to the next ones', async () => {
    await addMany();
    const first = await (await get('/staff/leads')).text();
    expect(ids(first)).toHaveLength(50);
    expect(first).toContain('Đang hiện đăng ký 1–50 trong tổng số 107');
    expect(first).toContain('<a class="btn" href="/staff/leads?page=2">Xem 50 đăng ký tiếp theo</a>');
    expect(first).not.toContain('Trang trước');
    expect(first).toContain('(tìm trong mọi đăng ký, kể cả các trang sau)');
    const second = await (await get('/staff/leads?page=2')).text();
    expect(second).toContain('<a class="btn" href="/staff/leads">Trang trước</a>');
    expect(second).toContain('<a class="btn" href="/staff/leads?page=3">Xem 7 đăng ký tiếp theo</a>');
    const last = await (await get('/staff/leads?page=3')).text();
    expect(last).toContain('Đang hiện đăng ký 101–107 trong tổng số 107');
    expect(last).not.toContain('tiếp theo');
    expect(new Set([...ids(first), ...ids(second), ...ids(last)]).size).toBe(107);
  });

  it('a phone search shows the newest 50 of a number at most', async () => {
    await addMany();
    const html = await (await get('/staff/leads?q=0912345678')).text();
    expect(ids(html)).toHaveLength(50);
    expect(html).toContain('Tìm số 0912 345 678: 50 đăng ký gần nhất.');
  });

  it('keeps the tab from page to page, and goes back to the same page after a lead is saved', async () => {
    await addMany();
    expect(await (await get('/staff/leads?status=new')).text()).toContain('href="/staff/leads?status=new&amp;page=2"');
    const second = await (await get('/staff/leads?status=new&page=2')).text();
    expect(second).toContain('<a class="btn" href="/staff/leads?status=new">Trang trước</a>');
    expect(second).toContain('<input type="hidden" name="page" value="2">');
    const res = await post(`/staff/leads/${ID1}`, { status: 'contacted', back: 'new', page: '2' });
    expect(res.headers.get('location')).toBe(`/staff/leads?status=new&page=2&saved=${ID1}#lead-${ID1}`);
  });

  it('shows the first page when a page has nothing left, or the number makes no sense', async () => {
    for (const page of ['2', '0', '-1', '1e9', 'x']) {
      const html = await (await get(`/staff/leads?status=new&page=${page}`)).text();
      expect(ids(html), page).toEqual([ID1]);
    }
  });

  it('a flood of suspect ones does not push a parent off the “Mới” tab (D-061)', async () => {
    const at = Date.UTC(2027, 0, 1);
    await env.DB.batch(
      Array.from({ length: 130 }, (_, i) =>
        env.DB.prepare(
          `INSERT INTO leads (id, created_at, parent_name, phone, grade, lang, suspect, consent_contact, consent_text_version, updated_at)
           VALUES (?, ?, 'Rác', '0912345678', 8, 'vi', 1, 1, '2026-12-18', ?)`,
        ).bind(crypto.randomUUID(), at + i, at),
      ),
    );
    const html = await (await get('/staff/leads?status=new')).text();
    expect(html.match(/<li id="lead-/g)).toHaveLength(50);
    // Older than every one of them, and still there; the order on the page stays newest first.
    expect(html).toContain(`id="lead-${ID1}"`);
    expect(html.lastIndexOf('<li id="lead-')).toBe(html.indexOf(`<li id="lead-${ID1}"`));
    expect(html).toContain('Đang hiện đăng ký 1–50 trong tổng số 131. Đăng ký nghi spam được dồn về các trang cuối.');
  });

  it('answers HEAD like GET', async () => {
    const res = await call(new Request(`${ORIGIN}/staff/leads`, { method: 'HEAD', headers: await auth() }), accessEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(await res.text()).toBe('');
  });
});

describe('staff lead view: CSV export', () => {
  it('is UTF-8 with a BOM, a header row and one row per lead, safe to open in Excel', async () => {
    const res = await get('/staff/leads.csv');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/csv; charset=utf-8');
    expect(res.headers.get('content-disposition')).toMatch(/^attachment; filename="linglot-leads-\d{4}-\d{2}-\d{2}\.csv"$/);
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(bytes.slice(3));
    const lines = text.trimEnd().split('\r\n');
    expect(lines[0]).toMatch(/^Ngày gửi,Phụ huynh,Số điện thoại,Lớp,/);
    expect(lines).toHaveLength(3);
    expect(text).toContain('Nguyễn Thị Lan');
    expect(text).toContain('"Con cần ôn thi <vào 10> & ""chuyên"""');
    // a cell that starts with = is defused so Excel does not run it as a formula
    expect(text).toContain(`"'=HYPERLINK(""http://x"")"`);
    // phone spaced, so Excel keeps it as text with its leading zero
    expect(text).toContain(',0961 704 435,');
  });
});

describe('staff lead view: news consent withdrawn', () => {
  it('"Ngừng nhận tin khai giảng" sets consent_news to 0 and never back to 1', async () => {
    await env.DB.prepare('UPDATE leads SET consent_news = 1 WHERE id = ?').bind(ID1).run();
    expect(await (await get('/staff/leads')).text()).toContain('name="stop_news"');
    await post(`/staff/leads/${ID1}`, { status: 'contacted', stop_news: 'on' });
    expect((await row(ID1))!.consent_news).toBe(0);
    await post(`/staff/leads/${ID1}`, { status: 'contacted' });
    expect((await row(ID1))!.consent_news).toBe(0);
  });

  it('withdraws the news consent on every lead from the same phone', async () => {
    const ID3 = '33333333-3333-4333-8333-333333333333';
    await env.DB.batch([
      env.DB.prepare('UPDATE leads SET consent_news = 1 WHERE id IN (?, ?)').bind(ID1, ID2),
      env.DB.prepare(
        `INSERT INTO leads (id, created_at, parent_name, phone, grade, lang, consent_contact, consent_news, consent_text_version, updated_at)
         VALUES (?, ?, 'Nguyễn Thị Lan', '0961704435', 9, 'vi', 1, 1, '2026-12-18', ?)`,
      ).bind(ID3, Date.now(), Date.now()),
    ]);
    await post(`/staff/leads/${ID1}`, { status: 'contacted', stop_news: 'on' });
    expect((await row(ID1))!.consent_news).toBe(0);
    expect((await row(ID3))!.consent_news).toBe(0);
    // another parent's phone keeps their consent
    expect((await row(ID2))!.consent_news).toBe(1);
  });

  it('a lead that never asked for news shows no such box', async () => {
    const html = await (await get('/staff/leads?status=new')).text();
    expect(html).not.toContain('name="stop_news"');
  });
});

describe('staff lead view: the "Nghi spam" tab', () => {
  it('lists only leads marked suspect, with their count', async () => {
    const html = await (await get('/staff/leads?suspect=1')).text();
    expect(html).toContain('HYPERLINK');
    expect(html).not.toContain('Nguyễn Thị Lan');
    expect(html).toMatch(/aria-current="page">Nghi spam <span>1<\/span>/);
    const all = await (await get('/staff/leads')).text();
    expect(all).toMatch(/href="\/staff\/leads\?suspect=1">Nghi spam <span>1<\/span>/);
  });
});

describe('staff lead view: finding a lead by phone (final review SEC4-1)', () => {
  it('finds every lead of a phone, however it is typed, even past the 100 newest, with its forms', async () => {
    const at = Date.UTC(2027, 0, 1);
    const stmts = [];
    for (let i = 0; i < 105; i++) {
      stmts.push(
        env.DB.prepare(
          `INSERT INTO leads (id, created_at, parent_name, phone, grade, lang, consent_contact, consent_text_version, updated_at)
           VALUES (?, ?, ?, '0912345678', 8, 'vi', 1, '2026-12-18', ?)`,
        ).bind(crypto.randomUUID(), at + i, `PH ${i}`, at),
      );
    }
    await env.DB.batch(stmts);
    // Nguyễn Thị Lan (ID1) is older than all 105, so not on the "Mới" tab.
    expect(await (await get('/staff/leads?status=new')).text()).not.toContain(`lead-${ID1}`);
    for (const q of ['0961704435', '0961 704 435', '+84 961 704 435']) {
      const html = await (await get(`/staff/leads?q=${encodeURIComponent(q)}`)).text();
      expect(html, q).toContain(`id="lead-${ID1}"`);
      expect(html.match(/<li id="lead-/g), q).toHaveLength(1);
      expect(html).toContain(`action="/staff/leads/${ID1}/delete"`);
      expect(html).toContain('name="q"');
    }
  });

  it('has a search box on the list, and says when the number is not valid or has no lead', async () => {
    expect(await (await get('/staff/leads')).text()).toMatch(/<form[^>]*method="get"[^>]*action="\/staff\/leads"[\s\S]*name="q"/);
    expect(await (await get('/staff/leads?q=123')).text()).toContain('Số điện thoại chưa đúng');
    const none = await (await get('/staff/leads?q=0987654321')).text();
    expect(none).toContain('Không có đăng ký nào từ số 0987 654 321');
    expect(none).not.toContain('<li id="lead-');
  });

  it('goes back to the search after saving or deleting from it', async () => {
    const res = await post(`/staff/leads/${ID1}`, { status: 'closed', q: '0961704435' });
    expect(res.headers.get('location')).toMatch(/^\/staff\/leads\?q=0961704435&saved=/);
    const del = await post(`/staff/leads/${ID2}/delete`, { confirm: 'on', q: '0869 026 403' });
    expect(del.headers.get('location')).toMatch(/^\/staff\/leads\?q=0869026403&deleted=1/);
  });
});

describe('staff lead view: CSV formulas behind a separator (final review SEC4-3)', () => {
  it('defuses a formula that follows a ";" or a tab inside a cell, for Excel set to ";" as its list separator', async () => {
    const { csvCell } = await import('../../worker/staff');
    expect(csvCell('An;=WEBSERVICE(B2&A1);')).toBe("An;'=WEBSERVICE(B2&A1);");
    expect(csvCell('con hoc lop 9, can tu van;=1+1;x')).toBe(`"con hoc lop 9, can tu van;'=1+1;x"`);
    expect(csvCell('a; +SUM(1)')).toBe("a; '+SUM(1)");
    expect(csvCell('a\t@x')).toBe("a\t'@x");
    expect(csvCell('lớp 9; -')).toBe("lớp 9; '-");
    expect(csvCell('Lan; Hà')).toBe('Lan; Hà');
  });

  it('defuses it behind quotation marks too, which that Excel reads as an empty start of the cell (D-061)', async () => {
    const { csvCell } = await import('../../worker/staff');
    expect(csvCell('a;"=1+1;b')).toBe(`"a;""'=1+1;b"`);
    expect(csvCell('a;""=1+1')).toBe(`"a;""""'=1+1"`);
    expect(csvCell('a\n" @SUM(1)')).toBe(`"a\n"" '@SUM(1)"`);
    expect(csvCell('Lan "Hà"; lớp 9')).toBe('"Lan ""Hà""; lớp 9"');
  });

  it('defuses a formula that follows a line break inside a cell (final review SEC5-2)', async () => {
    const { csvCell } = await import('../../worker/staff');
    expect(csvCell('con hoc lop 9\n=HYPERLINK(A1);')).toBe(`"con hoc lop 9\n'=HYPERLINK(A1);"`);
    expect(csvCell('fb\r\n@SUM(1);')).toBe(`"fb\r\n'@SUM(1);"`);
    expect(csvCell('lop 9\n-1;')).toBe(`"lop 9\n'-1;"`);
    expect(csvCell('lop 9\n  +1;')).toBe(`"lop 9\n  '+1;"`);
    expect(csvCell('dong 1\ndong 2')).toBe(`"dong 1\ndong 2"`);
  });
});
