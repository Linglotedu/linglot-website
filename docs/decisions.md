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
