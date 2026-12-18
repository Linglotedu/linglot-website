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

- [ ] Environments `production`, `production-content` and `preview` exist with the rules above.
- [ ] `main` contains the cloud PR, and `local/launch-prep` is merged into it (docs only).
- [ ] The GitHub Actions deploy job is green: `verify`, D1 migrations applied remotely, then
      `wrangler deploy`.
- [ ] Cloudflare → Workers: `linglot-website` has custom domains `linglot.vn` and `www.linglot.vn`.
- [ ] The Worker secret `IP_SALT` is set (`wrangler secret put IP_SALT`, a long random string).
- [ ] Web Analytics is on for linglot.vn (cookieless).

## 2. The site answers

- [ ] `curl -sI https://linglot.vn` returns 200 with these headers:
  - `strict-transport-security` without `includeSubDomains`;
  - `content-security-policy`;
  - `x-content-type-options`;
  - `referrer-policy`;
  - no `set-cookie`.
- [ ] The same headers on a static page (`/lien-he`) and on `/en`.
- [ ] `https://www.linglot.vn/toan` returns 301 to `https://linglot.vn/toan`.
- [ ] `/sitemap-index.xml` and `/robots.txt` are served; robots disallows `/admin/`, `/staff/`, `/api/`.
- [ ] The 404 page shows for an unknown path, in Vietnamese.

## 3. Lead form, end to end

- [ ] Submit the form at `/lien-he` with a test name ("Kiểm tra – xoá") and the owner's own phone
      number. The thank-you page appears.
- [ ] An alert email arrives at the Linglot Gmail from `website@linglot.vn` within a minute.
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
