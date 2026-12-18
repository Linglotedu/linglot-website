# SDD ledger — plan: docs/superpowers/plans/2026-12-18-linglot-website-v1.md
Spec: docs/superpowers/specs/2026-12-18-linglot-website-design.md (reachable)
Branch: build/site-v1 (Tri authorised autonomous work; push after each task)

## Pre-flight scan
| Pair / task | Produces vs consumes | Finding |
|---|---|---|
| T1–T3/T5/T6 vitest | T1 makes vitest config; T6 needs workers pool | Ruling R1 |
| T2–T6 CONSENT_VERSION | T6 says exported from ui.ts; T2 doesn't list it | Ruling R2 |
| T3–T4/T5 teachers draft | T3 seeds teachers draft:true; T5 Teachers page/home section need content | Ruling R3 |
| T5 pages.test vs npm test | pages.test reads dist/, npm test doesn't build | Ruling R4 |
| T4–T5 components/pages | props as declared | consistent |
| T6–T7 Env/staff | T7 uses Env from T6 | consistent |
| T6–T8 /api/lead, /cam-on | T8 e2e via wrangler dev | consistent |
| T3–T9 schemas vs CMS | T9 test mirrors zod | consistent |
| Each task self-consistency | T1..T10 | consistent except rows above |

Ruling R1: T1 creates vitest.config.ts with a `projects` array (unit, node env); T6 adds a `worker` project using @cloudflare/vitest-pool-workers — avoids rewriting config later — cost if wrong: small config churn.
Ruling R2: T2 also exports `CONSENT_VERSION = '2026-12-18'` from src/i18n/ui.ts — plan T6 names it there — cost: none.
Ruling R3: teachers stay draft:true until cô Hà's details; Teachers page renders a short "how our teachers work" block + CTA when none are published; home Teachers section is omitted when empty; no "TBD" on screen — spec §8.3 forbids unverified credentials — cost: thinner page until data arrives.
Ruling R4: pages.test.ts lives under tests/dist/ and runs via `npm run test:dist`; `verify` = build → test → test:dist → lint:claims → check:budget — cost: none.

## Tasks
- Task 1 dispatched (base c020628)
Task 1: complete (commits c020628..8926ed5, review clean; 5 minor)
Note for T5: add a vitest 'dist' project for tests/dist/** (test:dist currently passes with no tests).
Note for T6: worker needs its own tsconfig (root excludes worker); deps all in dependencies (minor, leave).
- Task 2 dispatched (base 8926ed5)
Task 2: complete (commits 8926ed5..4e37785, review clean; 5 minor)
Note for T5 copy pass: use neutral example number 0912 345 678 not the centre's own; unify register (address parent as anh/chị in forms, bố mẹ in body, voice 'Linglot'); fix error.server/footer wording; gloss HỦY in English; extend banned-word test (cam kết, uy tín, bé, ba mẹ).
Note for T4/T8: verify /en (no slash) serves without redirect under build.format file on Workers assets.
Ruling R5: decisions log numbering — each task takes the next free D-number (T2 used D-004), plan numbers are indicative.
- Task 3 dispatched (base 4e37785)
Task 3: review 1 — spec ok, 3 Important (maths grades, 12 prizes wording, claims whitelist loophole), fix round 1 dispatched (resume implementer); also fixing số 1 boundary + FAQ timetable softening.
Task 3: minor (deferred): yaml devDependency used at build; multi-line phrase matching; short English claim list.
Task 3: fix round 1/5 (5 addressed, 0 open; commits 6ea5256..c0356f6)
Task 3: complete (commits 4e37785..c0356f6, review clean after 1 round)
Task 3: minor (deferred): no direct test for bare 'nhất' and positive 'số 1'.
- Task 4 dispatched (base c0356f6)
Ruling R6: claims linter must scan visible text only (strip <style>/<script>, frontmatter code, attribute values in .astro) — fixes CSS 'margin-top' false hits; assign to T5. Stress heading lives in tests/e2e only.
Note for T6: event data-loc values include header and form.
Task 4: review 1 — spec ok w/ 2 small gaps, 1 Important (line-strong contrast); fix round 1 dispatched (resume implementer).
Note for T6: accept text/plain beacons (sendBeacon); no-JS ts = build time → never mark suspect for OLD ts, only for too-new (<3s) or missing.
Task 4: minor (deferred): 11 minors in task-4-review.md (see file) for final review triage.
Task 4: fix round 1/5 (3 addressed, 0 open; commits cc93752..8fa19b9)
Task 4: complete (commits c0356f6..8fa19b9, review clean after 1 round)
- Task 5 dispatched (base 8fa19b9)
Ruling R7 (Tri clearance 2026-12-18): logo variants + theme/colour are ours to refine; add Task 5b after T5: logo system (full colour horizontal + stacked, mark-only, single-colour blue, reversed white for dark/blue surfaces, favicon set, 1200x630 OG cards), a short brand sheet page in docs/brand.md, and a visual polish pass on palette/readability; must not change content or routes.
Task 5: implementer done (8fa19b9..ec4133d). Controller visual findings for fix round: featured result card tall with empty top (1280); results order should rank prizes (Nhất>Nhì>Ba) and IELTS by overall then date; stat label 'IELTS 8.0, 3 học viên' repeats value — reword label to 'IELTS Overall, 3 học viên (Reading đến 9.0)'.
Task 5: review 1 — spec ❌ (fee explainer §8.6), 5 Important + controller V-1..V-3; fix round 1 dispatched (resume implementer).
Task 5: minor (deferred): remaining minors in task-5-review.md for final triage.
Task 5: fix round 1/5 (all addressed; commits ec4133d..7d38e51)
Task 5: complete (commits 8fa19b9..7d38e51, review clean after 1 round; M-12 non-building historical commit accepted)
- Task 5b dispatched (base 7d38e51)
Task 5b: complete (commits 7d38e51..f91b4ef, review clean; 4 minor deferred: brand.md white-on-ink wording, ICO before SVG favicon order, OG alt hard-coded stats, Logo svg replace fragility)
- Task 6 dispatched (base f91b4ef)
Task 6: automated security review flagged S-1 lead.ts body read before size cap (stream with running count, 413 early; also reject chunked bodies without CL beyond cap) and S-2 mail.ts free-text injection in alert (quote free text with '> ' per line, oneLine() page/UTM). Add to fix round.
Task 6: review 1 — spec ✅ quality Approved (7 minor); controller confirmed S-1,S-2 (automated security) + M-1,M-4,M-5,M-6,M-7 + CSP for CF Web Analytics as gaps → fix round 1 dispatched. Deferred: M-2 consent page URL from Referer only; weekly D1 export owner (→ T10 runbook); Telegram privacy mention if enabled.
PAUSE requested (via side session 'btw: Cloud session for development', on Tri's behalf): finish Task 6 incl. fix round + re-review, push, update ledger, dispatch nothing further. Remaining tasks (7,8,9,10) move to a cloud session via a committed handoff note.
Task 6: fix round 1/5 (all addressed; commits 9ac3db0..17e2679)
Task 6: complete (commits f91b4ef..17e2679, review clean after 1 round; minor deferred: NEL not stripped in oneLine; alert failure after 3s timeout when D1 down only logged (D-011); M-2 consent page from Referer only; weekly D1 export owner)
PAUSED after Task 6 per Tri via side session. Not dispatched: Task 7 (staff view), 8 (e2e/a11y/budget — check:budget still a stub), 9 (CMS + AGENTS.md + guides), 10 (deploy pipeline + final whole-branch review).

## Cloud session (Tasks 7–10)
- Task 7 implemented in the cloud session (base 9e2a562, commit 18db23d); verify green.
Task 7: review 1 — no Critical; Important: CSV in Excel on a vi-VN Windows (list separator ";"), cert-refetch throttle untested; minors: no single-flight/failure backoff on certs, "/staff" not in run_worker_first, staff label read as a question to staff, saved lead vanished from filtered list, <time> without datetime, names in the 403 text, 300-row limit and HEAD untested.
Ruling R8: the CSV stays UTF-8 with BOM and commas, as the plan says — it opens correctly in Excel with an English list separator, Google Sheets and LibreOffice; the local session double-click-tests a real export on the owner's PC, and the staff guide documents "Dữ liệu → Từ Văn bản/CSV" as the fallback — cost if wrong: one extra import step for staff until we switch to UTF-16 tab-separated.
Task 7: fix round 1/5 (all other findings addressed)
Task 7: re-review — Approved (5 minor); 4 folded in (certs fetch and backoff keyed by team, backoff-ends test, HEAD with no body, index.ts comment). Deferred minor: "Đã lưu" line repeats on reload of the redirected URL (harmless).
Task 7: complete (commits 9e2a562..HEAD of this fix, review clean after 1 round)
- Task 8 implemented (base 761cdf9): Playwright + axe through wrangler dev, check-budget.ts, inline phone check, CI e2e job. First run: 5 failures, all in the tests (hidden header phone link on mobile; a visually-hidden h2 counted as clipped); fixed in the specs. 217 e2e pass.
Task 8: review 1 — Approved with 2 Important (page checks pass on a 404; hero inside <picture> not budgeted) and 7 minor + uncovered §14 items; fix round 1 dispatched (self).
Ruling R10: weight 800 uses font-display: optional instead of swap — spec §10 says swap, but §14's CLS ≤ 0.05 failed on slow 4G because the 800 latin and Vietnamese subset files land at different times and a half-swapped heading rewraps; optional keeps text visible at once (the purpose of swap) in a metric-matched bold fallback — cost if wrong: on a slow first visit headings show in Arial/Roboto Bold for that page view. (Superseded by D-024: all weights swap, one file per weight.)
Task 8: fix round 1/5 (all Important and minors addressed except the "Cập nhật ngày" check: no timetable is published yet, so there is nothing to date; the schedule block must carry it when added). New checks found real issues, fixed: 33 px grade chips, 40 px header Zalo button, heading CLS up to 0.18 on desktop and 0.06 on the phone under slow 4G.
Note: c484b78 accidentally carried the 12 new Maths result files while its content test still expected 7, so that one commit fails `npm test` on its own; the next commit (the rest of the results change) makes the head green. Accepted like M-12 (a non-building historical commit); no history rewrite on a shared branch.
- Content (from the local session's docs/results-sources.md): every result links to its own Facebook post; 12 HSG Toán 2026 prizes added (6 Nhì, 4 Ba, 2 Khuyến khích), all featured: false so the site-wide featured order keeps the IELTS and English cards on the home wall (the Maths page ranks Nhì first); the Maths stat label carries the breakdown.
Task 8: re-review — 1 Important (no long cache on /_astro, so `optional` could miss on repeat visits too) + 5 minor; fixed in the Task 9 commit: `/_astro/*` gets `Cache-Control: public, max-age=31536000, immutable`, keyboard test uses Tab only, 32-bit LCG in the fuzz, hero-scan comment. Deferred to the device test: half-and-half heading if only one 800 subset lands within 100 ms; Roboto Bold local() match on Android 12+.
Task 8: complete (commits 382c4b4..c484b78 + the Task 9 commit for the re-review fixes)
- Task 9 implemented (base 00790d2).
Ruling R11: CMS edits { vi, en } fields as object widgets, not Sveltia i18n — the Task 3 content model stores both languages per field, and Sveltia's i18n structures would need one file or one top-level key per language — cost if wrong: the CMS cannot show a "missing English" filter; the empty English box shows it instead.
Ruling R12: the CMS page's CSP allows unpkg.com and cdn.jsdelivr.net — the self-hosted Sveltia build still loads its locale, fonts and transliteration (Vietnamese slugs) from them, and Sveltia's recommended CSP lists them; the main script stays pinned on linglot.vn — cost if wrong: two CDNs can serve code to the admin page; the public site's CSP is unchanged.
Note: the plan lists i18n structure single_file and `locale: vi` for the CMS; Sveltia 5.11 has no `locale` option (the UI follows the browser language) and R11 replaces the i18n block.
- Task 10 implemented (base 66f0cac): deploy.yml, uptime.yml, wrangler routes and preview URLs, quiet-period alert, README, runbook steps for www and uptime (D-015).
Task 9: review 1 — 2 Critical (CMS writes '' and null for empty optional fields that the schemas refuse; totals typed into page templates block a CMS-only result update), 6 Important (totals test fixed to 2026; English HSG wording and city-level prizes not handled; withdrawn consent leaves data in the public repo; GitHub sign-in before Additions does not work; runbook step 1 already done; www step), minors. Fix round 1: omit_empty + loose schemas + omission test; template totals computed from results by stats key; numbers test reads nearby years, counts provincial only, checks breakdowns; withdrawal deletes the file; sign-in by fine-grained token until Additions; runbook updated; teacher relation lists published teachers only; brand script picks stats by key; staff guide details. Also found in Task 10: the preview job hid a wrangler failure behind `| tee` (fixed with pipefail; "Worker does not exist yet" becomes a notice).
Task 9: fix round 1/5
Deferred minors triaged: favicon ICO before SVG — no change (ICO with `sizes` first, then SVG, is the recommended order; browsers that read SVG pick it); OG alt texts hard-coding stats — fixed (built from the stats items); consent page from the Referer only — fixed (the form carries its own path, used when no same-site Referer arrives); weekly D1 export owner — cô Hà, Mondays (D-014); headers check after first deploy — runbook step 4; alert lost after the 3 s D1-down timeout — kept as D-011 (logged; the parent saw the thank-you page and the lead is in neither D1 nor email only when both fail).
Task 9: re-review — 1 Important (consent hint in the CMS still said 'switch off to remove') + 6 minor; all addressed (CMS menu name Thư viện, breakdown year slice, keyed stats must use the calendar year, English stat breakdowns checked, staff guide asks for the share card to be redrawn, the interim token is cô Hà's own as a collaborator).
Task 9: complete (commits 66f0cac..this commit, clean after 1 fix round plus re-review minors)
- Whole-branch review (most capable model, base 6e65f67): no Critical; Important: (1) a content token could ship Worker code and the preview job ran any branch with the Cloudflare token, (2) the reply promise in the CMS changed only part of the site, (3) legal identity empty; 12 minor. An adversarial verification workflow (3 verifiers) confirmed 13 and refuted 2 (Gmail in wrangler.jsonc, local retries). All confirmed items fixed or ruled (D-016).
Ruling R13: legal identity gates promotion, not the build — a failing test would block the first deploy (DNS, Access and D1 depend on it) and every CMS edit until cô Hà replies — cost if wrong: the site may be live briefly without the company details, but is not promoted.
Review of 2e406d6 (3 reviewers + 3 verifiers): 1 Critical (the classifier compared with the previous push, so a rejected or cancelled code commit would ship with the next content edit), 1 Important (renames hid a deleted code file), 8 minor; all fixed: the classifier diffs against the last successful deployment (Deployments API, must be an ancestor; none, a manual run or doubt counts as code), `--no-renames`, real collection names only, tests run the real step in a temporary git repo (and fail without the flag); news withdrawal covers every lead from the phone; read-only CMS label; base_url read by parsing YAML; AGENTS.md scope; runbook order (environments before the first deploy), approval and preview wording.
- Task 11 implemented (base f0fd6a7): design critique (docs/design-critique.md), fix-before-launch items and cheap polish, D-017 to D-026. Polish 16 (post thumbnails) not done: no redacted images yet (D-018).
- Design critique group "identity, contact and thank-you" (items 1, 2, 4, 7, 19, 21; polish 1, 5, 10, 15): settings-driven founder, address and legal line, city stated now, thank-you with Zalo number, save-number tip and /linglot.vcf, build-time Zalo QR beside forms and in the /lien-he Zalo card, level-check note on the level-check button only, reply time beside the form and on /lien-he only (D-017).
- Design critique group "results and proof" (items 3, 5, 8, 12, 15, 20, 22, 25; polish 11, 12): mixed six-card home preview led by Maths, results grouped by exam with roster tables and per-result anchors (also on programme pages), proof strip with province and two-line labels inside the home first screen, one card size, one stroke per group, IELTS test month; numbers test reads the new wording and checks every breakdown (D-018).
- Design critique group "pages and layout" (items 6, 9, 11, 14, 16, 18, 23; polish 3, 4, 6, 7, 8, 9, 13, 14): §6 nav with a no-JS programmes submenu, page-specific hero artefacts on nine subpages, the after-lesson note as an example chat thread, 16 px bubbles, large class-code chips and the A2 → C1 ladder with CEFR/bậc, no lone Maths chip, settings-only lesson block and three true FAQ entries, numbers only for real steps, blue h2, grade chooser and header polish (D-019 to D-023).
- Design critique group "type, fees and copy" (items 10, 13, 17, 24; polish 2, 12; final pass): one fee sentence and settings-only fee terms everywhere, headings swap to Be Vietnam Pro with one font file per weight and font-relative line lengths (reverses R10), Vietnamese words bound in headings at build time, English calques fixed, copy dist test against placeholders and prices (D-024 to D-026).
- Task 11: review round 1 (visual, copy, code and coverage reviewers, each finding verified): 6 Important (CLS 0.072 on /en/online-classes at 360 px, invisible class chips on tinted sections, staff guide not updated (two findings), dist tests that failed once a settings field was filled, Maths-on-Zoom part of item 14 dropped without a record) and 19 minor; all fixed or recorded (D-027). The CLS test now delays the fonts so the swap always follows the first paint.
- Task 11: review round 2 (visual, copy, code and coverage reviewers, each finding verified): 1 Important (dist tests and settings helpers threw on site.yaml as a CMS save leaves it, which would stop the deploy after an ordinary content edit) and 12 minor (/toan H1 split, cramped sticky pill at 360 px, sign-up link on the thank-you page, duplicate HSG roster, results tiles wording, link-list indent, IELTS card width, four copy fixes, shy-child question); all fixed except the /lien-he QR card width, kept by design (D-028).
- Task 11: review round 3 (visual, copy and code reviewers, each finding verified): 6 minor (FAQ questions and the results CTA splitting bound words, roster prize column too tight at 1280 px, results intros promising schools two IELTS results lack, English "Save" pill, the HSG page's results section and its link to every result lost in round 2); all fixed with tests (D-029).
Note: ruling R9 was never issued; the rulings run R1–R8 and R10–R13.
- Final review round 1 (security, deploy, frontend, content and spec reviewers, each finding verified): 9 Important (content links accepted javascript: URLs; the approval gate failed open if the environments were missing; a missing secret ended green and became the classifier's base; failure emails went to the pusher; desktop anchors and focus under the sticky header; AI names in the ledger and plan and commit authorship; consent placeholder files in a public repo; no UTM on beacon events) and 25 minor; all fixed or recorded (D-030). Not done: action SHA pins (SHAs not reachable from the session), an /api/event throttle (no new exposure beyond /api/lead), aria-current on teacher profiles. Commit authorship (23 commits authored as an assistant identity) needs a squash merge under the owner's identity; history was not rewritten on the shared branch.
