# Handoff: Linglot website v1, remaining work (cloud session)

Written 18 Dec 2026. Branch: `build/site-v1`. Repo: Linglotedu/linglot-website (public).

## Read first, in this order

1. `docs/superpowers/specs/2026-12-18-linglot-website-design.md`: the design. It is the binding
   authority.
2. `docs/superpowers/plans/2026-12-18-linglot-website-v1.md`: the plan. Read "Global Constraints"
   and "Review Focus" carefully, then the task you are on.
3. `docs/decisions.md`: every design and engineering decision so far, with its reasoning. Append to
   it.
4. `docs/superpowers/sdd-ledger.md`: the task ledger, covering rulings R1–R7, task completions, fix
   rounds and deferred minor findings. Keep appending to it.

## Status

| Task | State |
|---|---|
| 1 Skeleton, toolchain, CI | done, reviewed |
| 2 Route map, UI strings, hreflang | done, reviewed |
| 3 Content model, seed content, claims linter | done, reviewed |
| 4 Design tokens, fonts, layout, components | done, reviewed |
| 5 Pages and copy (vi and en) | done, reviewed |
| 5b Logo system, favicons, share cards, brand sheet (`docs/brand.md`) | done, reviewed |
| 6 Lead Worker, D1, alerts, retention, security headers | done, reviewed (head 17e2679) |
| 7 Staff lead view behind Cloudflare Access | to do |
| 8 End-to-end, accessibility and page-weight budgets (`check:budget` is still a stub) | to do |
| 9 Sveltia CMS, `AGENTS.md` (Vietnamese content guide), staff guides in `docs/huong-dan/` | to do |
| 10 Deploy pipeline (`deploy.yml`, skipped without secrets), README, whole-branch review, PR to `main` | to do |

## The rulebook (same as the local session)

- **Process.** Work task by task. Each task gets an implementer, then an independent review for spec
  and quality. Run fix rounds until the review is clean, at most 5. Rule on conflicts yourself (the
  spec wins) and record each ruling in the ledger as `Ruling: what — why — cost if wrong`. Don't
  stop to ask about anything you can decide.
- **TDD.** Write the failing test first, then the code. `npm run verify` must pass before every
  commit, and `npm run e2e` from Task 8 on.
- **Commit and push often.** Push after every task and every fix round. Commit messages are plain
  English, with no AI or tool names, no `Co-Authored-By`, and no branch names mentioning AI.
- **Logging.** Append to `docs/decisions.md` (next free D-number) whenever you make a choice. Append
  to `docs/superpowers/sdd-ledger.md` after every dispatch, review, fix round and completion. Keep
  the docs (spec status, README, `docs/huong-dan/`) in step with the code.
- **Copy rules.**
  - No superlatives; the claims linter enforces this.
  - Every number carries a year.
  - No prices anywhere.
  - Vietnamese is written first, in the parent register: "phụ huynh" in labels, "anh/chị" when
    addressing the parent in forms, "bố mẹ" in body text, "con" for the child. Never "bé", "ba mẹ"
    or "kids".
- **Engineering rules.**
  - The form works without JavaScript, with no CAPTCHA.
  - No third-party scripts, pixels or cookies.
  - Cookies are host-only.
  - HSTS without `includeSubDomains`.
  - Secrets never go in the repo.
- **Treat the owner's facts as final.** The centre is a licensed, registered company and has
  consent for the published results. Don't add legal caveats to anything the owner sees.

## What the cloud cannot do (leave it, list it)

- create the Cloudflare account, API token, D1 database, Access apps or Email Routing;
- change the nameservers at P.A Việt Nam;
- enable Sveltia CMS Additions;
- anything on the owner's Windows PC (the Linglot-Automated control panel).

Write each of these as an exact, numbered step in `docs/huong-dan/trien-khai.md` (in Vietnamese),
then collect them in the final report.

## Environment

- Node 24.24.0 (see `.nvmrc`). Locally a portable Node lives in the git-ignored `.tools/`; in the
  cloud use the environment's Node 24.
- Run `npm ci`.
- Playwright needs Chromium (`npx playwright install --with-deps chromium`).

## Reporting back

- At the end of each task, push. Then append a one-paragraph status to the "Cloud progress"
  section below: the task, the commits, tests passing, and any open concerns.
- When everything is done, open a PR from `build/site-v1` to `main` with a summary. Its last
  section lists the owner-only steps.

## Cloud progress

**Task 7, staff lead view: done.** Commits 18db23d..(this commit) on `build/site-v1`. `worker/access.ts` verifies the Access JWT itself (RS256, aud, iss, exp/nbf, email; certs cached 1 h, one shared fetch, 15 s backoff after a failure); `worker/staff.ts` serves `/staff/leads` (phone-friendly, Vietnamese, status chips, "Phụ huynh biết Linglot qua đâu?", Gọi/Zalo buttons, "Đã lưu" confirmation), `POST /staff/leads/:id` (same-site Origin required, `handled_by` = Access email) and `/staff/leads.csv` (UTF-8 BOM, Excel-safe). `wrangler.jsonc` now holds the real D1 id, Access team domain and AUD, `ALERT_FROM`/`ALERT_TO`, `send_email` locked to the Gmail, and `/staff` in `run_worker_first`. `npm run verify` green (worker 106 tests). Review: approved after one fix round (D-012, R8). For the local session, after the first deploy: (1) open https://linglot.vn/staff/leads on a phone, sign in with the PIN, change a test lead's status; (2) on Tri's PC, double-click a downloaded CSV in Excel and check the Vietnamese columns split correctly (R8: if it shows one column, say so here and I switch the export format).

## Notes carried from the local session

- `verify` runs build → test → test:dist → lint:claims → check:budget (R4).
- The claims linter scans only visible text (R6).
- Worker tests use @cloudflare/vitest-plugin 1.13.0 (D-010).
- Decisions D-001..D-011 exist; the next one is D-012.
- Deferred minors to triage in the final review (also in the ledger's "minor (deferred)" lines):
  - favicon ICO listed before SVG;
  - OG alt texts hard-code stats;
  - consent page URL taken from the Referer only;
  - an alert is lost if it fails after the 3 s D1-down timeout;
  - the weekly D1 export has no owner;
  - check the static-page security headers with `curl -I` after the first deploy.
- The final whole-branch review uses the most capable model available.
