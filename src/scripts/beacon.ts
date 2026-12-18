/**
 * First-party click and form beacon (≤ 1 KB). Sends small JSON events to /api/event with
 * navigator.sendBeacon; no cookies, no third parties. Cloudflare Web Analytics needs no code.
 */
const inApp = /FBAN|FBAV|Zalo/i.test(navigator.userAgent);

export function track(name: string, data: Record<string, string | null> = {}): void {
  try {
    navigator.sendBeacon(
      '/api/event',
      JSON.stringify({ name, ...data, page: location.pathname, lang: document.documentElement.lang, in_app: inApp }),
    );
  } catch {
    /* analytics must never break the page */
  }
}

const closest = (e: Event, sel: string) => (e.target instanceof Element ? e.target.closest(sel) : null);

document.addEventListener('click', (e) => {
  const el = closest(e, '[data-cta],[data-lang-switch]');
  if (!el) return;
  if (el.hasAttribute('data-lang-switch')) track('lang_switch');
  else track('cta_click', { cta: el.getAttribute('data-cta'), loc: el.getAttribute('data-loc') });
});

let started = false;
document.addEventListener('input', (e) => {
  if (!started && closest(e, '[data-lead-form]')) {
    started = true;
    track('form_start');
  }
});

document.addEventListener('submit', (e) => {
  if (closest(e, '[data-lead-form]')) track('form_submit');
});
