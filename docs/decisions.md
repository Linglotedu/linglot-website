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
