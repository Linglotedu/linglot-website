# Cloudflare setup for linglot.vn: what exists

Updated 18 Dec 2026. These identifiers are not secrets. Secrets (API tokens, `IP_SALT`) never go
here.

| Item | Value | State |
|---|---|---|
| Account | Linglot Gmail account, ID `95ea9602c1565f60bba6d8c01564c3ff` | created by Tri |
| Zone | `linglot.vn`, Free plan, full DNS setup | added, waiting for the nameservers |
| Nameservers | `chuck.ns.cloudflare.com`, `sandra.ns.cloudflare.com` | set at P.A Việt Nam on 18 Dec 2026, old P.A servers removed |
| DNSSEC | off at P.A (no DS record) | turn on in Cloudflare after the zone is active, then add the DS at P.A |
| Bot settings | search, AI training and agents all allowed; Bot Preference Sync on | chosen for visibility |
| D1 database | `linglot-leads`, ID `10b15f48-97ae-4a13-a379-3625feeeeb80`, Asia-Pacific | created, no tables yet; `wrangler d1 migrations apply linglot-leads --remote` creates them at first deploy |
| Zero Trust | Free plan (billing added by Tri), team `linglot`, team domain `https://linglot.cloudflareaccess.com`, sign-in by one-time PIN | active |
| Access policy | `Linglot staff` (reusable, Allow), ID `3553db86-c7aa-4a2f-93f9-7e39d7160722`, emails: the Linglot Gmail | add cô Hà's and Tri's own emails when given |
| Access app | `Linglot staff leads`, destination `linglot.vn/staff` (covers every path below it), 24 h session, AUD `8edefde6ed001f84403849bb10417f151a4dc620e3ea406e1d98ced9722b827a` | created; set `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` in wrangler.jsonc to these |
| DNS records | none yet | the Worker custom domain creates `linglot.vn` and `www` at deploy |

## Still to do

1. Wait until the zone shows **Active** (1–24 h; VNNIC publishes .vn changes in batches).
2. Put `database_id` into `wrangler.jsonc` on `main`, once the cloud PR has merged.
3. Email Routing: forward `lienhe@` and `tuyensinh@linglot.vn` to the Linglot Gmail, and verify
   that Gmail as a destination. `ALERT_FROM` = `website@linglot.vn`, `ALERT_TO` = the Linglot Gmail.
4. Zero Trust and the staff Access app are done (see the table). `app.linglot.vn` gets its own Access app
   when the tunnel is built; see `docs/app-subdomain-plan.md`.
5. **Tri:** create the deploy API token and store it as a GitHub secret himself (it never passes
   through chat).
6. Turn on DNSSEC in Cloudflare and add its DS record at P.A.
7. Turn on Web Analytics for linglot.vn (cookieless; the CSP already allows it).
