# linglot.vn

The website of Linglot Academy, an English and Maths centre for grades 6–12 (online first, also in
person). Vietnamese at `/`, English at `/en/`. Its one job is to turn a parent who has just heard of
Linglot into a Zalo conversation, a call or a form lead, and to make that conversation start from
trust: dated, named results, real teachers, and no claims that cannot be checked.

**Editing content?** Read [`AGENTS.md`](AGENTS.md) (Vietnamese; for AI agents and people alike) or
the CMS guide [`docs/huong-dan/sua-noi-dung.md`](docs/huong-dan/sua-noi-dung.md). Content changes
never need code: the pages' texts and facts are files in `src/content/` (D-060).

## How it works

```
Parent's phone ──> linglot.vn (Cloudflare) ──> one Worker
                                                 ├─ static pages from dist/ (Astro, no framework JS)
                                                 ├─ POST /api/lead   form → D1 + email alert
                                                 ├─ POST /api/event  first-party click beacon → D1
                                                 ├─ /staff/*         lead list, behind Cloudflare Access
                                                 └─ daily cron       retention, morning digest, quiet alert
Staff laptop ──> linglot.vn/admin/cms/ (Sveltia CMS) ──> commits to main ──> GitHub Actions deploys
```

- **Site:** Astro 7, static output, design tokens in `src/styles/tokens.css`. Content is in
  `src/content/`: one YAML file for each result, teacher, parent quote, question, page and group of
  settings, with a `vi:` and an `en:` half where it has two languages.
- **Worker:** `worker/` (lead form without JavaScript or CAPTCHA, spam marked not rejected, D1
  storage, alerts, staff view with Access JWT verification, security headers).
- **Data:** D1 `linglot-leads`, schema in `migrations/`. Leads not enrolled are deleted after 12 months.
- **CMS:** Sveltia CMS, pinned in `package.json`, copied into `public/admin/cms/` at build and served
  from linglot.vn only. Its forms are `config.yml` (the English version is made by
  `scripts/cms-english.ts`); `rules.js` lists what it refuses to save, and the checks use the same list.
- **Hosting:** Cloudflare Workers with Static Assets, free plan. `app.linglot.vn` is the
  Linglot Assistant dashboard, a separate project on its own server (`docs/app-subdomain-plan.md`).

## Run it

Node 24 (`.nvmrc`). On the owner's Windows PC, `scripts/env.ps1` puts a portable Node on the PATH.

```bash
npm ci
```

```bash
npm run dev
```

Opens the site at http://localhost:4321 (pages only; the form needs the Worker).

```bash
npm run dev:worker
```

Builds, creates a local D1 and serves the whole thing, form included, through `wrangler dev`.

## Check it

```bash
npm run verify
```

Build and type check, unit and Worker tests, built-page tests (routes, hreflang, links, headers,
totals that must agree, no prices), the claims linter (no superlatives or guarantees) and the
page-weight budget (critical weight ≤ 100 KB, or ≤ 200 KB for the results and questions pages;
JavaScript ≤ 30 KB; hero ≤ 120 KB).

```bash
npm run rehearse full
npm run rehearse bare
```

The same checks on invented content, to prove that nothing the CMS can save stops a deploy: `full`
fills every field to its limit, `bare` leaves everything optional empty. It needs a clean `src/content`
and puts it back afterwards; run `npm run build` before using `dist/` again. CI runs both on every push.

```bash
npm run e2e
```

Playwright through `wrangler dev`: the form with JavaScript off, phone validation, 360 px layout
with long Vietnamese headings, layout shift on slow 4G, touch targets, language links, axe
accessibility on every page, the sticky bar inside Facebook's browser, and the CMS page.
`PLAYWRIGHT_CHROMIUM_PATH` points it at a preinstalled Chromium if there is one.

## Deploy

Pushes to `main` run `.github/workflows/deploy.yml`: `verify`, D1 migrations, `wrangler deploy`,
then a check of the live site (D-016, D-030, D-031). A push that changes only content (the content
collections, uploaded raster images, docs) compared with the last commit that went live deploys at
once through the `production-content` environment; any other change (an SVG upload included) waits
for Tri's approval in the `production` environment. An approval ships everything on `main` since the
last live commit, a rejected code commit included, so a rejected commit must be reverted; the
classify job's summary lists the code an approval would ship (runbook step 1). The run stops unless `production` requires a reviewer, and fails if the
chosen environment lacks `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; a failed run on `main`
opens or updates an issue assigned to the `ALERT_ASSIGNEE` repository variable. Only `main` is ever
uploaded, and only `linglot.vn` serves it: there are no preview versions (D-061); to look at a branch,
run `npm run dev:worker`. Worker secrets (`IP_SALT`, optional Telegram) are set with
`wrangler secret put`, never committed. The launch steps, with who does each, are in
[`docs/huong-dan/trien-khai.md`](docs/huong-dan/trien-khai.md).

## Docs

| | |
|---|---|
| Design and its reasons | [`docs/superpowers/specs/2026-12-18-linglot-website-design.md`](docs/superpowers/specs/2026-12-18-linglot-website-design.md) |
| Cloudflare setup, and app.linglot.vn | [`docs/cloudflare-setup.md`](docs/cloudflare-setup.md), [`docs/app-subdomain-plan.md`](docs/app-subdomain-plan.md) |
| Launch checks still open | [`docs/launch-checklist.md`](docs/launch-checklist.md) |
| Decisions (D-001…) | [`docs/decisions.md`](docs/decisions.md) |
| Brand: logo, colours, type | [`docs/brand.md`](docs/brand.md) |
| Staff guides (Vietnamese) | [`docs/huong-dan/`](docs/huong-dan/): editing, the lead list, launch, what to do in an attack |
| Questions for the centre | `D:\Linglot\cau-hoi-cho-trung-tam.md` (+ `.docx`) on Tri's machine, shared with Linglot-Automated, not in the repo (D-052) |

## Rules that keep it honest

- No superlatives, no guarantees, every number with its year, and the same number on every page
  (enforced by `lint:claims` and `tests/dist/numbers.test.ts`).
- No prices anywhere; the fee explainer says what a fee depends on and invites a Zalo message.
- A result is shown only with the family's consent on file.
- No advertising or social pixels and no cookies on the public site; the only outside script is
  Cloudflare Web Analytics (cookieless, runbook step 6); cookies are host-only; HSTS without
  `includeSubDomains`, so `app.linglot.vn` stays free.
