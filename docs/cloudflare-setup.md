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
| DNS records | none yet | the Worker custom domain creates `linglot.vn` and `www` at deploy |

## Still to do

1. Wait until the zone shows **Active** (1–24 h; VNNIC publishes .vn changes in batches).
2. Put `database_id` into `wrangler.jsonc` on `main`, once the cloud PR has merged.
3. Email Routing: forward `lienhe@` and `tuyensinh@linglot.vn` to the Linglot Gmail, and verify
   that Gmail as a destination. `ALERT_FROM` = `website@linglot.vn`, `ALERT_TO` = the Linglot Gmail.
4. **Tri:** activate Zero Trust Free ($0, but Cloudflare asks for a card or PayPal and a billing
   address). Then: Zero Trust team, plus Access apps for `linglot.vn/staff/*` and later `app.linglot.vn`. See
   `docs/app-subdomain-plan.md`.
5. **Tri:** create the deploy API token and store it as a GitHub secret himself (it never passes
   through chat).
6. Turn on DNSSEC in Cloudflare and add its DS record at P.A.
7. Turn on Web Analytics for linglot.vn (cookieless; the CSP already allows it).
