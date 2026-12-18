# Linglot website v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the bilingual linglot.vn marketing site, with its lead form and staff lead view, ready
to deploy to Cloudflare the moment the account exists.

**Architecture:** An Astro 7 static site (Vietnamese at `/`, English at `/en/`) is served as static
assets by one Cloudflare Worker. The same Worker handles `/api/lead`, `/api/event` and `/staff/*`,
backed by D1. Content is Markdown/YAML in content collections, edited through Sveltia CMS or by an
agent following `AGENTS.md`.

**Tech Stack:**
- Runtime: Node 24.24.0 (portable, in `.tools/`).
- Site: Astro 7.5.2, @astrojs/sitemap 3.7.8, @astrojs/check 0.9.12, TypeScript (the newest version
  that @astrojs/check accepts as a peer).
- Worker and tests: Wrangler 4.176.0, Vitest 5.1.2, @cloudflare/vitest-pool-workers 0.23.0,
  Playwright 1.66.1 with @axe-core/playwright 4.14.1.
- Assets and CMS: @fontsource/be-vietnam-pro 5.3.1, lucide-static 1.94.0, @sveltia/cms 5.11.0.

**Spec:** `docs/superpowers/specs/2026-12-18-linglot-website-design.md`. Section numbers below (§)
refer to it.

## Global Constraints

- Node: use `.tools/node-v24.24.0-win-x64` and pin `.nvmrc` to `24.24.0`. The machine default is
  Node 20, which Astro 7 rejects.
- Versions: exact pins in `package.json` (no `^`). Sveltia is served from the pinned npm package,
  never a CDN "latest" build.
- Languages:
  - Vietnamese at root, English under `/en/`. No `/vi/` prefix, no redirect on `/`, no redirect by
    IP or browser language.
  - Every page has `<html lang>` set correctly.
  - The switcher is the text link "English" / "Tiếng Việt", going to the equivalent page.
- Superlatives are banned in all copy, Vietnamese or English: "số 1", "nhất", "duy nhất", "tốt
  nhất", "hàng đầu", "uy tín nhất", "cam kết đầu ra", "bao đậu", "100%", "best", "#1", "top",
  "guarantee".
- Every statistic shown carries a year or a school year.
- Fees: no prices anywhere on the site (§8.6).
- Form: 3 required fields, a plain `<form method="post" action="/api/lead">` that works without
  JavaScript. No CAPTCHA of any kind. Consent: one required unticked box plus one optional unticked
  box (§8.2).
- No third-party scripts, pixels, cookies, iframes or Google Fonts. Fonts are self-hosted. YouTube,
  if used, is click-to-load from `youtube-nocookie.com`.
- Cookies are host-only. Never set a `Domain=` attribute (§12). HSTS without `includeSubDomains`.
- Colours:
  - Linglot Blue `#034090`, primary actions with white text.
  - Amber `#FBA82E`, fill only, never text or a button.
  - Amber-dark `#9A5B00`, for amber-coloured text.
  - Ink `#14213D`; paper `#FFF7E8`; blue tint `#E7EEF9`; Maths teal `#0F6E6E`.
  - No gradients, no purple.
- Type: Be Vietnam Pro 400/600/800, `vietnamese` and `latin` subsets only. Body 17–18 px with
  line-height 1.6. Heading line-height ≥ 1.2.
- Budgets:
  - ≤ 30 KB JavaScript per page;
  - hero image ≤ 120 KB;
  - critical weight (HTML + CSS + fonts preloaded + above-the-fold image) < 100 KB;
  - CLS ≤ 0.05.
- Reply promise copy: "Thường trả lời trong 1–2 giờ, 8h–22h". In English: "We usually reply within
  1–2 hours, 8:00–22:00 (Vietnam time)".
- Contacts:
  - phones 096 170 44 35 and 0869 026 403;
  - the Zalo number lives in `settings`;
  - Messenger `https://m.me/linglotacademy`;
  - Facebook `https://www.facebook.com/linglotacademy`.
- Secrets never go in the repo. `wrangler.jsonc` holds no secret values.
- Git: commit messages contain no AI or tool attribution. Work on branch `build/site-v1` and push
  after every task.
- Decisions log: each task that makes a design or engineering choice appends an entry to
  `docs/decisions.md` (date, decision, why, alternatives).

## Review Focus

1. **A parent in the Facebook or Zalo in-app browser with JavaScript slow or off submits the form.**
   The lead is stored and a full thank-you page renders, with the Zalo and call buttons. Test:
   Task 6, `lead.no-js.test.ts`, plus Task 8, `form-nojs.spec.ts`.
2. **Real Vietnamese phone formats.** "0961 704 435", "0961.704.435", "+84 961 704 435",
   "84961704435" and "(+84)961704435" all normalise to `0961704435`. "12345" or a landline-length
   typo gets a Vietnamese error with the other fields kept. Test: Task 6, `phone.test.ts`, and
   `lead.validation.test.ts`.
3. **Tapping send twice on a slow network.** The same phone within 10 minutes is stored once and both
   requests get the thank-you page. Test: Task 6, `lead.dedupe.test.ts`.
4. **Long Vietnamese headings with stacked accents on a 360 px screen** ("HỌC SINH ĐẠT GIẢI NHẤT
   TỈNH", programme names). No horizontal scroll and no clipped accents. Test: Task 8,
   `layout.spec.ts`, which checks `scrollWidth <= clientWidth` and that no heading has
   `overflow:hidden` with ascent clipping.
5. **The language link on a Vietnamese-only page** (`/lich-hoc`, `/hoi-dap`, `/thong-tin-phap-ly`).
   "English" goes to the English home `/en/`, never to a 404. Test: Task 2, `routes.test.ts`
   (`alternate()` falls back to the home page) and Task 8, `links.spec.ts`.

---

## File map

```
.nvmrc  .gitignore  .gitattributes  package.json  astro.config.mjs  tsconfig.json
vitest.config.ts  playwright.config.ts  wrangler.jsonc
scripts/env.sh  scripts/env.ps1              put .tools node on PATH
scripts/check-claims.ts                      superlative and stat-year linter over src/content
scripts/check-budget.ts                      page-weight budget over dist/
src/i18n/routes.ts                           pageId -> {vi, en?}; alternate(); hreflangs()
src/i18n/ui.ts                               UI strings vi/en (nav, buttons, form labels, errors)
src/content.config.ts                        collection schemas (zod)
src/content/settings/site.yaml               contacts, company, reply promise, OG defaults
src/content/programmes/*.md                  one per programme (vi + en fields)
src/content/teachers/*.md                    one per teacher
src/content/results/*.yaml                   one per result
src/content/stats/stats.yaml                 proof-strip facts with year
src/content/faq/*.yaml                       one per question
src/styles/tokens.css  src/styles/base.css   design tokens and base styles
src/assets/fonts/  src/assets/img/           self-hosted fonts and images
src/layouts/Base.astro                       html shell, head, header, footer, sticky bar
src/components/*.astro                       see Task 4
src/pages/**                                 vi pages at root, en under src/pages/en/
worker/index.ts                              fetch + scheduled entry
worker/lead.ts  worker/phone.ts  worker/event.ts  worker/staff.ts  worker/access.ts  worker/mail.ts
worker/thanks.ts                             server-rendered thank-you and error pages
migrations/0001_init.sql                     D1 schema
public/admin/cms/index.html  public/admin/cms/config.yml
public/robots.txt  public/_headers (if needed by Workers assets: headers set in worker instead)
tests/unit/*.test.ts  tests/worker/*.test.ts  tests/e2e/*.spec.ts
AGENTS.md                                    Vietnamese content guide for agents
docs/decisions.md  docs/huong-dan/*.md       decisions log; staff and launch guides (Vietnamese)
.github/workflows/ci.yml  .github/workflows/deploy.yml
```

---

### Task 1: Project skeleton, toolchain and CI

**Files:**
- Create:
  - `.nvmrc`, `.gitignore` (node_modules, dist, .astro, .wrangler, .tools, .dev.vars, test-results,
    playwright-report);
  - `package.json`, `tsconfig.json`, `astro.config.mjs`, `vitest.config.ts`;
  - `scripts/env.sh`, `scripts/env.ps1`;
  - `src/pages/index.astro` (temporary);
  - `.github/workflows/ci.yml`;
  - `docs/decisions.md`.
- Test: `tests/unit/smoke.test.ts`.

**Interfaces:**
- Produces:
  - npm scripts `dev`, `build` (= `astro check && astro build`), `test` (vitest unit and worker),
    `e2e` (playwright), `lint:claims`, `check:budget`, `verify` (= build + test + lint:claims +
    check:budget);
  - `astro.config.mjs` with `site: 'https://linglot.vn'`, `output: 'static'`,
    `trailingSlash: 'never'`, `build.format: 'file'` (gives `/lien-he.html` served at `/lien-he`),
    and `i18n: { locales: ['vi','en'], defaultLocale: 'vi', routing: { prefixDefaultLocale: false } }`;
  - the `@astrojs/sitemap` integration with `i18n: { defaultLocale: 'vi', locales: { vi: 'vi', en: 'en' } }`.

- [ ] **Step 1:** Write `tests/unit/smoke.test.ts` asserting that `astro.config.mjs` exports
  `i18n.defaultLocale === 'vi'` and `i18n.routing.prefixDefaultLocale === false`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (no config).
- [ ] **Step 3:** Create the files above. `scripts/env.sh` prepends `$REPO/.tools/node-v24.24.0-win-x64`
  to PATH; `env.ps1` does the same for PowerShell. CI uses `actions/setup-node` with `node-version-file: .nvmrc`.
- [ ] **Step 4:** Run `source scripts/env.sh && npm install && npm test && npm run build`. Expected:
  tests PASS, build writes `dist/index.html`.
- [ ] **Step 5:** Append decisions D-001 (Astro static plus a Worker, from §11.1), D-002 (portable
  Node 24) and D-003 (`build.format: 'file'`, `trailingSlash: 'never'`: clean URLs with no redirect
  hop) to `docs/decisions.md`. Commit "Set up the Astro project, toolchain and CI" and push.

### Task 2: Route map, UI strings and hreflang

**Files:**
- Create: `src/i18n/routes.ts`, `src/i18n/ui.ts`.
- Test: `tests/unit/routes.test.ts`, `tests/unit/ui.test.ts`.

**Interfaces:**
- Produces:
  - `type Lang = 'vi' | 'en'`
  - `type PageId = 'home'|'online'|'english'|'english-exams'|'ielts'|'maths'|'teachers'|'results'|'about'|'schedule'|'faq'|'contact'|'privacy'|'legal'|'thanks'`
  - `routes: Record<PageId, { vi: string; en?: string }>`. Paths with no trailing slash, root `/`:
    - home: `/`, `/en`
    - online: `/hoc-online`, `/en/online-classes`
    - english: `/tieng-anh`, `/en/english`
    - english-exams: `/tieng-anh/thi-chuyen-hsg`, en → `/en/english`
    - ielts: `/tieng-anh/ielts`, en → `/en/english`
    - maths: `/toan`, `/en/maths`
    - teachers: `/doi-ngu`, `/en/teachers`
    - results: `/thanh-tich`, `/en/results`
    - about: `/ve-linglot`, `/en/about`
    - schedule: `/lich-hoc`
    - faq: `/hoi-dap`
    - contact: `/lien-he`, `/en/contact`
    - privacy: `/chinh-sach-bao-mat`, `/en/privacy`
    - legal: `/thong-tin-phap-ly`
    - thanks: `/cam-on`, `/en/thank-you`
  - `teacherPath(slug: string, lang: Lang): string`: `/doi-ngu/<slug>` or `/en/teachers/<slug>`.
  - `alternate(id: PageId, lang: Lang): string`: the other language's path, falling back to that
    language's home.
  - `hreflangs(id: PageId): Array<{ hreflang: 'vi'|'en'|'x-default'; href: string }>`: empty when
    the page has no true English equivalent (english-exams, ielts, schedule, faq, legal). Otherwise
    vi, en and x-default (= vi), as absolute `https://linglot.vn` URLs.
  - `t(lang: Lang, key: UiKey): string`, with every key present in both languages.

- [ ] **Step 1:** Write the tests:
  - `alternate('schedule','vi') === '/en'`
  - `alternate('teachers','vi') === '/en/teachers'`
  - `alternate('teachers','en') === '/doi-ngu'`
  - `hreflangs('home')` has 3 entries, with x-default `https://linglot.vn/`
  - `hreflangs('ielts')` is `[]`
  - every `vi` path is unique
  - every vi slug matches `/^[a-z0-9\-\/]+$/` (no diacritics)
  - every UiKey exists in vi and en (`ui.test.ts`)
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `routes.ts` and `ui.ts`. The UI keys cover:
  - nav labels;
  - sticky bar labels ("Zalo", "Gọi", "Đăng ký" / "Zalo", "Call", "Sign up");
  - form labels, helper text, errors, consent texts;
  - reply promise;
  - footer labels;
  - the language link text ("English" on vi pages, "Tiếng Việt" on en pages).
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit "Add the route map, UI strings and hreflang" and push.

### Task 3: Content model, seed content and claims linter

**Files:**
- Create:
  - `src/content.config.ts`;
  - `src/content/settings/site.yaml`, `src/content/stats/stats.yaml`;
  - `src/content/programmes/{tieng-anh-cambridge,thi-chuyen-hsg-anh,ielts,toan}.md`;
  - `src/content/teachers/*.md` (seed: `co-ha`, `lam-nhi`, `thai-huu-tri`, `huong-giang`, each
    `draft: true` until details arrive);
  - `src/content/results/*.yaml` (seed from the public Facebook posts: Nguyễn Hoàng IELTS 8.0
    L8.5/R8.5/W7.0/S7.0, 08/08/2026; Nguyễn Chương IELTS 8.0 L8.5/R9.0/W7.0/S7.0, 08/08/2026; Ngô
    Thị Anh Thư, THPT chuyên Phan Bội Châu, IELTS 8.0 L8.0/R8.5/W7.0/S7.5, Nov 2026; HSG Tiếng Anh
    tỉnh: Hoàng Thanh Hà B2.5 THCS Bạch Liêu Giải Nhì, Ngô Phạm Hà An C1.1 THCS Hồ Xuân Hương Giải
    Nhì, Hà Danh Quý B2.7 THCS Bình Minh 2 Giải Ba, Trần Quang Khải B2.10 THCS Hoàng Mai 1 Giải Ba);
  - `src/content/faq/*.yaml` (6 seed questions on level check, class size, online lessons, make-up
    lessons, how fees work, parent updates);
  - `scripts/check-claims.ts`.
- Test: `tests/unit/content.test.ts`, `tests/unit/claims.test.ts`.

**Interfaces:**
- Produces collections (zod), with every user-visible text field as `{ vi: string; en?: string }`
  (type `L10n`):
  - `settings`:
    - `{ zalo: string (digits), phones: string[], messenger: url, facebook: url, email: string, replyPromise: L10n, company: { name, taxCode, address, representative } (strings, may be "" until supplied), offlineAddress: L10n|"" }`
  - `programmes`:
    - `{ id, subject: 'english'|'maths', title: L10n, grades: string, goal: L10n, groupSize?: string, sessions?: string, classCodes: string[], order: number, pageId: PageId, draft: boolean }`, plus Markdown body (vi) and optional `bodyEn`.
  - `teachers`:
    - `{ slug, name, role: L10n, subjects: string[], classes: string[], credentials: Array<{ text: L10n; year?: number }>, yearsTeaching?: number, voice: L10n, photo?: image, order: number, draft: boolean }`
  - `results`:
    - `{ student: string, school?: string, exam: 'ielts'|'hsg-anh'|'hsg-toan'|'chuyen'|'cambridge'|'other', label: L10n, scores?: { L: number; R: number; W: number; S: number }, overall?: string, prize?: string, date: string (YYYY-MM or YYYY-MM-DD), classCode?: string, teacher?: string (teacher slug), sourceUrl?: url, photo?: image, consent: boolean, featured: boolean }`
  - `stats`:
    - `{ items: Array<{ value: string; label: L10n; period: string; subject: 'english'|'maths'|'both' }> }`. `period` is required and non-empty.
  - `faq`:
    - `{ q: L10n, a: L10n, order: number, pages: PageId[] }`
- Helper `published<T>(entries)` in `src/content/query.ts`:
  - filters out `draft: true`;
  - for results, filters out `consent: false`.
- `scripts/check-claims.ts`:
  - exports `findClaims(text: string): string[]` (the banned phrases found, matched case- and
    diacritic-insensitively for the English words);
  - its CLI scans `src/content/**` and `src/pages/**` and exits 1 on any hit.

- [ ] **Step 1:** Write the tests:
  - `findClaims('Trung tâm số 1 Nghệ An')` → `['số 1']`
  - `findClaims('the best IELTS centre')` → `['best']`
  - `findClaims('IELTS 8.0 năm 2026')` → `[]`
  - the content test loads each collection through the schema and asserts:
    - every stats item has a `period`;
    - `published()` drops a result with `consent:false`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the schemas, the seed files, `query.ts` and the linter. Seed results with
  `consent: true` (Tri, §17.1) and `sourceUrl` set to the Facebook page.
- [ ] **Step 4:** Run `npm test && npm run lint:claims`. Expected: PASS.
- [ ] **Step 5:** Add D-004 to the log: one file per entry, so the CMS and agent edits stay small and
  reviewable. Commit "Add the content model, seed content and the claims linter" and push.

### Task 4: Design tokens, fonts, layout and components

**Files:**
- Create:
  - `src/styles/tokens.css` and `src/styles/base.css`;
  - `src/assets/fonts/` (WOFF2 copied from @fontsource/be-vietnam-pro: 400/600/800,
    `vietnamese` and `latin` only);
  - `src/layouts/Base.astro`;
  - components: `Header.astro`, `Footer.astro`, `StickyBar.astro`, `LangLink.astro`,
    `ContactButtons.astro`, `ProofStrip.astro`, `Chooser.astro`, `ResultCard.astro`,
    `ResultsWall.astro`, `TeacherCard.astro`, `ProgrammeCard.astro`, `ClassChip.astro`,
    `Highlight.astro`, `Bubble.astro`, `Faq.astro`, `LeadForm.astro`, `OnlineSteps.astro`,
    `Seo.astro`, `Icon.astro` (inlines lucide-static SVGs);
  - the logo SVG/PNG in `src/assets/img/` (taken from the Facebook avatar until the original
    arrives).
- Test: `tests/unit/tokens.test.ts`.

**Interfaces:**
- Consumes: `routes`, `t`, `alternate`, `hreflangs` (Task 2); collections and `published` (Task 3).
- Produces:
  - `Base.astro` props: `{ lang: Lang; pageId: PageId; title: string; description: string; ogImage?: ImageMetadata; noindex?: boolean }`.
  - `LeadForm.astro` props: `{ lang: Lang; source: string }`. It posts the fields:
    - `parent_name`, `phone`, `grade` (6–12), `subjects[]` (`english`, `ielts`, `maths`, `unsure`), `note`;
    - `consent_contact` (`on`, required), `consent_news` (`on`, optional);
    - `lang`, `page`, `ts` (render timestamp, ms), `website` (honeypot, hidden from people and
      assistive tech);
    - `utm_source`, `utm_medium`, `utm_campaign` (filled by a ≤1 KB inline script from the query
      string; empty without JS).
  - `src/scripts/beacon.ts`, bundled once per page and ≤ 1 KB:
    - exports `track(name, data)`, which uses `navigator.sendBeacon('/api/event', JSON)`;
    - a delegated click listener on `[data-cta]` elements (`data-cta="zalo|call|messenger|form"`,
      `data-loc="hero|sticky|section|teacher|footer"`) sends `cta_click`;
    - the first input in the lead form sends `form_start`, and the submit sends `form_submit`;
    - the language link sends `lang_switch`;
    - `in_app` comes from `/FBAN|FBAV|Zalo/i.test(navigator.userAgent)`.

    Cloudflare Web Analytics is turned on in the dashboard at deploy time (Task 10 runbook), with no
    code.
  - `StickyBar.astro`: Zalo | Gọi | Đăng ký. A ≤1 KB inline script swaps the third slot to Messenger
    when `document.referrer` contains `facebook.com` or `navigator.userAgent` matches `/FBAN|FBAV/`.

- [ ] **Step 1:** Write `tokens.test.ts`, which parses `tokens.css` and asserts these contrast ratios
  (WCAG formula):
  - `--ink` on `--paper` ≥ 7;
  - `--blue` on white ≥ 7;
  - white on `--blue` ≥ 7;
  - `--amber-dark` on white ≥ 4.5;
  - `--teal` on white ≥ 4.5.

  It also asserts that the CSS contains no `gradient(` and no hue between 250 and 300 (purple).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the tokens and components:
  - spacing and type values from §10;
  - `@font-face` with `unicode-range` per subset and `font-display: swap`; preload 400 latin and
    vietnamese only;
  - the sticky bar appears after the hero (IntersectionObserver), and is always visible without JS;
  - `Faq` uses `<details>`;
  - `Bubble` is a CSS shape (3 round corners and 1 tail corner), never wrapping third-party logos;
  - `Header` has the logo, ≤ 5 nav items, the language link and a Zalo button outside the menu.
    The mobile menu is `<details>`-based, so it works without JS.
- [ ] **Step 4:** Run `npm test && npm run build`. Expected: PASS.
- [ ] **Step 5:** Add D-005 to the log (colour usage rule, one font family, the bubble, chip and
  highlighter signatures, no carousels). Commit "Add design tokens, fonts, the base layout and
  components" and push.

### Task 5: Pages and copy, Vietnamese and English

**Files:**
- Create:
  - Vietnamese pages in `src/pages/` per the `routes` map, plus `doi-ngu/[slug].astro`;
  - English pages in `src/pages/en/` per the map, plus `en/teachers/[slug].astro`;
  - `src/pages/404.astro`;
  - `public/robots.txt` (Disallow `/admin/`, `/staff/`, `/api/`; Sitemap line);
  - OG images, generated at build from a template as one PNG per page (Astro endpoint using the
    logo and title; if that adds a heavy dependency, use one hand-made 1200×630 default per
    language instead and log the choice).
- Test: `tests/unit/pages.test.ts`, run against `dist/`.

**Interfaces:**
- Consumes: everything from Tasks 2–4.
- Copy rules:
  - Vietnamese is written first, in natural northern-central parent register: "phụ huynh" in
    headings and forms, "bố mẹ" in body text, "con" for the child, "em" or "bạn" to students.
  - English is written as natural English, never as a literal translation.
  - Headline from §4:
    - Maths: "Lớp online nhỏ, thầy cô theo con suốt khóa". The "3–5" figure is shown on the maths
      programme only until the English group size is confirmed (`settings`/programme `groupSize`
      drives it).
    - English site headline: "Small live online classes. One teacher all course. Real results."
  - No prices. The fee explainer follows §8.6.
- Home section order is exactly §7. Programme pages contain:
  - who it is for (grades, goal);
  - what a lesson looks like;
  - class codes;
  - group size (if set);
  - level check and trial;
  - how fees work;
  - relevant results (filtered by subject);
  - relevant teachers;
  - FAQ subset;
  - the form.

- [ ] **Step 1:** Write `pages.test.ts`, which builds once, then asserts:
  - every path in `routes` exists in `dist/`;
  - each page's `<html lang>` matches its language;
  - each page has exactly one `<h1>`;
  - the hreflang tags equal `hreflangs(id)`;
  - every internal `href` resolves to a file in `dist/`;
  - no page contains `đ/tháng`, `VNĐ`, `VND` or `000đ`;
  - every page except thanks, 404, privacy and legal contains `form[action="/api/lead"]` or a link
    to a page that does;
  - `findClaims` finds nothing in any page's text.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Write the pages and copy. Wording for unknown facts (group size for English,
  schedule slots, address) comes from content fields. When a field is empty the block is left out
  (never "TBD" on screen).
- [ ] **Step 4:** Run `npm run verify`. Expected: PASS.
- [ ] **Step 5:** Add D-006 (positioning copy, home order, fee explainer) to the log. Commit "Write
  the Vietnamese and English pages" and push.

### Task 6: Lead Worker, D1 and alerts

**Files:**
- Create:
  - `wrangler.jsonc` (name `linglot-website`; `main: worker/index.ts`;
    `assets: { directory: './dist', binding: 'ASSETS', not_found_handling: '404-page', run_worker_first: ['/api/*', '/staff/*'] }`;
    the `d1_databases` binding `DB`; `send_email` binding `MAIL` (allowed destinations from vars);
    a cron trigger `0 0 * * *` (07:00 Vietnam time); the `vars` listed below);
  - `migrations/0001_init.sql`;
  - `worker/index.ts`, `worker/lead.ts`, `worker/phone.ts`, `worker/event.ts`, `worker/mail.ts`,
    `worker/thanks.ts`.
- Test (vitest-pool-workers): `tests/worker/phone.test.ts`, `lead.validation.test.ts`,
  `lead.no-js.test.ts`, `lead.dedupe.test.ts`, `lead.spam.test.ts`, `event.test.ts`,
  `scheduled.test.ts`.

**Interfaces:**
- `Env`:
  - `{ ASSETS: Fetcher; DB: D1Database; MAIL?: SendEmail; ALERT_TO: string; ALERT_FROM: string; ACCESS_TEAM_DOMAIN: string; ACCESS_AUD: string; TELEGRAM_TOKEN?: string; TELEGRAM_CHAT?: string }`
- `normalizePhone(input: string): string | null`:
  - strips spaces, dots, dashes and parentheses;
  - turns `+84`/`84` into `0`;
  - valid = `/^0[35789]\d{8}$/`.
- The `leads` table:
  - `id TEXT PK` (uuid), `created_at INTEGER` (ms);
  - `parent_name`, `phone`, `grade INTEGER`, `subjects TEXT` (comma list), `note`, `lang`, `page`;
  - `utm_source`, `utm_medium`, `utm_campaign`;
  - `in_app INTEGER`, `suspect INTEGER`;
  - `consent_contact INTEGER`, `consent_news INTEGER`, `consent_text_version TEXT`;
  - `status TEXT DEFAULT 'new'`, `handled_by TEXT`, `source_heard TEXT`, `updated_at INTEGER`;
  - index on `(phone, created_at)`.
- The `events` table:
  - `id INTEGER PK`, `created_at`, `name`, `page`, `lang`, `channel`, `location`, `in_app`,
    `utm_source`.
- `POST /api/lead`:
  - Accepts `application/x-www-form-urlencoded` and `multipart/form-data`.
  - Validation:
    - required: `parent_name` (1–80 chars), `phone` (`normalizePhone` ≠ null), `grade` 6–12,
      `consent_contact`;
    - `note` ≤ 1000 chars.
  - On a validation error, it returns HTTP 400 with the server-rendered form page in the same
    language. That page has inline Vietnamese/English errors and the submitted values refilled.
  - Spam rules (never reject; mark `suspect = 1` instead):
    - honeypot filled;
    - `Date.now() - ts < 3000`, or `ts` missing;
    - more than 5 leads from the same IP within 10 minutes. Store the hashed IP
      (`SHA-256(ip + salt)`) in a `rate` table, never the raw IP.
  - Dedupe: the same normalised phone within 10 minutes is not inserted again, and the response is
    the same.
  - On success, it inserts a row, alerts (email via `MAIL` if bound; Telegram if both vars are set)
    without blocking the response (`ctx.waitUntil`), and returns HTTP 303 to `/cam-on` or
    `/en/thank-you`.
  - `consent_text_version` is the constant `CONSENT_VERSION = '2026-12-18'`. It is exported from
    `src/i18n/ui.ts` and shared with the worker.
- `POST /api/event`:
  - A JSON beacon `{ name: 'cta_click'|'form_start'|'form_submit'|'lang_switch', page, lang, channel?, location?, utm_source?, in_app? }`.
  - Unknown names get 400. Valid events get 204.
  - The body is limited to 2 KB.
- `scheduled()`:
  - deletes leads with `status != 'enrolled'` and `created_at` older than 365 days;
  - deletes events older than 400 days;
  - sends a morning digest email listing leads with `status = 'new'` that are older than 12 hours;
    no email when there are none.

- [ ] **Step 1:** Write the tests:
  - `phone.test.ts`: the five formats from Review Focus line 2 → `0961704435`; `'12345'` → null;
    `'0261234567'` → null.
  - `lead.validation.test.ts`: a missing phone → 400 and the body contains the entered parent name.
  - `lead.no-js.test.ts`: a urlencoded POST with no JS fields (`ts` and the utm fields absent) →
    303 to `/cam-on`, the row is stored with `suspect = 1`.
  - `lead.dedupe.test.ts`: two identical posts → both 303, one row.
  - `lead.spam.test.ts`: honeypot filled → 303 with `suspect = 1`.
  - `event.test.ts`: `name: 'hack'` → 400; valid → 204 and a row is stored.
  - `scheduled.test.ts`: a 400-day-old `new` lead is deleted; an `enrolled` lead is kept.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the worker files. `worker/index.ts` routes `/api/*` and `/staff/*`, and
  otherwise calls `env.ASSETS.fetch(request)`. It adds security headers to every response:
  - `Content-Security-Policy: default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'`
  - `Strict-Transport-Security: max-age=31536000` (no `includeSubDomains`)
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Add D-007 to the log (no CAPTCHA, mark suspects instead of rejecting, dedupe,
  hashed IP, retention). Commit "Add the lead Worker with D1 storage, alerts and retention" and push.

### Task 7: Staff lead view behind Cloudflare Access

**Files:**
- Create: `worker/access.ts`, `worker/staff.ts`.
- Test: `tests/worker/staff.test.ts`, `tests/worker/access.test.ts`.

**Interfaces:**
- `verifyAccess(request: Request, env: Env): Promise<{ email: string } | null>`:
  - validates the `Cf-Access-Jwt-Assertion` JWT (RS256) against
    `https://<ACCESS_TEAM_DOMAIN>/cdn-cgi/access/certs`, with `aud` = `ACCESS_AUD`, and checks `exp`;
  - caches the certs for 1 hour.
- Routes:
  - `GET /staff/leads`: a Vietnamese, phone-friendly HTML list, newest first, with a filter by
    status, `tel:` and `zalo.me` links per lead, and a form per row.
  - `POST /staff/leads/:id`: fields `status` (`new|contacted|enrolled|closed`) and `source_heard`.
    Sets `handled_by` to the Access email and redirects 303 back to the list.
  - `GET /staff/leads.csv`: UTF-8 with BOM, so it opens in Excel.
  - Every `/staff/*` request without valid Access gets 403. Responses carry
    `X-Robots-Tag: noindex` and `Cache-Control: no-store`.

- [ ] **Step 1:** Write the tests:
  - no header → 403;
  - a JWT with the wrong `aud` → 403;
  - a JWT signed by a test key that the mocked certs endpoint serves → 200, and the body lists the
    seeded lead;
  - a POST that changes status → 303, and the row has the new status and `handled_by`;
  - the CSV starts with `﻿` and has a header row.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement with WebCrypto `crypto.subtle.verify`. No JWT library.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit "Add the staff lead view behind Cloudflare Access" and push.

### Task 8: End-to-end, accessibility and budgets

**Files:**
- Create:
  - `playwright.config.ts` (it builds and serves via `wrangler dev` with a local D1; projects:
    mobile Chromium 360×780 with an Android UA, a Facebook in-app UA (`FBAN/FBAV`) variant, and
    desktop 1280);
  - `scripts/check-budget.ts`.
- Test: `tests/e2e/form-nojs.spec.ts`, `form.spec.ts`, `layout.spec.ts`, `links.spec.ts`,
  `a11y.spec.ts`, `sticky.spec.ts`.

**Interfaces:**
- `check-budget.ts`:
  - for each HTML page in `dist/`, sums the HTML, CSS, JS, preloaded fonts and the first `<img>`
    with `fetchpriority=high`;
  - fails if the total is > 100 KB, if the JS is > 30 KB, or if any hero image is > 120 KB;
  - prints a table.

- [ ] **Step 1:** Write the specs:
  - `form-nojs.spec.ts`: with JavaScript disabled, fill the 3 fields, tick consent, submit → the
    URL is `/cam-on` and the page shows the Zalo and call buttons.
  - `form.spec.ts`: an invalid phone with JS on → an inline Vietnamese error, and the name keeps its
    value.
  - `layout.spec.ts`: on every route at 360 px, `document.documentElement.scrollWidth <= 360`;
    headings rendered with "HỌC SINH ĐẠT GIẢI NHẤT TỈNH" are not clipped (the bounding box of the
    text ⊆ its element's box).
  - `links.spec.ts`: the language link on each page lands on a 200 page whose `lang` is the other
    language; on `/lich-hoc` it goes to `/en`.
  - `a11y.spec.ts`: axe on every route, with 0 serious or critical violations.
  - `sticky.spec.ts`: with a Facebook UA, the third button is Messenger; with the default UA it is
    "Đăng ký".
- [ ] **Step 2:** Run `npm run e2e`. Expected: the failures found get fixed in the owning component
  or page.
- [ ] **Step 3:** Fix until green. Run `npm run verify && npm run e2e`. Expected: PASS.
- [ ] **Step 4:** Add CI jobs for `verify` and `e2e` (Chromium only) to `ci.yml`.
- [ ] **Step 5:** Commit "Add end-to-end, accessibility and budget checks" and push.

### Task 9: CMS, agent content guide and staff guides

**Files:**
- Create:
  - `public/admin/cms/index.html` (loads `/admin/cms/sveltia-cms.js`, copied from
    `node_modules/@sveltia/cms/dist/` by a `prebuild` script, and pinned);
  - `public/admin/cms/config.yml`;
  - `AGENTS.md` (Vietnamese);
  - `docs/huong-dan/sua-noi-dung.md` (CMS guide for cô Hà, Vietnamese, with screenshots added
    after deploy);
  - `docs/huong-dan/trien-khai.md` (launch runbook, Vietnamese: Cloudflare account, D1 create and
    migrate, secrets, Access apps, Email Routing, Sveltia CMS Additions, DNS move at P.A with the
    DNSSEC order from §11.4, the ECH check from §11.5, the device test matrix from §14).
- Test: `tests/unit/cms-config.test.ts`.

**Interfaces:**
- `config.yml`:
  - `backend: { name: github, repo: Linglotedu/linglot-website, branch: main, auth_type: additions? }`.
    The auth line stays commented until the Additions Worker URL exists. `base_url` is a
    placeholder, and the guide shows where to set it.
  - `locale: vi`.
  - `i18n: { structure: single_file, locales: [vi, en], default_locale: vi }`.
  - `media_folder: src/assets/uploads`, `public_folder: ~/assets/uploads`.
  - One collection per content type from Task 3, with fields mirroring the zod schemas.
    `results.consent` is a required boolean labelled "Đã có sự đồng ý của gia đình". The image
    widget has a max file size and resizes uploads to 1600 px.
- `AGENTS.md` sections, in Vietnamese:
  - where each content type lives (with one example per type);
  - the rules (no superlatives, the period on every number, no prices, consent true before
    publishing, natural Vietnamese first);
  - how to preview (`npm run dev`);
  - how to check (`npm run verify`);
  - how to publish (commit to main → automatic deploy);
  - what never to touch (worker, migrations, wrangler.jsonc, without the owner).

- [ ] **Step 1:** Write `cms-config.test.ts`, which parses `config.yml` and asserts:
  - every collection's folder exists;
  - every required zod field of the matching collection has a CMS field of the same name;
  - `results` has `consent` with `required: true`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Write `config.yml`, `index.html`, the prebuild copy, `AGENTS.md` and the guides.
- [ ] **Step 4:** Run `npm run verify`. Expected: PASS. Open `/admin/cms/` in `npm run dev` and
  check that the Sveltia UI loads in Vietnamese (screenshot in the PR).
- [ ] **Step 5:** Add D-008 to the log (Sveltia with Additions; editing by agent via `AGENTS.md`).
  Commit "Add the CMS, the agent content guide and the staff guides" and push.

### Task 10: Deploy pipeline and final review

**Files:**
- Create: `.github/workflows/deploy.yml`, which on push to `main`:
  - runs `verify`;
  - runs `wrangler d1 migrations apply DB --remote`;
  - runs `wrangler deploy`.

  It needs the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Without them the job is
  skipped with a notice, never failed. Preview deploys for other branches use
  `wrangler versions upload`.
- Modify: `README.md` (what this is, how to run, where the docs are).

- [ ] **Step 1:** Run a whole-branch review (a fresh reviewer against the spec and this plan). Fix
  the findings.
- [ ] **Step 2:** Run `npm run verify && npm run e2e`. Expected: PASS.
- [ ] **Step 3:** Merge `build/site-v1` into `main` via PR, and push.
- [ ] **Step 4:** Write down the exact things only Tri can do (create the Cloudflare account, invite
  the second admin, hand over the API token, change the nameservers at P.A) as one short message.
