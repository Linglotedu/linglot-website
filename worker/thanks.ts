/**
 * Pages the Worker renders itself (no Astro at request time): the lead form shown again after a
 * failed submission, with inline errors, everything the parent typed kept, and the Zalo and call
 * buttons so there is always a way in. Self-contained: inline styles and system fonts, so it
 * renders even when /_astro assets change between deploys. Success is a 303 to the static
 * thank-you page (/cam-on, /en/thank-you).
 */
import { formatPhone, telHref, zaloHref } from '../src/lib/contact';
import { pagePath, type Lang } from '../src/i18n/routes';
import { bindCompounds } from '../src/lib/nbsp';
import { t, type UiKey } from '../src/i18n/ui';
import { settings } from './settings';

export const SUBJECTS = ['english', 'ielts', 'maths', 'unsure'] as const;
export type Subject = (typeof SUBJECTS)[number];
export const SUBJECT_KEYS: Record<Subject, UiKey> = {
  english: 'form.subj.english',
  ielts: 'form.subj.ielts',
  maths: 'form.subj.maths',
  unsure: 'form.subj.unsure',
};

/** What the parent submitted, as typed (before normalising), for refilling the form. */
export interface FormValues {
  lang: Lang;
  parent_name: string;
  phone: string;
  grade: string;
  subjects: Subject[];
  note: string;
  consent_contact: boolean;
  consent_news: boolean;
  page: string;
  /** The page path the form was built into, for the consent record when there is no Referer. */
  path: string;
  ts: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
}

export type Field = 'phone' | 'parent_name' | 'grade' | 'note' | 'consent_contact';
export type FieldErrors = Partial<Record<Field, UiKey>>;

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const fieldId = (f: Field) => (f === 'grade' ? 'f-grade-6' : `f-${f}`);

/** The form page with errors (status 400), or with one notice: not sent (503), too many forms (429). */
export function renderFormPage(v: FormValues, errors: FieldErrors, notice?: 'error.server' | 'error.tooMany'): string {
  const { lang } = v;
  const tr = (k: UiKey) => esc(t(lang, k));
  const err = (f: Field) => errors[f];
  const invalid = (f: Field) => (err(f) ? ` aria-invalid="true"` : '');
  const describedBy = (f: Field, extra = '') => {
    const ids = [extra, err(f) ? `e-${f}` : ''].filter(Boolean).join(' ');
    return ids ? ` aria-describedby="${ids}"` : '';
  };
  const errLine = (f: Field) => (err(f) ? `<p class="err" id="e-${f}">${tr(err(f)!)}</p>` : '');
  const checked = (b: boolean) => (b ? ' checked' : '');
  const privacy = pagePath('privacy', lang);
  const phone = settings.phones[0] ?? settings.zalo;
  const order: Field[] = ['phone', 'parent_name', 'grade', 'note', 'consent_contact'];
  const listed = order.filter((f) => err(f));

  const summary = notice
    ? `<div class="summary" role="alert"><p>${tr(notice)}</p></div>`
    : `<div class="summary" role="alert"><h2>${bindCompounds(tr('error.summary'))}</h2><ul>${listed
        .map((f) => `<li><a href="#${fieldId(f)}">${tr(err(f)!)}</a></li>`)
        .join('')}</ul></div>`;

  const grades = [6, 7, 8, 9, 10, 11, 12]
    .map(
      (n) =>
        `<label class="chip"><input type="radio" id="f-grade-${n}" name="grade" value="${n}" required${checked(v.grade === String(n))}><span><span class="vh">${tr('grade.prefix')} </span>${n}</span></label>`,
    )
    .join('');
  const subjects = SUBJECTS.map(
    (s) =>
      `<label class="chip"><input type="checkbox" name="subjects[]" value="${s}"${checked(v.subjects.includes(s))}><span>${tr(SUBJECT_KEYS[s])}</span></label>`,
  ).join('');
  const hidden = (['lang', 'page', 'path', 'ts', 'utm_source', 'utm_medium', 'utm_campaign'] as const)
    .map((k) => `<input type="hidden" name="${k}" value="${esc(v[k])}">`)
    .join('');

  // Headings keep Vietnamese words together, as src/middleware.ts does for the static pages (item 17).
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${tr('form.title')} | Linglot Academy</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
*{box-sizing:border-box}
body{margin:0;background:#FFF7E8;color:#14213D;font:17px/1.6 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
a{color:#034090}
.wrap{max-width:40rem;margin:0 auto;padding:16px}
header{display:flex;align-items:center;gap:10px;padding:8px 0 16px}
header a{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:800;font-size:20px;color:#034090}
header img{width:36px;height:36px}
main{background:#fff;border:1px solid #D5DCE8;border-radius:16px;padding:24px 20px}
h1{font-size:26px;line-height:1.25;margin:0 0 16px}
h2{font-size:18px;line-height:1.3;margin:0 0 8px}
.summary{background:#FCEDEC;border-left:4px solid #B3261E;border-radius:8px;padding:12px 16px;margin-bottom:24px}
.summary p{margin:0}.summary ul{margin:0;padding-left:20px}.summary a{color:#B3261E;font-weight:600}
form{display:grid;gap:24px}
.field{border:0;margin:0;padding:0;min-width:0;display:grid;gap:8px}
.field>label,.field>legend{font-weight:600;padding:0}
.help{margin:0;font-size:15px;color:#4A5570}
.err{margin:0;font-size:15px;font-weight:600;color:#B3261E}
input[type=tel],input[type=text],textarea{width:100%;min-height:52px;padding:12px 16px;border:2px solid #7D889E;border-radius:12px;background:#fff;font:inherit;font-size:max(16px,1em);color:inherit}
textarea{min-height:96px;resize:vertical}
[aria-invalid=true]{border-color:#B3261E!important}
input:focus-visible,textarea:focus-visible{outline:3px solid #034090;outline-offset:2px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{position:relative}
.chip input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer}
.chip>span{display:inline-flex;align-items:center;justify-content:center;min-width:48px;min-height:48px;padding:0 16px;border:2px solid #7D889E;border-radius:999px;background:#fff;font-weight:600}
.chip input:checked+span{background:#034090;border-color:#034090;color:#fff}
.chip input:focus-visible+span{outline:3px solid #034090;outline-offset:3px}
.check{display:grid;grid-template-columns:24px 1fr;gap:12px;align-items:start;font-size:15px;line-height:1.5}
.check input{width:22px;height:22px;margin:2px 0 0;accent-color:#034090}
.hp{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 24px;border-radius:999px;font:inherit;font-weight:600;text-decoration:none;cursor:pointer}
.primary{background:#034090;color:#fff;border:2px solid #034090}
.secondary{background:#fff;color:#034090;border:2px solid #034090}
button.primary{width:100%;font-size:19px}
.reply{margin:0;color:#4A5570;font-size:15px;text-align:center}
.direct{margin-top:24px;background:#E7EEF9;border-radius:16px;padding:20px}
.direct p{margin:0 0 12px}.buttons{display:flex;flex-wrap:wrap;gap:12px}
.back{display:block;margin:24px 0 8px;text-align:center}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
</style>
</head>
<body>
<div class="wrap">
<header><a href="${pagePath('home', lang)}"><img src="/favicon.svg" alt="" width="36" height="36">Linglot Academy</a></header>
<main>
<h1>${bindCompounds(tr('form.title'))}</h1>
${summary}
<form method="post" action="/api/lead">
<div class="field">
<label for="f-phone">${tr('form.phone')}</label>
${errLine('phone')}
<input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" value="${esc(v.phone)}"${invalid('phone')}${describedBy('phone', 'h-phone')}>
<p class="help" id="h-phone">${tr('form.phoneHelp')}</p>
</div>
<div class="field">
<label for="f-parent_name">${tr('form.name')}</label>
${errLine('parent_name')}
<input id="f-parent_name" name="parent_name" type="text" autocomplete="name" required maxlength="80" value="${esc(v.parent_name)}"${invalid('parent_name')}${describedBy('parent_name')}>
</div>
<fieldset class="field" role="radiogroup"${invalid('grade')}${describedBy('grade')}>
<legend>${tr('form.grade')}</legend>
${errLine('grade')}
<div class="chips">${grades}</div>
</fieldset>
<fieldset class="field">
<legend>${tr('form.subjects')} (${tr('form.optional')})</legend>
<div class="chips">${subjects}</div>
</fieldset>
<div class="field">
<label for="f-note">${tr('form.note')} (${tr('form.optional')})</label>
${errLine('note')}
<textarea id="f-note" name="note" rows="3"${invalid('note')}${describedBy('note')}>${esc(v.note)}</textarea>
</div>
<div class="field">
${errLine('consent_contact')}
<label class="check"><input id="f-consent_contact" type="checkbox" name="consent_contact" required${checked(v.consent_contact)}${invalid('consent_contact')}${describedBy('consent_contact')}><span>${tr('form.consent.required')} <a href="${privacy}">${tr('form.consent.privacyLink')}</a></span></label>
<label class="check"><input type="checkbox" name="consent_news"${checked(v.consent_news)}><span>${tr('form.consent.optional')} <a href="${privacy}">${tr('form.consent.privacyLink')}</a></span></label>
</div>
${hidden}
<div class="hp" aria-hidden="true"><label>${tr('form.honeypot')} <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
<button class="btn primary" type="submit">${tr('form.submit')}</button>
<p class="reply">${esc(settings.replyPromise[lang] || settings.replyPromise.vi)}</p>
</form>
<div class="direct">
<p><strong>${tr('form.direct')}</strong> ${tr('form.directBody')}</p>
<div class="buttons">
<a class="btn primary" href="${zaloHref(settings.zalo)}">${tr('contact.zalo')}</a>
<a class="btn secondary" href="${telHref(phone)}">${tr('bar.call')} ${esc(formatPhone(phone))}</a>
</div>
</div>
</main>
<a class="back" href="${pagePath('home', lang)}">${tr('thanks.back')}</a>
</div>
</body>
</html>`;
}
