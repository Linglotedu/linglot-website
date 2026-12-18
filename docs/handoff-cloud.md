# Handoff: Linglot website v1, remaining work (cloud session)

Written 18 Dec 2026. Branch: `build/site-v1`. Repo: Linglotedu/linglot-website (public).

## Read first, in this order

1. `docs/superpowers/specs/2026-12-18-linglot-website-design.md`: the design. It is the binding
   authority.
2. `docs/superpowers/plans/2026-12-18-linglot-website-v1.md`: the plan. Read "Global Constraints"
   and "Review Focus" carefully, then the task you are on.
3. `docs/decisions.md`: every design and engineering decision so far, with its reasoning. Append to
   it.
4. `docs/superpowers/sdd-ledger.md`: the task ledger, covering rulings R1–R8 and R10–R13, task
   completions, fix rounds and deferred minor findings. Keep appending to it.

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
| 7 Staff lead view behind Cloudflare Access | done, reviewed |
| 8 End-to-end, accessibility and page-weight budgets | done, reviewed |
| 9 Sveltia CMS, `AGENTS.md` (Vietnamese content guide), staff guides in `docs/huong-dan/` | done, reviewed |
| 10 Deploy pipeline, README, whole-branch review | done, reviewed |
| 11 Design critique | done, reviewed (3 rounds) |
| Final review | rounds 1 to 4 done (D-030 to D-033); push, green CI, then PR to `main` |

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

**Task 8, e2e, accessibility and budgets: done.** Commits 382c4b4..c484b78 (plus follow-ups in 66f0cac). Playwright 1.66.1 + axe 4.14.1 through `wrangler dev` with a local D1 (`scripts/e2e-server.mjs`); phone, Facebook-UA and desktop projects; 248 tests: no-JS form vi/en, inline phone check, 360 px layout with the stress heading, CLS ≤ 0.05 on slow 4G, 48 px targets, keyboard-only submit, language links, axe on every page, sticky bar (Messenger in Facebook), the CMS page. `scripts/check-budget.ts` replaces the stub (heaviest page 55 KB). Real fixes the checks forced: 33 px grade chips, 40 px header Zalo button, heading layout shift (bold fallback faces; weight 800 `font-display: optional`, R10), `/_astro/*` cached a year. CI has an `e2e` job. D-013.

**Task 9, CMS, AGENTS.md, staff guides: implemented, re-review running.** Commits 66f0cac, 167246f. Sveltia 5.11.0 pinned and copied into `public/admin/cms/` at build; Vietnamese UI confirmed (screenshot `docs/huong-dan/anh/cms-dang-nhap.png`); own CSP for `/admin/*` (R12). `AGENTS.md` (Vietnamese) + `CLAUDE.md` for the agent path. Guides: `docs/huong-dan/sua-noi-dung.md`, `xem-dang-ky.md`, `trien-khai.md` (numbered launch steps, who does each). Page totals now count themselves from the result files; `tests/dist/numbers.test.ts` stops a deploy when a hand-written total disagrees. Staff can delete a lead on a parent's request. Content from your `results-sources.md` is in (00790d2): every result links to its post, 12 HSG Toán 2026 prizes added. D-014, R11–R12.

**Task 10, deploy pipeline: in progress.** Commit e0b46dc and 167246f. `deploy.yml` (secrets check → verify → D1 migrations → deploy → live check on main; preview versions on other branches), `uptime.yml` (gated by the repo variable `UPTIME_CHECK=on`), "0 leads in 48 h" alert in season, README, D-015. Your secrets work: the first Deploy run on this branch ran the preview job, which correctly reports that previews start only after the first production deploy. **For you (local), after the PR merges:** (1) watch the first Deploy run on main; if attaching the custom domain fails for permissions, add Zone DNS Edit to the token (runbook step 1); (2) create the www → apex Redirect Rule and the proxied `AAAA www 100::` record (runbook step 3; `wrangler.jsonc` attaches only the apex, because Static Assets answer before the Worker so the Worker cannot redirect www, D-015); (3) `wrangler secret put IP_SALT` (step 2); (4) the checks in step 4, then set `UPTIME_CHECK=on`; (5) on Tri's PC, double-click a CSV export in Excel (R8). The whole-branch review and the PR come next.

**Tasks 9–10 close-out and whole-branch review: done.** Commits 6e65f67, 2e406d6, f0fd6a7. A review of the whole branch plus a verification pass found 3 important problems, all fixed (D-016):
- Code deploys now need Tri's approval in the `production` environment. Content-only pushes deploy on their own through `production-content`. The classifier compares with the last commit that went live and does not follow renames.
- Worker pages have a strict CSP.
- The spam-flood alert has a cap.
- Withdrawing news consent covers every lead with the same phone.

**Task 11, design critique: done.** Commits 9b62954, bb95403, 58c2f3b and 0c4c675 implement every critical and important item in `docs/design-critique.md` and most polish items (D-017..D-026):
- Founder, address and legal details come from settings and stay hidden until cô Hà fills them in.
- Thank-you step: the Zalo number, a tip to save it, and a "Lưu số Linglot" contact card (`/linglot.vcf`).
- A desktop Zalo QR.
- Results: a home preview led by Maths, the results page grouped by exam with prize lists, and a link to each result.
- Each subpage hero shows that page's own proof.
- The after-lesson note is shown as a chat thread.
- A class-code ladder.
- One fee sentence; fee terms appear only when the settings hold them.
- Headings use font-display swap with preload (your ruling reverses R10).
- Vietnamese words are kept together in headings.
- Natural English headlines.

An independent review followed: 4 reviewers (screenshots, copy, code, coverage), with each finding checked adversarially. It ran 3 fix rounds, commits 5614c5d, 6468482 and 02daeb0. Round 1 had 25 confirmed findings (6 important), round 2 had 13 (1 important), round 3 had 6 minor ones; all are fixed. One of the important ones was a real layout shift on `/en/online-classes` on slow phones. `npm run verify` is green and e2e has 269 passed. Waiting on owner facts, not code: the founder's name, street address, legal name, tax code, founding year and the confirmed Zalo number (the QR and the contact card use `settings.zalo`). Next: a final whole-branch review, then the PR.

PR READY: #1 (https://github.com/Linglotedu/linglot-website/pull/1), `build/site-v1` → `main`, squash merge. The final whole-branch review ran five rounds. Each round had five reviewers (security, deploy, frontend, content, spec), and every finding was checked by a verifier before it was fixed. Confirmed findings per round: 36, 23, 25, 20, 19. Critical or important: 8, 8, 4, 4, 4. All of those are fixed, and D-030..D-034 record each round. Not done, minor, with reasons in the decision log: action SHA pins, an `/api/event` throttle, and `Disallow: /admin/` (kept on purpose). Every commit on the branch now carries the owner's name: the author of 24 commits was rewritten, the tree is unchanged, and the branch was force-pushed with lease. Because of that, the runbook opens the PR from `build/site-v1` itself. `npm run verify` and the full e2e suite (276 passed, 37 skipped) passed on the final tree. The last section of the PR lists every step for the owner and the local session.

## Notes carried from the local session

- `verify` runs build → test → test:dist → lint:claims → check:budget (R4).
- The claims linter scans only visible text (R6).
- Worker tests use @cloudflare/vitest-plugin 1.13.0 (D-010).
- Decisions D-001..D-033 exist; the next one is D-034.
- The deferred minors listed here earlier were triaged in Task 9 (see the ledger); the static-page
  header check after the first deploy is runbook step 4.
- The final whole-branch review uses the most capable model available.
