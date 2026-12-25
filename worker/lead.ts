/**
 * POST /api/lead: the form's plain POST (spec §8.2). The rules, in order of importance:
 *  1. Never lose an enquiry. Spam signals only mark a lead `suspect`. If D1 fails, the alert carries the
 *     lead instead, and the parent sees an error only when no alert got through or this copy of the
 *     Worker has sent the day's share. A day has limits far above what one centre gets (ADDRESS_MAX and
 *     MAX, D-061): past them the form comes back filled in, with Zalo and the phone beside it, and staff
 *     have had an email that says so.
 *  2. Never leak data. No raw IP is stored (only SHA-256(ip + IP_SALT), in `counters`, for the day);
 *     logs carry ids and error text, never names or numbers; everything echoed back is escaped.
 *  3. Work without JavaScript. A missing or build-time `ts` is normal for no-JS visitors.
 */
import { CONSENT_VERSION, NOTE_MAX } from '../src/i18n/ui';
import { readCapped } from './body';
import { addOne, counted, onceADay, takeOne, today } from './counters';
import type { Env } from './env';
import { alertLead, alertsPaused, formClosed, junkAlertsPaused, notify, type LeadRecord } from './mail';
import { normalizePhone } from './phone';
import { SUBJECTS, renderFormPage, type FieldErrors, type FormValues, type Subject } from './thanks';

export const MAX_LEAD_BODY = 32 * 1024;
const MIN_FILL_MS = 3000;
/** Forms from one address in a day: after the first number they are marked suspect, after the second they come back. */
const ADDRESS_SUSPECT = 10;
const ADDRESS_MAX = 100;
/** Forms from one IPv6 /48 in a day: past this they are marked suspect, never turned away for it. */
const BLOCK_SUSPECT = 100;
/**
 * What is stored and emailed in a day, set far above what a very good day could bring. Suspect enquiries
 * have their own share, so junk uses up neither the room nor the inbox of real ones.
 */
const MAX = { stored: 3000, 'stored:suspect': 1000, alerts: 500, 'alerts:suspect': 30 };
/**
 * Alerts that this running copy of the Worker has sent today for enquiries the database could not take.
 * Junk stops at its share of MAX, which leaves the rest to real ones.
 */
export const unsaved = { day: 0, sent: 0 };
const DEDUPE_MS = 10 * 60_000;
/** A web address, or a link written in HTML or for a forum: advertisers send them, parents hardly ever do. */
const LINK = /https?:\/\/|www\.|<a\b|\[url/i;
const IN_APP_UA = /FBAN|FBAV|FB_IAB|FBIOS|Zalo/i;

/** How long a parent waits for the fallback alert when D1 is down (tests shorten it). */
export const timing = { alertWaitMs: 3000 };

const thanksPath = (lang: 'vi' | 'en') => (lang === 'en' ? '/en/thank-you' : '/cam-on');

function html(body: string, status: number): Response {
  return new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function readForm(request: Request): Promise<FormData | Response> {
  const buf = await readCapped(request, MAX_LEAD_BODY);
  if (!buf) return new Response('Payload too large', { status: 413 });
  const type = request.headers.get('Content-Type') ?? '';
  if (!/^(application\/x-www-form-urlencoded|multipart\/form-data)/i.test(type)) return new FormData();
  try {
    return await new Response(buf, { headers: { 'Content-Type': type } }).formData();
  } catch {
    return new FormData();
  }
}

function values(fd: FormData): FormValues {
  const str = (k: string, max: number) => {
    const v = fd.get(k);
    return typeof v === 'string' ? v.slice(0, max) : '';
  };
  // One-line values: line breaks collapse to a space, so they cannot start a new CSV row (SEC5-2).
  const line = (k: string, max: number) => str(k, max).replace(/\s*[\r\n]+\s*/g, ' ').trim();
  const subjects = [...fd.getAll('subjects[]'), ...fd.getAll('subjects')].filter(
    (s): s is Subject => typeof s === 'string' && (SUBJECTS as readonly string[]).includes(s),
  );
  return {
    lang: str('lang', 5) === 'en' ? 'en' : 'vi',
    parent_name: str('parent_name', 200),
    phone: str('phone', 40).trim(),
    grade: str('grade', 4).trim(),
    subjects: SUBJECTS.filter((s) => subjects.includes(s)),
    // Kept a little past the limit so the parent gets their text back with the error.
    note: str('note', 1200),
    consent_contact: fd.get('consent_contact') !== null,
    consent_news: fd.get('consent_news') !== null,
    page: line('page', 60),
    path: line('path', 200),
    ts: str('ts', 20).trim(),
    utm_source: line('utm_source', 100),
    utm_medium: line('utm_medium', 100),
    utm_campaign: line('utm_campaign', 100),
  };
}

function validate(v: FormValues, phone: string | null, name: string, note: string): FieldErrors {
  const e: FieldErrors = {};
  if (!phone) e.phone = 'error.phone';
  if (!name) e.parent_name = 'error.name';
  else if (name.length > 80) e.parent_name = 'error.nameLong';
  const g = Number(v.grade);
  if (!/^\d{1,2}$/.test(v.grade) || g < 6 || g > 12) e.grade = 'error.grade';
  if (note.length > NOTE_MAX) e.note = 'error.note';
  if (!v.consent_contact) e.consent_contact = 'error.consent';
  return e;
}

async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The form's own path field, when it looks like a path on this site. */
const formPath = (p: string) => (/^\/[a-z0-9\-/]{0,199}$/.test(p) ? p : null);

/**
 * The page path from a same-site Referer. A resubmit from the validation-error page carries the
 * Referer /api/lead; that is not a page, so the form's own path is used instead (final review SEC3-2).
 */
function samePath(request: Request): string | null {
  try {
    const ref = new URL(request.headers.get('Referer') ?? '');
    if (ref.pathname.startsWith('/api/')) return null;
    return ref.origin === new URL(request.url).origin ? ref.pathname.slice(0, 200) : null;
  } catch {
    return null;
  }
}

/**
 * What forms are counted by. An IPv4 address counts as it is. An IPv6 address counts by its /64, the
 * block one subscriber controls; otherwise one phone could rotate addresses and never be counted (final
 * review SEC4-2). It also counts by its /48: some networks give one customer that much, which is 65,536
 * times a /64, enough to fill the day's room for everybody (D-061).
 */
function rateKeys(ip: string): { address: string; block?: string } {
  const a = ip.trim().toLowerCase().split('%')[0];
  if (!a.includes(':')) return { address: a };
  const [head, tail] = a.split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const groups = a.includes('::') ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t] : h;
  const first = (n: number) => groups.slice(0, n).map((g) => g.replace(/^0+(?=.)/, '')).join(':');
  return { address: `${first(4)}::/64`, block: `${first(3)}::/48` };
}

/** The counters of the address this form came from; none without an address, or without a salt to hide it. */
async function addressKeys(env: Env, request: Request): Promise<{ address?: string; block?: string }> {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return {};
  if (!env.IP_SALT) {
    console.error('IP_SALT is not set: forms are not counted by address');
    return {};
  }
  const { address, block } = rateKeys(ip);
  const hash = (s: string) => sha256Hex(s + env.IP_SALT);
  return { address: `ip:${await hash(address)}`, block: block && `block:${await hash(block)}` };
}

/**
 * Inserts the lead unless the same phone sent the same details (news consent included: a changed
 * consent is a new consent record) in the last 10 minutes. It looks at the newest 20 from that phone at
 * most: one number sent thousands of times would otherwise use up the day's database reads (D-061).
 */
function insertLead(env: Env, l: LeadRecord, suspect: boolean): D1PreparedStatement {
  const subjects = l.subjects.join(',');
  return env.DB.prepare(
    `INSERT INTO leads (id, created_at, parent_name, phone, grade, subjects, note, lang, page, page_path,
       utm_source, utm_medium, utm_campaign, in_app, suspect, consent_contact, consent_news, consent_text_version, updated_at)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, 1, ?16, ?17, ?2
     WHERE NOT EXISTS (
       SELECT 1 FROM (SELECT * FROM leads WHERE phone = ?4 AND created_at > ?18 ORDER BY created_at DESC LIMIT 20)
       WHERE parent_name = ?3 AND grade = ?5 AND subjects = ?6 AND note = ?7 AND consent_news = ?16)`,
  )
    .bind(
      l.id, l.created_at, l.parent_name, l.phone, l.grade, subjects, l.note, l.lang, l.page, l.page_path,
      l.utm_source, l.utm_medium, l.utm_campaign, l.in_app ? 1 : 0, suspect ? 1 : 0, l.consent_news ? 1 : 0,
      CONSENT_VERSION, l.created_at - DEDUPE_MS,
    );
}

/** One email a day that says why staff get no alerts, or parents their form back. */
const tellStaff = (env: Env, now: number, about: 'paused:alerts' | 'paused:alerts:suspect' | 'closed', origin: string) => {
  const message = { 'paused:alerts': alertsPaused, 'paused:alerts:suspect': junkAlertsPaused, closed: formClosed }[about];
  return onceADay(env, now, about, () => notify(env, message(now, origin), about));
};

/** The alert of a stored enquiry while the day's share lasts; the staff list and the morning email hold the rest. */
async function alertStaff(env: Env, now: number, lead: LeadRecord, origin: string): Promise<void> {
  const share = lead.suspect_reasons.length ? 'alerts:suspect' : 'alerts';
  // When D1 cannot count it, the alert goes out all the same.
  if (await takeOne(env, now, share, MAX[share]).catch(() => true)) {
    await alertLead(env, lead, origin, true);
    return;
  }
  console.warn(`lead ${lead.id}: stored without an alert`);
  await tellStaff(env, now, `paused:${share}`, origin);
}

export async function handleLead(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const fd = await readForm(request);
  if (fd instanceof Response) return fd;
  const v = values(fd);
  const phone = normalizePhone(v.phone);
  const name = v.parent_name.replace(/\s+/g, ' ').trim();
  const note = v.note.trim();
  const errors = validate(v, phone, name, note);
  if (Object.keys(errors).length > 0) return html(renderFormPage(v, errors), 400);

  const now = Date.now();
  const ts = Number(v.ts);
  const reasons: string[] = [];
  if ((fd.get('website') ?? '') !== '') reasons.push('ô ẩn (honeypot) có nội dung');
  // Only a ts set by the page's script counts; a no-JS visitor sends the build time, which is old.
  // A ts in the future means the phone's clock is ahead, not a bot.
  if (v.ts && Number.isFinite(ts) && now - ts >= 0 && now - ts < MIN_FILL_MS) reasons.push('gửi trong vòng 3 giây sau khi mở trang');
  // A form auto-submitted from another website's page (final review SEC4-4, SEC5-1). Stored, never
  // refused (D-010), but marked and sent without an alert. Foreign when the Origin is another site's,
  // or when the browser says Sec-Fetch-Site: cross-site, which a page cannot change: a hostile page
  // with referrer policy no-referrer, or a sandboxed iframe, sends Origin "null". No Origin, or
  // "null" (privacy settings, some in-app browsers), without a cross-site Sec-Fetch-Site is normal,
  // so old browsers that send no Sec-Fetch-Site keep the earlier behaviour.
  const from = request.headers.get('Origin');
  const foreign =
    (!!from && from !== 'null' && from !== new URL(request.url).origin) ||
    request.headers.get('Sec-Fetch-Site') === 'cross-site';
  if (foreign) reasons.push('gửi từ một trang web khác');
  if (LINK.test(`${name} ${note}`)) reasons.push('có đường link trong tên hoặc ghi chú (đừng bấm vào)');

  const lead: LeadRecord = {
    id: crypto.randomUUID(),
    created_at: now,
    parent_name: name,
    phone: phone!,
    grade: Number(v.grade),
    subjects: v.subjects,
    note,
    lang: v.lang,
    page: v.page,
    // In-app browsers sometimes drop the Referer; the form then says which page it was on.
    page_path: samePath(request) ?? formPath(v.path),
    utm_source: v.utm_source || null,
    utm_medium: v.utm_medium || null,
    utm_campaign: v.utm_campaign || null,
    in_app: IN_APP_UA.test(request.headers.get('User-Agent') ?? ''),
    consent_news: v.consent_news,
    suspect_reasons: reasons,
  };
  const origin = new URL(request.url).origin;
  const done = new Response(null, { status: 303, headers: { Location: thanksPath(v.lang) } });

  try {
    const { address, block } = await addressKeys(env, request);
    const places = [address, block].filter((k) => k !== undefined);
    const n = await counted(env, now, [...places, 'stored', 'stored:suspect']);
    const fromAddress = address ? n(address) : 0;
    if (fromAddress >= ADDRESS_SUSPECT) reasons.push(`hơn ${ADDRESS_SUSPECT} đăng ký từ cùng một địa chỉ mạng trong ngày`);
    if (block && n(block) >= BLOCK_SUSPECT) reasons.push(`hơn ${BLOCK_SUSPECT} đăng ký từ cùng một dải địa chỉ mạng trong ngày`);
    const suspect = reasons.length > 0;
    const stored = suspect ? 'stored:suspect' : 'stored';
    if (fromAddress >= ADDRESS_MAX || n(stored) >= MAX[stored]) {
      console.warn(`lead turned away: today ${fromAddress} from this address, ${n(stored)} counted as ${stored}`);
      ctx.waitUntil(tellStaff(env, now, suspect ? 'paused:alerts:suspect' : 'closed', origin));
      return html(renderFormPage(v, {}, 'error.tooMany'), 429);
    }
    // A repeat that is not stored counts too: these numbers also limit what a day writes to the database.
    const [inserted] = await env.DB.batch([
      insertLead(env, lead, suspect),
      ...[...places, stored].map((key) => addOne(env, now, key)),
    ]);
    if (inserted.meta.changes) {
      if (foreign) console.warn(`lead ${lead.id}: stored without an alert`);
      else ctx.waitUntil(alertStaff(env, now, lead, origin));
    }
    return done;
  } catch (e) {
    console.error(`lead ${lead.id}: could not store in D1:`, String(e));
    // The alert is now the only copy, so wait for it before answering, but never longer than
    // timing.alertWaitMs: a slow mail service must not leave the parent on a spinning page. On a
    // timeout the alert keeps running and the parent gets the thank-you. The database cannot count
    // these alerts, so this copy of the Worker counts its own.
    if (unsaved.day !== today(now)) Object.assign(unsaved, { day: today(now), sent: 0 });
    if (unsaved.sent < MAX[reasons.length ? 'alerts:suspect' : 'alerts']) {
      unsaved.sent += 1;
      const alert = alertLead(env, lead, origin, false);
      ctx.waitUntil(alert);
      let timer = 0 as unknown as ReturnType<typeof setTimeout>;
      const outcome = await Promise.race([
        alert,
        new Promise<'timeout'>((r) => (timer = setTimeout(() => r('timeout'), timing.alertWaitMs))),
      ]);
      clearTimeout(timer);
      if (outcome !== false) return done;
    }
    console.error(`lead ${lead.id}: no alert could be sent either; asking the parent to retry`);
    return html(renderFormPage(v, {}, 'error.server'), 503);
  }
}
