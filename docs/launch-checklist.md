# linglot.vn launch checklist

The local session runs this checklist after the cloud PR merges into `main` and the first production
deploy succeeds. Tick each box and note the result. Anything that fails gets fixed before the site is
announced on Facebook or Zalo.

## 1. Deploy

Ruling on code-deploy approval (D-016): the gate stays, because it stops a CMS or agent edit from
shipping code unreviewed. Tri is not asked to approve each deploy. The local orchestrator session
reviews the waiting diff and approves the `production` deployment from Tri's `gh` login; it asks Tri
only when something in the diff looks wrong. Environments: `production` and `preview` with Tri as
required reviewer and self-review allowed; `production-content` with no reviewer.

- [x] Environments `production`, `production-content` and `preview` exist with the rules above.
- [x] `main` contains the cloud PR (squash merge, no `Co-authored-by:` lines).
- [x] The launch-prep docs are copied onto `main`, not merged (after the squash the branches share no
      history and a merge conflicts in 106 files):
      `git checkout origin/local/launch-prep -- docs/app-subdomain-plan.md docs/cloudflare-setup.md docs/design-critique.md docs/launch-checklist.md docs/results-sources.md`,
      then `git diff --cached --name-only` shows only `docs/`, so the push deploys as content.
- [x] The GitHub Actions deploy job is green: `verify`, D1 migrations applied remotely, then
      `wrangler deploy`.
- [x] Cloudflare → Workers: `linglot-website` has the custom domain `linglot.vn` only (D-015).
- [x] www: a proxied `AAAA www 100::` record and a Redirect Rule `www.linglot.vn/*` → 301
      `https://linglot.vn/${1}` (runbook step 3).
- [x] Security → WAF → Rate limiting (the one rule the Free plan includes): path starts with `/api/`,
      60 requests per 10 s per IP, block 10 s. High enough for parents on shared mobile IPs (D-016),
      low enough that one script cannot use up the free daily Worker and D1 quotas.
- [x] The Worker secret `IP_SALT` is set (`wrangler secret put IP_SALT`, a long random string).
- [x] Web Analytics is on for linglot.vn (cookieless).

## 2. The site answers

- [ ] `curl -sI https://linglot.vn` returns 200 with these headers:
  - `strict-transport-security` without `includeSubDomains`;
  - `content-security-policy`;
  - `x-content-type-options`;
  - `referrer-policy`;
  - no `set-cookie`.
- [ ] The same headers on a static page (`/lien-he`) and on `/en`.
- [x] `https://www.linglot.vn/toan` returns 301 to `https://linglot.vn/toan`.
- [ ] `/sitemap-index.xml` and `/robots.txt` are served; robots disallows `/admin/`, `/staff/`, `/api/`.
- [x] The 404 page shows for an unknown path, in Vietnamese.

## 3. Lead form, end to end

- [ ] Submit the form at `/lien-he` with a test name ("Kiểm tra – xoá") and the owner's own phone
      number. The thank-you page appears.
- [x] An alert email arrives at the Linglot Gmail from `website@linglot.vn` within a minute.
- [ ] `/staff/leads` asks for the email PIN. After the PIN, the test lead is listed.
- [ ] Mark the lead "closed". The CSV export opens in Excel with Vietnamese characters intact.
- [ ] Submit again with JavaScript off (a browser setting). It still lands on the thank-you page.
- [ ] Submit with a broken phone (`12345`). The error is in Vietnamese and the name is kept.
- [ ] Delete the test leads, or leave them closed.

## 4. Real phones

Test each row on a real phone, on mobile data, not Wi-Fi:

| Browser | Home loads < 3 s | Zalo button opens chat | Call button dials | Form submits | Language link | Share preview |
|---|---|---|---|---|---|---|
| Android Chrome | | | | | | n/a |
| Facebook in-app browser (open a link from a post) | | | | | | |
| Zalo in-app browser (send the link in a Zalo chat) | | | | | | |
| iPhone Safari | | | | | | n/a |
| Messenger in-app browser | | | | | | |

- [ ] In the Facebook browser the third sticky button is Messenger, and it opens the Linglot chat.
- [ ] The Facebook link preview shows the blue share card with the Vietnamese title. Refresh it with the
      Sharing Debugger if an old preview is cached.
- [ ] The Zalo link preview shows the share card.
- [ ] On the thank-you page, "Lưu số Linglot" in the Facebook and Zalo browsers: does it add the
      contact, save a file, or do nothing? If it does nothing, record it; the number is also printed
      in the sentence above and on the call button.

## 5. Vietnamese networks

From each network, open `https://linglot.vn/cdn-cgi/trace` and note `colo=` and the load time of the
home page:

| Network | colo | Home load | OK |
|---|---|---|---|
| VNPT (home fibre or Vinaphone 4G) | | | |
| Viettel (home fibre or 4G) | | | |
| FPT (home fibre) | | | |
| Mobifone 4G | | | |

If VNPT fails to load, check `GET /zones/:id/settings/ech`. If it is editable, turn ECH off. If not,
see spec §11.5 plan B.

## 6. Search and sharing

- [ ] Google Search Console: add the `linglot.vn` domain property (DNS TXT record in Cloudflare) and
      submit the sitemap.
- [ ] Check that "Generative AI features" stays allowed in Search Console.
- [ ] Facebook page: set the website to `https://linglot.vn` and the page button to "Send message" or
      "Learn more".
- [ ] Zalo: put `https://linglot.vn` in the Zalo profile or OA description.

## 7. Content check (cô Hà or Tri)

- [ ] Every number on the home page matches the Facebook posts (year included).
- [ ] Phones and the Zalo number are right, and the Zalo number can be found by strangers.
- [ ] Teacher profiles shown are approved by each teacher (teachers stay hidden until their details
      arrive).
- [ ] The privacy and legal pages show the company's legal name, tax code and address once supplied.

## 8. After launch

- [ ] One week in: check `/staff/leads` daily, plus Cloudflare Web Analytics and Search Console.
- [ ] One month in: lead → enrolment count, and the "biết Linglot qua đâu" (how they heard of us)
      answers.
- [ ] Weekly D1 export (`wrangler d1 export linglot-leads --remote --output leads-YYYY-MM-DD.sql`) to
      a private folder, never to the repo.

## Launch log, 19/12/2026

- PR #1 squash-merged as `3dc6905` after a six-dimension pre-merge review (fixes in `f1646df`).
- The first Deploy run failed once at "You need a workers.dev subdomain" (code 10063). Opening Workers &
  Pages in the dashboard created it, and the re-run went green. Approved from the local session.
- www: proxied `A www 192.0.2.1` (the new DNS editor would not switch the type to AAAA; same effect)
  plus the Redirect Rule "Redirect from WWW to root", query string kept. Always Use HTTPS on.
- Rate limiting rule "API flood guard": `/api/` paths, 60 requests per 10 s per IP, block 10 s.
- `IP_SALT` added in the dashboard as an encrypted secret (random 32 bytes, kept nowhere else).
- Repository variables: `UPTIME_CHECK=on`, `ALERT_ASSIGNEE=thaitri2005`.
- The Cloudflare keys are still repository secrets. Moving them into the three environments needs Tri
  to paste the token again, and matters once anyone besides Tri has write access.
- Test lead "Kiểm tra – xoá" (0912 345 678) sent through `/api/lead`: 303 to `/cam-on`, alert email in
  the Linglot Gmail within a minute. Still for Tri: sign in to `/staff/leads` with the PIN, close or
  delete that lead, and open a CSV export in Excel.
