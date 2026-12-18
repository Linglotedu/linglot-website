# Decisions log

Each entry: date, decision, why, alternatives considered.

## D-001: Astro static site plus one Cloudflare Worker
- Date: 2026-12-18
- Decision: Pages are built by Astro as static files. A single Worker serves them and handles `/api/lead` and the scheduled jobs.
- Why: A marketing site needs fast first paint on slow phone networks, and static HTML gives that. Only the lead form needs server code, and one Worker keeps it on the same domain with no extra moving parts.
- Alternatives: a server-rendered framework (slower, more to run); a form service or third-party form embed (extra scripts and cookies, data held elsewhere); WordPress (heavier, harder for agents to edit safely).

## D-002: Portable Node 24 in `.tools/`
- Date: 2026-12-18
- Decision: Pin Node 24.24.0 in `.nvmrc`. On this machine use a git-ignored portable copy via `scripts/env.sh` or `scripts/env.ps1`.
- Why: Astro 7 rejects the machine default (Node 20), and changing the system Node could break other projects here.
- Alternatives: upgrading the system Node (affects other projects); nvm-windows (extra install, needs admin).

## D-003: `build.format: 'file'` with `trailingSlash: 'never'`
- Date: 2026-12-18
- Decision: Pages build to `/lien-he.html` and are served at `/lien-he`.
- Why: Clean URLs with no redirect hop, so a link opened in the Facebook or Zalo in-app browser loads in one request and canonical URLs stay stable.
- Alternatives: `format: 'directory'` (produces `/lien-he/` and a redirect to or from the slash form).

## D-004: One typed route map and UI string table
- Date: 2026-12-18
- Decision: All paths live in `src/i18n/routes.ts`; all UI strings in `src/i18n/ui.ts`, typed so a key missing in either language fails type-check and `ui.test.ts`. `hreflang` is emitted only for pages with a true English translation; `alternate()` falls back to the other language's home, so the language link never 404s.
- Why: A single source for links and alternates prevents dead language links and wrong hreflang. English paths for `english-exams` and `ielts` point to `/en/english`, which is a nearby page and not a translation, so they get no hreflang.
- Alternatives: Per-page hard-coded alternates (drift); emitting hreflang to a non-equivalent page (search engines may ignore or misread it).

## D-005: One file per content entry, schemas kept apart from Astro
- Date: 2026-12-18
- Decision: Programmes, teachers, results and FAQ are one file each under `src/content/`; settings and stats are single YAML files. The zod schemas live in `src/content/schemas.ts` (no `astro:content` import) and `src/content.config.ts` only wires loaders to them. Teachers are seeded `draft: true` until the centre supplies details, and `published()` hides drafts and results without consent. `scripts/check-claims.ts` bans superlatives and guarantee wording in `src/content` and `src/pages`, allowing a stated highest score such as "Reading cao nhất 9.0".
- Why: Small files keep CMS and agent edits reviewable and conflict-free; plain schemas can be unit-tested in Node; drafts and consent flags stop unconfirmed names or students from reaching a page.
- Alternatives: one large YAML per collection (large diffs, merge conflicts); schemas inside `content.config.ts` (cannot be tested without Astro); a manual copy review instead of a linter (misses slips).

## D-006: Visual system — colour rule, one font family, four signatures, no carousels
- Date: 2026-12-18
- Decision:
  - All colours, type steps, spacing, radii and motion live in `src/styles/tokens.css` (hex only, so `tests/unit/tokens.test.ts` can check contrast, the absence of gradients and the absence of purple hues in every style file).
  - Colour rule: Linglot Blue `#034090` for primary actions (white text), links and headings; amber `#FBA82E` only as a fill (highlighter stroke, quote/achievement fills), never text, thin lines, icons or buttons; amber-coloured text uses `#9A5B00`. Maths uses teal `#0F6E6E` so the two subjects read apart without a third bright colour. Current-page markers and focus rings are blue, not amber.
  - Type: Be Vietnam Pro only, 400/600/800, `latin` + `vietnamese` WOFF2 subsets self-hosted with `unicode-range` and `font-display: swap`; only the two 400 files are preloaded. A metric-matched Arial fallback (`size-adjust: 107.5%`, measured) limits layout shift on swap. Fluid scale 1.2 at 360 px to 1.25 at 1280 px, body 17–18 px / 1.6, headings ≥ 1.2 line-height.
  - Four signatures and nothing else decorative: the results wall (large numerals on the amber hand-drawn stroke), the speech-bubble frame (three round corners, one tail corner, from the logo), class-code chips coloured by subject, and the highlighter stroke (`Highlight.astro`, at most one per section).
  - The logo is a vector redrawing of the original two-bubble mark (`linglot-mark.svg`), with a horizontal lockup whose wordmark is converted to paths from Be Vietnam Pro 800 (`linglot-lockup.svg`), so the logo never waits for a font.
  - Interaction without JavaScript first: the mobile menu and FAQ are `<details>`, the grade × goal chooser is CSS-only radios plus plain links, the form is a plain POST, and the sticky bar is visible without JS. JS adds only small inline enhancements (bar hide/show, Messenger swap for Facebook visitors, form timestamp and UTM) and the ≤ 1 KB beacon.
  - No carousels, parallax, animated counters or fade-ins; motion is 180 ms button and hover feedback and the accordion chevron, all off under `prefers-reduced-motion`.
- Why: Parents decide on trust and clarity; a calm, high-contrast base with real results and named people reads as a specific place, not a template. Amber fails contrast as text (about 1.8:1), so it is kept to fills. One family keeps the critical path small (≈ 54 KB gzipped for HTML, CSS and the two preloaded fonts). Facebook and Zalo in-app browsers are where most parents arrive; everything essential must work when scripts are slow or blocked.
- Alternatives: a second display font (more weight, weaker Vietnamese diacritics in most display faces); amber buttons (fail contrast with white or ink text at small sizes and compete with the blue action colour); an icon font or icon CDN (extra request, third party); a JS menu and accordion (break when scripts are slow); carousels for results (hide most results, poor on mobile, low engagement).

## D-007: Positioning copy, home order and the fee explainer
- Date: 2026-12-18
- Decision:
  - The hero headline is "Lớp online nhỏ, một thầy cô theo con suốt khóa" / "Small live online classes. One teacher, all course long." It does not say "3–5": only Maths has that size confirmed, so the figure appears on the Maths page, in the practical facts and the FAQ, all driven by the programme's `groupSize`. The supporting line names English by level, IELTS, HSG, thi chuyên and Maths 6–12 and the after-lesson Zalo note. Hero headlines are sized to stay within three lines at 360 px.
  - The home page follows spec §7 exactly: hero, proof strip, grade × goal chooser, results wall (5 cards: the featured card plus four fills the desktop grid with no hole), teachers (left out while no profile is published), how online learning works, practical facts, form with Zalo and call.
  - The hero picture is the example after-lesson Zalo note, labelled as an example. There is no real class photo yet, stock is ruled out, and the note is the thing no competitor shows. The online section on the home page therefore shows the three steps without repeating the note and links to /hoc-online, where the note appears in full.
  - Fees: one `FeeExplainer` block on every programme page and on /lich-hoc (#hoc-phi). It says what a fee depends on (programme, lessons per week, online or in person), that the level check is free, that the class details (timetable, teacher, lessons, fee, payment and missed-lesson rules) are sent in writing on Zalo before enrolment (the §13.6 plan), and invites a same-day quote on Zalo. No figure appears anywhere; `tests/dist/pages.test.ts` fails the build on "đ/tháng", "VNĐ", "VND" or "000đ".
  - Voice: Vietnamese written first; "phụ huynh" in labels, "anh/chị" in forms and replies, "bố mẹ" in body text, "con" for the child; the centre is always "Linglot". English is written separately as natural English. Unconfirmed facts (English class size, timetables, address, trial capacity) are described as a process ("Linglot báo khi bố mẹ nhắn Zalo") or left out, never shown as a gap.
- Why: The positioning in spec §4 only works if every claim on the page is true for every subject. Parents decide on visibility and on what happens next, so each page ends with the same concrete next step (free level check, reply in 1–2 hours) and fees are explained rather than hidden.
- Alternatives: "3–5" in the hero for all subjects (untrue for English until confirmed); a placeholder photo slot in the hero (looks unfinished); a "Học phí" page with "liên hệ" only (parents leave over it, spec §8.6).

## D-008: Open Graph images are two hand-made PNGs, not generated per page
- Date: 2026-12-18
- Decision: One 1200×630 PNG per language (`src/assets/img/og-vi.png`, `og-en.png`): the logo and the home headline on the paper colour, in Be Vietnam Pro. They are drawn once by `scripts/og/make-og.mjs` with Playwright, which is not a project dependency; the build only re-encodes them to JPEG through Astro's image service. `Seo.astro` picks the image by language; a page can still pass its own.
- Why: A per-page generator needs either a headless browser or Satori plus resvg (several MB of dependencies, and Satori's Vietnamese diacritic shaping needs extra care) for previews that Facebook and Zalo cache anyway. Two good static cards cover every share until real class photos exist.
- Alternatives: Satori + resvg-js at build (heavy, more failure modes in CI); the old logo JPG (not 1.91:1, cropped badly in Facebook previews).

## D-009: One brand system drawn by one script; blue footer; share cards on blue
- Date: 2026-12-18
- Decision:
  - The mark is redrawn against the original logo at three times its size (overlap 97% with the original, the rest is the JPEG's soft edge): the underside of the L bubble is a curve that the foot of the L sits in, not a flat bar, and the amber tail flares under the foot, as in the original. The previous redraw was flat-bottomed and its amber tail was a straight post.
  - Six logo files in `src/assets/brand/`: horizontal lockup in colour, one-colour blue and reversed white, a stacked lockup that mirrors the original layout, and the mark in colour and reversed. The wordmark is Be Vietnam Pro 700 ("Linglot") and 600 ("ACADEMY", amber-dark on light, amber only on blue), converted to outlines. "ACADEMY" is larger than before (27 vs 22 units on a 100-unit mark) so its letter-spacing drops from 0.93 em to 0.50 em and it still reads at the 34 px mobile header.
  - `scripts/make-brand-assets.mjs` draws every logo file, the favicon set (`favicon.svg` with a dark-theme variant, `favicon.ico` 16/32/48, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`), `site.webmanifest` and the four share cards, with Playwright and opentype.js installed without saving. It replaces `scripts/og/make-og.mjs`; this supersedes the drawing part of D-008.
  - Share cards are four PNGs in `public/og/` (home and results, per language) on Linglot Blue with the reversed lockup, served as they are at stable URLs instead of being re-encoded to JPEG by the build. The results cards read their figures from `stats.yaml` when the script runs.
  - The footer becomes a Linglot Blue band (`data-surface="blue"`) carrying the reversed lockup, instead of the ink footer with the colour logo on a white plate.
  - The featured result card no longer spans two rows (which left a hole under it at 1280 px). It spans however many columns fill its row and lies on its side: figure and skill scores left, student and source right.
- Why: The owner asked for logo variants and a theme that is "beautiful and easy to read". One script from one drawing keeps every size and surface consistent and makes a logo change a single edit. On the share cards and the footer, the logo appears as designed instead of on a patch. Blue is the brand colour parents already know from the Facebook page; a blue footer and blue share cards stay inside the 15–20% blue budget of spec §10 (the footer is about a tenth of a page).
- Alternatives: keeping the ink footer with a white plate (the plate reads as a sticker); a decorative cropped amber bubble on the share cards (tried, it fought the headline: dropped); hinting a separate 16 px favicon by hand (the 16 px render of the mark already reads as an L with two bubbles); sharp for the PNGs (another native dependency when Playwright already renders the HTML cards).

## D-010: Lead Worker: no CAPTCHA, suspects marked not rejected, exact-duplicate dedupe, hashed IP, retention
- Date: 2026-12-18
- Decision:
  - One Worker (`worker/index.ts`) serves `dist/` through Static Assets and runs first only on `/api/*` and `/staff/*`. Leads and beacon events go to D1 (`migrations/0001_init.sql`).
  - No CAPTCHA. A lead is marked `suspect = 1`, never rejected, when: the honeypot `website` is filled; the page's script set `ts` and the post came less than 3 s later (`0 ≤ now − ts < 3000`); or the same hashed IP sent more than 5 leads in 10 minutes. A missing `ts`, an old one (no-JS visitors send the build time) or one in the future (phone clock ahead) is not a signal. The alert email names the reasons; they are not stored.
  - Dedupe: a post is not inserted again when the same normalised phone sent the same name, grade, subjects and note in the last 10 minutes (one atomic `INSERT … WHERE NOT EXISTS`, so two simultaneous taps store one row). Both posts get the thank-you redirect; only the first sends an alert. A resend from the same phone with corrected details is stored as a second lead, so a correction is never dropped.
  - IPs: only `SHA-256(ip + IP_SALT)` is stored, in a separate `rate` table, and those rows are deleted after a day. `IP_SALT` is a Worker secret; without it no IP signal is recorded at all (an unsalted hash of an IPv4 address is reversible). Leads and events hold no IP or user agent; `in_app` is derived from the user agent and stored as 0/1.
  - Never lose a lead: if D1 fails, the alert is sent synchronously with the full lead and a "CHƯA LƯU" (not saved) subject, and the parent still gets the thank-you. Only when D1 and every alert channel fail does the parent see the form again (503) with their values kept, an error message, and the Zalo and call buttons.
  - Validation errors re-render the form server-side (`worker/thanks.ts`) in the form's language: error summary (`role="alert"`) linking to each field, inline messages tied with `aria-describedby`, `aria-invalid`, every value refilled and escaped, and the Zalo and call buttons. The page uses inline styles and system fonts, so it does not depend on hashed `/_astro` files that change per deploy. Success is a 303 to the static `/cam-on` or `/en/thank-you`.
  - Alerts use the `send_email` binding's message builder (`{ from, to, subject, text }`), so no MIME is assembled and no library is added. The email is plain Vietnamese text with tap-to-call and Zalo links for the parent's number and a link to `/staff/leads`. Telegram is sent too when both `TELEGRAM_TOKEN` and `TELEGRAM_CHAT` are set. Alerts run under `ctx.waitUntil` and never fail the response.
  - The daily cron (00:00 UTC, 07:00 in Vietnam) deletes leads not enrolled after 365 days, events after 400 days and rate rows after a day, then emails a digest of leads still `new` after 12 hours (no email when there are none).
  - The Worker reads Zalo and phone numbers from `src/content/settings/site.yaml` through a generated `worker/generated/settings.json` (git-ignored), written by `scripts/worker-settings.mjs` in wrangler's build step and in `vitest.config.ts`. The CMS stays the one place to edit contacts.
  - Security headers: the Worker sets the four headers on its responses (plus `Cache-Control: no-store` and `X-Robots-Tag: noindex` on `/api/*` and `/staff/*`) and strips `Set-Cookie`; static files get the same four from `public/_headers`, which a dist test keeps identical to `worker/headers.ts`.
  - The beacon endpoint accepts `text/plain` and JSON bodies up to 2 KB, both the beacon's `cta`/`loc` names and `channel`/`location`, stores only allow-listed values (unknown ones become null) and refuses other sites' `Origin`.
  - Worker tests run in workerd with `@cloudflare/vitest-plugin` 1.13.0, the renamed successor of `@cloudflare/vitest-pool-workers`; 0.23.0 only supports vitest 4 and this project is on vitest 5.
- Why: in-app browsers break CAPTCHAs and slow networks cause double taps; a parent's enquiry is the whole point of the site, so the system errs on storing and flagging. Hashing with a secret salt and a one-day lifetime keeps the spam signal without keeping personal data the privacy page would have to justify.
- Alternatives: rejecting suspects (loses real parents behind shared mobile IPs or autofill); phone-only dedupe as first specified (drops a parent's corrected resend); storing raw or unsalted hashed IPs (personal data, reversible); building MIME by hand or with `mimetext` (more code for the same email); importing the YAML at runtime (adds a YAML parser to the Worker bundle); `run_worker_first: true` for headers (every page view runs the Worker).

## D-011: Lead Worker hardening after review
- Date: 2026-12-18
- Decision:
  - Request bodies are read as a stream with a running byte count (`worker/body.ts`) and abandoned with 413 once they pass 32 KB (lead) or 2 KB (event), whatever Content-Length says.
  - In alert emails every single-line field (name, form, page path, UTM) is collapsed to one line and capped, and the parent's note is a quoted block with every line prefixed "> ", so text typed into the form cannot pass for a line written by the site.
  - `normalizePhone` treats a leading 84 as the country code only after a "+" or when exactly 9 subscriber digits follow it (optionally after a stray 0). "845 123 456" is read as 0845 123 456.
  - When D1 is down, the parent waits at most 3 s for the fallback alert; after that the alert keeps running in the background and the parent gets the thank-you.
  - A GET of `/api/lead` redirects to the form in English when `?lang=en` or the same-site Referer is under `/en`.
  - The grade error is tied to the grade group (`role="radiogroup"` with `aria-invalid` and `aria-describedby`), not to its first option.
  - The beacon's `page` is stored only when it looks like a URL path.
  - CSP allows Cloudflare Web Analytics (spec §8.5): `script-src` adds `https://static.cloudflareinsights.com` and `connect-src 'self' https://cloudflareinsights.com`. Everything else stays `'self'`. This supersedes the CSP value in D-010.
- Why: review findings S-1, S-2, M-1, M-4, M-5, M-6 and M-7. Cookieless analytics is the only measurement of page views, so the CSP has to let it through.
- Alternatives: trusting Content-Length (a chunked body bypasses it); HTML-escaping the email (it is plain text, and escaping does not stop forged lines); a longer wait on the fallback alert (a parent on mobile data gives up).

## D-012: Staff lead view: the Worker verifies the Access token itself; plain forms; CSV for Excel
- Date: 2026-12-18
- Decision:
  - `/staff/*` sits behind the Cloudflare Access app "Linglot staff leads" (one-time PIN to named emails). The Worker does not rely on Access being in front: `worker/access.ts` verifies the `Cf-Access-Jwt-Assertion` JWT on every request with WebCrypto (RS256 only; key from `<team>/cdn-cgi/access/certs`, cached for an hour and fetched again at most once a minute for an unknown key id; `aud` must contain `ACCESS_AUD`; `iss` must be the team; `exp` and `nbf` checked; an `email` claim is required, so service tokens get nothing). Anything else is 403, and with either setting empty `/staff/*` stays closed.
  - `/staff/leads` is one Vietnamese page for a phone: newest first (300 at most, with a note pointing to the CSV for the rest), filter tabs with counts per status, big "Gọi" and "Nhắn Zalo" buttons, and per lead a plain form with the four statuses as chips and a free-text "Anh/chị biết Linglot qua đâu?" field with suggestions (`<datalist>`). No script. Saving records the Access email as `handled_by` and returns to the same filter, scrolled to the lead.
  - Updates are POSTs that must carry this site's `Origin` (or, without one, a same-site `Referer`), so another site cannot change a lead through a signed-in browser.
  - `/staff/leads.csv` has every lead, UTF-8 with a BOM so Excel reads Vietnamese, Vietnamese column names, phones spaced ("0961 704 435") so Excel keeps the leading zero, and cells starting with `=`, `+`, `-` or `@` prefixed with `'` so a parent's text can never run as a formula.
  - Real non-secret values go into `wrangler.jsonc`: the D1 database id, the Access team domain and AUD, `ALERT_FROM` `website@linglot.vn`, `ALERT_TO` the Linglot Gmail, and the `send_email` binding locked to that address.
- Why: The status is what makes the morning digest and the lead-to-enrolment count work (spec §8.5, §11.1), and staff open these links on phones, often inside Zalo. Checking the token in the Worker means a misconfigured Access app or a request that reaches the Worker another way shows no lead.
- Alternatives: trusting the `Cf-Access-Authenticated-User-Email` header (unsigned); a JWT library (more code than the check itself); a JavaScript table (breaks when scripts are slow, and not needed); CSV without a BOM (Excel shows mojibake for Vietnamese).

## D-013: End-to-end, accessibility and page-weight checks
- Date: 2026-12-18
- Decision:
  - Playwright 1.66.1 with @axe-core/playwright 4.14.1 runs against the real Worker: `scripts/e2e-server.mjs` migrates a throwaway local D1 in `.wrangler/e2e` and starts `wrangler dev` on port 8788, building `dist/` only when it is missing (`E2E_BUILD=1` forces it), so `npm run verify && npm run e2e` builds once. `PLAYWRIGHT_CHROMIUM_PATH` points at a preinstalled Chromium where one exists; CI installs Chromium.
  - Three projects: a 360×780 Android phone in Chrome (every spec), the same phone with a Facebook in-app user agent (the sticky-bar spec) and a 1280 desktop (accessibility, layout and links).
  - Specs: the no-JS form in Vietnamese and English, the no-JS validation round trip, the inline phone check with JS, no sideways scroll and no clipped stress heading ("HỌC SINH ĐẠT GIẢI NHẤT TỈNH" written into every visible h1–h3), layout shift ≤ 0.05 per page, the language link on every page, every internal link on both home pages, `/staff` closed without Access, axe (WCAG 2.2 AA tags) with no serious or critical issue on every page and on the server-rendered error page, and the sticky bar (Messenger in Facebook, "Đăng ký" elsewhere, hidden over the hero, always there without JS).
  - The form gets a small inline phone check before sending (`src/lib/phone-check.ts`): a wrong number shows the Vietnamese or English error under the label, marks the field invalid and keeps everything typed. The check is the Worker's `normalizePhone` rule written as inline JavaScript; a unit test runs both over the same inputs so they cannot drift. The Worker stays the real check.
  - `scripts/check-budget.ts` measures every page in `dist/` except `/admin/`: HTML, CSS and JS at gzip size, preloaded fonts and the `fetchpriority="high"` image as they are. Budgets: total ≤ 100 KB, JavaScript ≤ 30 KB uncompressed (inline and external), every hero candidate (src and srcset) ≤ 120 KB. Today the heaviest page is the home page at about 55 KB, two-thirds of it the two preloaded fonts.
  - After review: every page check first asserts HTTP 200; layout shift is measured under slow 4G (150 ms, 200 KB/s) on every page; a phone-only check requires 48 px touch targets (buttons, sticky bar, chips, language link, menu, inputs) and 16 px input text; the form is submitted from the keyboard alone; the phone and Zalo sit next to every form; the footer year and native `<details>` FAQ are checked; a Facebook referrer also gets Messenger. The budget script also checks `<picture>` sources and fails a `[data-hero]` image without `fetchpriority="high"`.
  - Fixes these checks forced: grade chips are 4 + 3 on a phone (they were 33 px wide in one row of 7) and one row from 40rem; `.btn--small` (the header Zalo button) is 48 px tall; the metric-matched fallback gains bold faces (Arial/Roboto/Liberation Bold at 103.5% for 600 and 105% for 800, measured against the hero headline) and `local('Liberation Sans')`; and the 800 weight uses `font-display: optional` (ruling R10 in the ledger): its latin and Vietnamese subsets arrive at different times on a slow phone, and a heading drawn half in each wrapped differently and jumped a line (CLS 0.06–0.18) when the second file landed. A slow first visit now keeps the matched bold fallback for headings on that page view; the font is cached for the next one. 400 and 600 stay `swap`.
  - LCP and INP are not measured in CI (localhost timings mean little); they are part of the real-device test before launch (`docs/huong-dan/trien-khai.md`).
- Why: Review focus items 1, 4 and 5 and the spec §14 budgets need a browser to prove; testing through `wrangler dev` exercises the same Worker, headers and D1 code that production runs. Counting text at gzip size matches what a phone downloads; counting JavaScript uncompressed keeps parse cost honest.
- Alternatives: `astro preview` (no Worker, so no form or headers); Lighthouse CI (slow and noisy for a 26-page static site; CLS is measured directly instead); counting raw HTML size (overstates weight four- to five-fold).
