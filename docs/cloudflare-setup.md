# Cloudflare setup for linglot.vn: what exists

Updated 23 Dec 2026. These identifiers are not secrets. Secrets (API tokens, `IP_SALT`) never go
here.

| Item | Value | State |
|---|---|---|
| Account | Linglot Gmail account, ID `95ea9602c1565f60bba6d8c01564c3ff` | created by Tri |
| Zone | `linglot.vn`, Free plan, full DNS setup | **Active** since 19 Dec 2026 |
| Nameservers | `chuck.ns.cloudflare.com`, `sandra.ns.cloudflare.com` | set at P.A Việt Nam on 18 Dec 2026, old P.A servers removed |
| DNSSEC | pending in Cloudflare (DS `2371 13 2 DDBDB1AC8DD506A538EF403A46D74B0ED24990402616300C65BFA46649A703BB`); P.A sells DNSSEC as a paid add-on ("Gia hạn") | optional: if Tri renews P.A's DNSSEC service, enter that DS there; until then DNSSEC stays off and nothing breaks |
| Bot settings | search, AI training and agents all allowed; Bot Preference Sync on | chosen for visibility |
| D1 database | `linglot-leads`, ID `10b15f48-97ae-4a13-a379-3625feeeeb80`, Asia-Pacific | created, no tables yet; `wrangler d1 migrations apply linglot-leads --remote` creates them at first deploy |
| Zero Trust | Free plan (billing added by Tri), team `linglot`, team domain `https://linglot.cloudflareaccess.com`, sign-in by one-time PIN | active |
| Access policy | `Linglot staff` (reusable, Allow), ID `3553db86-c7aa-4a2f-93f9-7e39d7160722`, allows one address | set by Tri; add cô Hà's email when given. Opens both Access apps below |
| Access app | `Linglot staff leads`, destination `linglot.vn/staff` (covers every path below it), 24 h session, AUD `8edefde6ed001f84403849bb10417f151a4dc620e3ea406e1d98ced9722b827a` | created; set `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` in wrangler.jsonc to these |
| Access app | `Linglot dashboard`, destination `app.linglot.vn` (self-hosted), 24 h session | live since 23 Dec 2026; uses the same `Linglot staff` policy, so an email added there opens both `linglot.vn/staff` and the dashboard |
| Tunnel | `linglot-bot`; `cloudflared` runs beside the bot on its rented server | live; set up and maintained in the Linglot-Automated project (`docs/server.md` there) |
| Email Routing | on; `lienhe@linglot.vn` and `tuyensinh@linglot.vn` → the Linglot Gmail (verified); catch-all off; MX/SPF/DKIM records added and locked | active |
| DNS records | mail records; `app` (proxied CNAME to the tunnel `linglot-bot`) | the Worker custom domain creates `linglot.vn` and `www` at deploy |

## Still to do

2. Put `database_id` into `wrangler.jsonc` on `main`, once the cloud PR has merged.
3. Lead alerts: `ALERT_FROM` = `website@linglot.vn`, `ALERT_TO` = the Linglot Gmail (already a
   verified destination).
4. Zero Trust and the staff Access app are done (see the table), and so are the tunnel and the
   Access app for `app.linglot.vn`; see `docs/app-subdomain-plan.md`.
5. Done 18 Dec 2026: token `linglot-website-deploy` (Edit Cloudflare Workers + D1 Edit) stored by Tri
   as GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
7. Turn on Web Analytics for linglot.vn (cookieless; the CSP already allows it).
