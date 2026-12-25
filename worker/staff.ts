/**
 * The staff lead list at /staff/* (spec §11.1): a phone-friendly page in Vietnamese where staff
 * see the form leads, call or message the parent, mark each lead new → contacted → enrolled /
 * closed with "how did you hear about Linglot", and download everything as CSV for Excel.
 *
 * Cloudflare Access guards linglot.vn/staff; the Worker checks the Access token again on every
 * request (worker/access.ts) and records the signed-in email as `handled_by`. Plain HTML forms,
 * no script, inline styles and system fonts. index.ts adds `Cache-Control: no-store` and
 * `X-Robots-Tag: noindex` to everything here.
 */
import { telHref, zaloHref } from '../src/lib/contact';
import { t } from '../src/i18n/ui';
import { verifyAccess } from './access';
import { readCapped } from './body';
import type { Env } from './env';
import { vnTime } from './mail';
import { displayPhone, normalizePhone } from './phone';
import { SUBJECT_KEYS, SUBJECTS, type Subject } from './thanks';

export const STATUSES = ['new', 'contacted', 'enrolled', 'closed'] as const;
export type Status = (typeof STATUSES)[number];
const STATUS_LABEL: Record<Status, string> = {
  new: 'Mới',
  contacted: 'Đã liên hệ',
  enrolled: 'Đã đăng ký học',
  closed: 'Đã đóng',
};
const STATUS_HELP: Record<Status, string> = {
  new: 'chưa ai liên hệ',
  contacted: 'đã gọi hoặc nhắn Zalo',
  enrolled: 'con đã vào lớp',
  closed: 'không học, sai số hoặc spam',
};
/** Suggestions for "Anh/chị biết Linglot qua đâu?" (spec §8.5); staff can type anything. */
const HEARD_SUGGESTIONS = ['Facebook', 'Zalo', 'Google', 'Người quen giới thiệu', 'Học sinh cũ', 'Trường học', 'Khác'];

/** How many leads a page of the list shows: Cloudflare's free plan allows it 10 ms, and 100 with long notes took longer (D-061). */
export const LIST_LIMIT = 50;
const MAX_UPDATE_BODY = 4 * 1024;
const HEARD_MAX = 120;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export interface LeadRow {
  id: string;
  created_at: number;
  parent_name: string;
  phone: string;
  grade: number;
  subjects: string;
  note: string;
  lang: string;
  page: string;
  page_path: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  in_app: number;
  suspect: number;
  consent_contact: number;
  consent_news: number;
  consent_text_version: string;
  status: Status;
  handled_by: string | null;
  source_heard: string | null;
  updated_at: number;
}

const isStatus = (s: unknown): s is Status => typeof s === 'string' && (STATUSES as readonly string[]).includes(s);
/** A tab of the list: one status, or the leads marked "Nghi spam" whatever their status. */
export type View = Status | 'suspect';
const isView = (s: unknown): s is View => s === 'suspect' || isStatus(s);
const viewQuery = (v: View | null) => (v === 'suspect' ? 'suspect=1' : v ? `status=${v}` : '');
const viewLabel = (v: View) => (v === 'suspect' ? 'Nghi spam' : STATUS_LABEL[v]);
/** A phone search (final review SEC4-1): what staff typed, and the number it reads as, if any. */
export type Search = { typed: string; phone: string | null };
/** The page of the list a number asks for; anything that is not a page number is the first page. */
const pageNumber = (s: string | null) => (s && /^[1-9]\d{0,3}$/.test(s) ? Number(s) : 1);
/** The address of one page of a tab. */
const listQuery = (view: View | null, page: number) => [viewQuery(view), page > 1 ? `page=${page}` : ''].filter(Boolean).join('&');
/** Where a saved or deleted lead goes back to: the same page of the same tab, or the same phone search. */
function backQuery(form: URLSearchParams): URLSearchParams {
  const phone = normalizePhone(form.get('q') ?? '');
  if (phone) return new URLSearchParams({ q: phone });
  const back = form.get('back');
  return new URLSearchParams(listQuery(isView(back) ? back : null, pageNumber(form.get('page'))));
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const subjectNames = (list: string) =>
  list
    .split(',')
    .filter((s): s is Subject => (SUBJECTS as readonly string[]).includes(s))
    .map((s) => t('vi', SUBJECT_KEYS[s]))
    .join(', ');

const text = (body: string, status: number, headers: Record<string, string> = {}) =>
  new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...headers } });
const html = (body: string, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const redirect = (location: string) => new Response(null, { status: 303, headers: { Location: location } });

/** A state-changing request must come from a page on this site (the Access cookie alone is not enough). */
function sameOrigin(request: Request, origin: string): boolean {
  const o = request.headers.get('Origin');
  if (o !== null) return o === origin;
  try {
    return new URL(request.headers.get('Referer') ?? '').origin === origin;
  } catch {
    return false;
  }
}

const FORBIDDEN = `Không có quyền truy cập trang này.

Trang dành cho nhân viên Linglot. Hãy mở lại https://linglot.vn/staff/leads và đăng nhập bằng
email đã được cấp quyền (mã PIN gửi qua email). Nếu vẫn thấy trang này, báo quản lý trung tâm để
được thêm email.

(403: no valid Cloudflare Access sign-in for this page.)
`;

export async function handleStaff(request: Request, env: Env): Promise<Response> {
  const res = await staff(request, env);
  // HEAD: the same status and headers as GET, no body.
  return request.method === 'HEAD' ? new Response(null, res) : res;
}

async function staff(request: Request, env: Env): Promise<Response> {
  const user = await verifyAccess(request, env);
  if (!user) return text(FORBIDDEN, 403);

  const url = new URL(request.url);
  const { pathname } = url;
  const m = request.method;
  const read = m === 'GET' || m === 'HEAD';

  if (pathname === '/staff' || pathname === '/staff/') return read ? redirect('/staff/leads') : text('Method not allowed', 405, { Allow: 'GET' });
  if (pathname === '/staff/leads') {
    if (!read) return text('Method not allowed', 405, { Allow: 'GET' });
    const status = url.searchParams.get('status');
    const view: View | null = url.searchParams.get('suspect') === '1' ? 'suspect' : isStatus(status) ? status : null;
    const saved = url.searchParams.get('saved');
    const d = url.searchParams.get('deleted');
    const deleted = d && /^[1-9]\d{0,3}$/.test(d) ? Number(d) : 0;
    const q = url.searchParams.get('q')?.trim();
    const search: Search | null = q ? { typed: q.slice(0, 40), phone: normalizePhone(q.slice(0, 40)) } : null;
    const page = search ? 1 : pageNumber(url.searchParams.get('page'));
    return html(await listPage(env, user.email, search ? null : view, page, saved && UUID.test(saved) ? saved : null, deleted, search));
  }
  if (pathname === '/staff/leads.csv') {
    if (!read) return text('Method not allowed', 405, { Allow: 'GET' });
    return csvResponse(env);
  }
  const m2 = pathname.match(/^\/staff\/leads\/([^/]+?)(\/delete)?$/);
  if (m2) {
    if (m !== 'POST') return text('Method not allowed', 405, { Allow: 'POST' });
    if (!sameOrigin(request, url.origin)) return text('Yêu cầu phải gửi từ trang danh sách. (Cross-site request refused.)', 403);
    return m2[2] ? deleteLead(request, env, m2[1], user.email) : updateLead(request, env, m2[1], user.email);
  }
  return text('Không tìm thấy trang. (Not found.)', 404);
}

async function updateLead(request: Request, env: Env, id: string, email: string): Promise<Response> {
  if (!UUID.test(id)) return text('Không tìm thấy đăng ký này. (Lead not found.)', 404);
  const buf = await readCapped(request, MAX_UPDATE_BODY);
  if (!buf) return text('Payload too large', 413);
  const form = new URLSearchParams(new TextDecoder().decode(buf));
  const status = form.get('status');
  if (!isStatus(status)) return text('Trạng thái không hợp lệ. (Unknown status.)', 400);
  const heard = (form.get('source_heard') ?? '')
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, HEARD_MAX);

  // "Ngừng nhận tin khai giảng" only ever withdraws the news consent; staff cannot give it.
  const stopNews = form.get('stop_news') === 'on';
  const res = await env.DB.prepare('UPDATE leads SET status = ?, source_heard = ?, handled_by = ?, updated_at = ? WHERE id = ?')
    .bind(status, heard || null, email, Date.now(), id)
    .run();
  // The withdrawal is the parent's, so it covers every lead from that phone, not just this one.
  if (res.meta.changes && stopNews) {
    await env.DB.prepare('UPDATE leads SET consent_news = 0 WHERE phone = (SELECT phone FROM leads WHERE id = ?)').bind(id).run();
  }
  if (!res.meta.changes) return text('Không tìm thấy đăng ký này. (Lead not found.)', 404);
  // Back to the same tab, with a line saying what was saved: a lead that moved out of the filter
  // would otherwise just vanish from the list.
  const q = backQuery(form);
  q.set('saved', id);
  return redirect(`/staff/leads?${q}#lead-${id}`);
}

/**
 * Deletes a lead for good, when the parent asks for their data to be erased (spec §13.1). The
 * request is the parent's, so it covers every lead from that phone, as the news withdrawal does
 * (final review SEC-4). The form carries a required confirmation box. Only the count and who did
 * it are logged, never the parent's details.
 */
async function deleteLead(request: Request, env: Env, id: string, email: string): Promise<Response> {
  if (!UUID.test(id)) return text('Không tìm thấy đăng ký này. (Lead not found.)', 404);
  const buf = await readCapped(request, MAX_UPDATE_BODY);
  if (!buf) return text('Payload too large', 413);
  const form = new URLSearchParams(new TextDecoder().decode(buf));
  if (form.get('confirm') !== 'on') return text('Chưa đánh dấu ô xác nhận nên chưa xóa. (Not confirmed.)', 400);
  const res = await env.DB.prepare('DELETE FROM leads WHERE phone = (SELECT phone FROM leads WHERE id = ?)').bind(id).run();
  if (!res.meta.changes) return text('Không tìm thấy đăng ký này. (Lead not found.)', 404);
  console.log(`${res.meta.changes} lead(s) deleted on request by ${email}`);
  const q = backQuery(form);
  q.set('deleted', String(res.meta.changes));
  return redirect(`/staff/leads?${q}`);
}

async function listPage(env: Env, email: string, filter: View | null, page: number, savedId: string | null, deleted: number, search: Search | null): Promise<string> {
  const saved = savedId
    ? await env.DB.prepare('SELECT parent_name, status FROM leads WHERE id = ?').bind(savedId).first<{ parent_name: string; status: Status }>()
    : null;
  const skip = (page - 1) * LIST_LIMIT;
  const [counts, suspects, rows] = await env.DB.batch<Record<string, unknown>>([
    env.DB.prepare('SELECT status, COUNT(*) AS n FROM leads GROUP BY status'),
    env.DB.prepare('SELECT COUNT(*) AS n FROM leads WHERE suspect = 1'),
    // The leads of one phone: the quick way to an older one (SEC4-1). On a status tab suspect ones fill
    // the last pages, so junk that is marked cannot push a parent off the first (D-061).
    search
      ? env.DB.prepare('SELECT * FROM leads WHERE phone = ? ORDER BY created_at DESC LIMIT ?').bind(search.phone ?? '', LIST_LIMIT)
      : filter === 'suspect'
      ? env.DB.prepare('SELECT * FROM leads WHERE suspect = 1 ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(LIST_LIMIT, skip)
      : filter
        ? env.DB.prepare(
            'SELECT * FROM (SELECT * FROM leads WHERE status = ? ORDER BY suspect, created_at DESC LIMIT ? OFFSET ?) ORDER BY created_at DESC',
          ).bind(filter, LIST_LIMIT, skip)
        : env.DB.prepare('SELECT * FROM leads ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(LIST_LIMIT, skip),
  ]);
  // The last lead of the last page was moved to another tab or deleted.
  if (page > 1 && !rows.results.length) return listPage(env, email, filter, 1, savedId, deleted, search);
  const n: Partial<Record<View, number>> = {};
  for (const r of counts.results as Array<{ status: Status; n: number }>) n[r.status] = r.n;
  n.suspect = (suspects.results[0] as { n: number } | undefined)?.n ?? 0;
  return renderList(rows.results as unknown as LeadRow[], n, email, filter, saved, deleted, search, page);
}

/** The list page from rows already read (newest first) and the count per status. */
export function renderList(
  leads: LeadRow[],
  n: Partial<Record<View, number>>,
  email: string,
  filter: View | null,
  saved: { parent_name: string; status: Status } | null = null,
  deleted = 0,
  search: Search | null = null,
  page = 1,
): string {
  const total = STATUSES.reduce((a, s) => a + (n[s] ?? 0), 0);
  const shown = filter ? (n[filter] ?? 0) : total;

  const tabs = [
    `<a href="/staff/leads"${filter || search ? '' : ' aria-current="page"'}>Tất cả <span>${total}</span></a>`,
    ...STATUSES.map(
      (s) => `<a href="/staff/leads?status=${s}"${filter === s ? ' aria-current="page"' : ''}>${STATUS_LABEL[s]} <span>${n[s] ?? 0}</span></a>`,
    ),
    `<a href="/staff/leads?suspect=1"${filter === 'suspect' ? ' aria-current="page"' : ''}>Nghi spam <span>${n.suspect ?? 0}</span></a>`,
  ].join('');

  const empty = `<p class="empty">${search ? (search.phone ? `Không có đăng ký nào từ số ${esc(displayPhone(search.phone))}.` : `Số điện thoại chưa đúng: “${esc(search.typed)}”. Gõ đủ 10 số, ví dụ 0961 704 435.`) : filter ? `Không có đăng ký nào ở mục “${viewLabel(filter)}”.` : 'Chưa có đăng ký nào từ website.'}</p>`;
  const found = search?.phone && leads.length
    ? `<p class="note">Tìm số ${esc(displayPhone(search.phone))}: ${leads.length} đăng ký${leads.length === LIST_LIMIT ? ' gần nhất' : ''}. <a href="/staff/leads">Bỏ tìm</a></p>`
    : '';
  const before = (page - 1) * LIST_LIMIT;
  const left = search ? 0 : Math.max(0, shown - before - leads.length);
  const range =
    before || left
      ? `<p class="note">Đang hiện đăng ký ${before + 1}–${before + leads.length} trong tổng số ${shown}${isStatus(filter) ? '. Đăng ký nghi spam được dồn về các trang cuối' : ', mới nhất trước'}.${left ? ' Xem tiếp ở cuối trang.' : ''}</p>`
      : '';
  const pageLink = (to: number, label: string) => {
    const query = listQuery(filter, to);
    return `<a class="btn" href="/staff/leads${query ? `?${esc(query)}` : ''}">${label}</a>`;
  };
  const pages =
    before || left
      ? `<p class="pages">${before ? pageLink(page - 1, 'Trang trước') : ''}${left ? pageLink(page + 1, `Xem ${Math.min(left, LIST_LIMIT)} đăng ký tiếp theo`) : ''}</p>`
      : '';

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Đăng ký từ website | Linglot</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
*{box-sizing:border-box}
body{margin:0;background:#FFF7E8;color:#14213D;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
a{color:#034090}
.wrap{max-width:48rem;margin:0 auto;padding:12px}
header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:4px 0 12px}
h1{font-size:22px;line-height:1.25;margin:0}
.who{margin:0;font-size:14px;color:#4A5570}
.tools{display:flex;flex-wrap:wrap;gap:8px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 18px;border-radius:999px;border:2px solid #034090;background:#fff;color:#034090;font:inherit;font-weight:600;text-decoration:none;cursor:pointer}
.btn.primary{background:#034090;color:#fff}
nav{display:flex;flex-wrap:wrap;gap:6px;padding:4px 0 12px}
nav a{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:999px;border:2px solid #C9D3E3;background:#fff;text-decoration:none;font-weight:600;color:#14213D}
nav a[aria-current=page]{background:#034090;border-color:#034090;color:#fff}
nav span{font-weight:400}
ol{list-style:none;margin:0;padding:0;display:grid;gap:12px}
li{background:#fff;border:1px solid #D5DCE8;border-radius:16px;padding:14px}
li:target{outline:3px solid #034090}
.top{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;font-size:14px;color:#4A5570}
.badge{display:inline-block;padding:2px 10px;border-radius:999px;font-size:13px;font-weight:700;background:#E7EEF9;color:#034090}
.badge.new{background:#034090;color:#fff}
.badge.enrolled{background:#DDF1EC;color:#0F6E6E}
.badge.closed{background:#EEF0F4;color:#4A5570}
.badge.suspect{background:#FCEDEC;color:#B3261E}
h2{font-size:19px;line-height:1.3;margin:6px 0 2px;overflow-wrap:anywhere}
.phone{font-size:18px;font-weight:700;margin:0 0 8px}
.contact,.pages{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}
.pages{margin:12px 0}
dl{display:grid;grid-template-columns:max-content 1fr;gap:2px 12px;margin:0 0 10px;font-size:15px}
dt{color:#4A5570}dd{margin:0;overflow-wrap:anywhere;white-space:pre-line}
.meta{font-size:13px;color:#4A5570;margin:0 0 10px}
form{border-top:1px solid #E3E8F0;padding-top:10px;display:grid;gap:10px}
fieldset{border:0;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
legend{font-size:14px;font-weight:600;padding:0 0 4px}
.chip{position:relative}
.chip input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer}
.chip>span{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:2px solid #7D889E;border-radius:999px;background:#fff;font-weight:600;font-size:15px}
.chip input:checked+span{background:#034090;border-color:#034090;color:#fff}
.chip input:focus-visible+span{outline:3px solid #034090;outline-offset:2px}
label.heard{display:grid;gap:4px;font-size:14px;font-weight:600}
.hint{font-weight:400;color:#4A5570}
input[type=text]{width:100%;min-height:48px;padding:10px 14px;border:2px solid #7D889E;border-radius:12px;font:inherit;font-size:16px}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.done{font-size:13px;color:#4A5570}
.saved{background:#DDF1EC;color:#0F6E6E;font-weight:600;border-radius:12px;padding:12px 14px;margin:0 0 12px}
.erase{margin-top:10px;font-size:14px}
.erase summary{cursor:pointer;color:#B3261E;min-height:44px;display:flex;align-items:center}
.erase form{border-top:0;padding-top:4px}
.confirm{display:grid;grid-template-columns:24px 1fr;gap:10px;align-items:start}
.confirm input{width:22px;height:22px;margin:2px 0 0}
.btn.danger{border-color:#B3261E;color:#B3261E}
.empty,.note{background:#fff;border-radius:12px;padding:14px;margin:0 0 12px}
.find{display:flex;flex-wrap:wrap;align-items:end;gap:8px;margin:0 0 12px}
.find label{display:grid;gap:4px;flex:1 1 14rem;font-size:14px;font-weight:600}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
</style>
</head>
<body>
<div class="wrap">
<header>
<div><h1>Đăng ký từ website</h1><p class="who">Đang đăng nhập: ${esc(email)}</p></div>
<div class="tools"><a class="btn" href="/staff/leads.csv">Tải CSV (Excel)</a><a class="btn" href="/cdn-cgi/access/logout">Đăng xuất</a></div>
</header>
<nav aria-label="Lọc theo trạng thái">${tabs}</nav>
<form class="find" method="get" action="/staff/leads" role="search"><label>Tìm theo số điện thoại <span class="hint">(tìm trong mọi đăng ký, kể cả các trang sau)</span><input type="text" name="q" inputmode="tel" autocomplete="off" value="${esc(search?.typed ?? '')}"></label><button class="btn" type="submit">Tìm</button></form>
${saved ? `<p class="saved" role="status">Đã lưu: ${esc(saved.parent_name)} → ${STATUS_LABEL[saved.status]}</p>` : ''}
${deleted ? `<p class="saved" role="status">Đã xóa vĩnh viễn ${deleted} đăng ký (mọi đăng ký từ số điện thoại đó) theo yêu cầu của phụ huynh.</p>` : ''}
${found}${range}
${leads.length ? `<ol>${leads.map((l) => leadItem(l, filter, search?.phone ?? null, page)).join('\n')}</ol>` : empty}
${pages}
<datalist id="heard-list">${HEARD_SUGGESTIONS.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
</div>
</body>
</html>`;
}

function leadItem(l: LeadRow, filter: View | null, searched: string | null, page: number): string {
  const phone = displayPhone(l.phone);
  const subjects = subjectNames(l.subjects);
  const utm = [l.utm_source, l.utm_medium, l.utm_campaign].filter(Boolean).join(' / ');
  const meta = [
    `Gửi từ trang ${esc(l.page_path || '?')} (form “${esc(l.page)}”)`,
    l.lang === 'en' ? 'bản tiếng Anh' : 'bản tiếng Việt',
    l.in_app ? 'mở trong Facebook/Zalo' : '',
    utm ? `UTM: ${esc(utm)}` : '',
    l.consent_news ? 'muốn nhận tin khai giảng' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const radios = STATUSES.map(
    (s) =>
      `<label class="chip"><input type="radio" name="status" value="${s}"${l.status === s ? ' checked' : ''}><span>${STATUS_LABEL[s]}<span class="vh">: ${STATUS_HELP[s]}</span></span></label>`,
  ).join('');
  const back = searched
    ? `<input type="hidden" name="q" value="${esc(searched)}">`
    : `${filter ? `<input type="hidden" name="back" value="${filter}">` : ''}${page > 1 ? `<input type="hidden" name="page" value="${page}">` : ''}`;
  const done = l.handled_by ? `<span class="done">Cập nhật: ${esc(l.handled_by)}, ${vnTime(l.updated_at)}</span>` : '';
  return `<li id="lead-${l.id}">
<div class="top"><span class="badge ${l.status}">${STATUS_LABEL[l.status]}</span>${l.suspect ? '<span class="badge suspect">Nghi spam</span>' : ''}<time datetime="${new Date(l.created_at).toISOString()}">${vnTime(l.created_at)}</time></div>
<h2>${esc(l.parent_name)}</h2>
<p class="phone">${esc(phone)}</p>
<p class="contact"><a class="btn primary" href="${telHref(l.phone)}">Gọi</a><a class="btn" href="${zaloHref(l.phone)}">Nhắn Zalo</a></p>
<dl><dt>Lớp</dt><dd>Lớp ${l.grade}</dd><dt>Muốn học</dt><dd>${subjects ? esc(subjects) : '(chưa chọn)'}</dd>${
    l.note ? `<dt>Ghi chú</dt><dd>${esc(l.note)}</dd>` : ''
  }${l.source_heard ? `<dt>Biết qua</dt><dd>${esc(l.source_heard)}</dd>` : ''}</dl>
<p class="meta">${meta}</p>
<form method="post" action="/staff/leads/${l.id}">
<fieldset><legend>Trạng thái</legend>${radios}</fieldset>
<label class="heard">Phụ huynh biết Linglot qua đâu? <span class="hint">(hỏi: “Anh/chị biết Linglot qua đâu?”)</span><input type="text" name="source_heard" list="heard-list" maxlength="${HEARD_MAX}" value="${esc(l.source_heard ?? '')}" autocomplete="off"></label>
${l.consent_news ? `<label class="confirm"><input type="checkbox" name="stop_news"> Phụ huynh xin ngừng nhận tin khai giảng</label>` : ''}
${back}
<div class="row"><button class="btn primary" type="submit">Lưu</button>${done}</div>
</form>
<details class="erase"><summary>Xóa vĩnh viễn (khi phụ huynh yêu cầu)</summary>
<form method="post" action="/staff/leads/${l.id}/delete">
<label class="confirm"><input type="checkbox" name="confirm" required> Phụ huynh đã yêu cầu xóa. Xóa mọi đăng ký từ số điện thoại này; tôi hiểu thông tin sẽ mất hẳn, không khôi phục được.</label>
${back}
<button class="btn danger" type="submit">Xóa vĩnh viễn</button>
</form>
</details>
</li>`;
}

/** A CSV cell: formulas defused (Excel would run "=…", "+…", "-…", "@…"), quoted when needed. */
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  // Excel set to ";" as its list separator (common on Vietnamese Windows, ruling R8) splits a line at
  // ";" whatever the quotes say, so a formula after a ";", a tab or a line break starts a cell too
  // (SEC4-3, SEC5-2: a line break inside quotes ends the row there), also behind quotation marks. Each gap
  // is read once, formula behind it or not, so a note full of line breaks costs no more than another (D-061).
  s = s.replace(/([;\t\r\n][\s"]*)([=+\-@]?)/g, (_, gap: string, sign: string) => (sign ? `${gap}'${sign}` : gap));
  return /[",\r\n]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const CSV_COLUMNS: Array<[string, (l: LeadRow) => unknown]> = [
  ['Ngày gửi', (l) => vnTime(l.created_at)],
  ['Phụ huynh', (l) => l.parent_name],
  // Spaced like "0961 704 435" so Excel keeps it as text with its leading 0.
  ['Số điện thoại', (l) => displayPhone(l.phone)],
  ['Lớp', (l) => l.grade],
  ['Muốn học', (l) => subjectNames(l.subjects)],
  ['Ghi chú', (l) => l.note],
  ['Trạng thái', (l) => STATUS_LABEL[l.status] ?? l.status],
  ['Người cập nhật', (l) => l.handled_by],
  ['Biết Linglot qua', (l) => l.source_heard],
  ['Cập nhật lúc', (l) => (l.handled_by ? vnTime(l.updated_at) : '')],
  ['Nghi spam', (l) => (l.suspect ? 'Có' : '')],
  ['Bản', (l) => (l.lang === 'en' ? 'Tiếng Anh' : 'Tiếng Việt')],
  ['Form', (l) => l.page],
  ['Trang', (l) => l.page_path],
  ['UTM source', (l) => l.utm_source],
  ['UTM medium', (l) => l.utm_medium],
  ['UTM campaign', (l) => l.utm_campaign],
  ['Trong Facebook/Zalo', (l) => (l.in_app ? 'Có' : '')],
  ['Đồng ý được liên hệ', (l) => (l.consent_contact ? 'Có' : 'Không')],
  ['Nhận tin khai giảng', (l) => (l.consent_news ? 'Có' : 'Không')],
  ['Bản lời đồng ý', (l) => l.consent_text_version],
  ['Mã', (l) => l.id],
];

async function csvResponse(env: Env): Promise<Response> {
  const { results } = await env.DB.prepare('SELECT * FROM leads ORDER BY created_at DESC').all<LeadRow>();
  const lines = [CSV_COLUMNS.map(([h]) => csvCell(h)).join(','), ...results.map((l) => CSV_COLUMNS.map(([, f]) => csvCell(f(l))).join(','))];
  const today = vnTime(Date.now()).slice(0, 10).split('/').reverse().join('-');
  return new Response('\uFEFF' + lines.join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="linglot-leads-${today}.csv"`,
    },
  });
}
