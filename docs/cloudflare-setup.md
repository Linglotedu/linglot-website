# Cloudflare setup for linglot.vn: what exists

Updated 25 Dec 2026. These identifiers are not secrets. Secrets (API tokens, `IP_SALT`) never go
here.

| Item | Value | State |
|---|---|---|
| Account | Linglot Gmail account, ID `95ea9602c1565f60bba6d8c01564c3ff` | created by Tri |
| Zone | `linglot.vn`, Free plan, full DNS setup | **Active** since 19 Dec 2026 |
| Nameservers | `chuck.ns.cloudflare.com`, `sandra.ns.cloudflare.com` | set at P.A Việt Nam on 18 Dec 2026, old P.A servers removed |
| DNSSEC | pending in Cloudflare (DS `2371 13 2 DDBDB1AC8DD506A538EF403A46D74B0ED24990402616300C65BFA46649A703BB`); P.A sells DNSSEC as a paid add-on ("Gia hạn") | optional: if Tri renews P.A's DNSSEC service, enter that DS there; until then DNSSEC stays off and nothing breaks |
| AI crawler policies | Search **Allow**, Training **Disallow**, Agents **Block**, the four personal agents **Block**; Bot Preference Sync **on** | set 25 Dec 2026 (D-059); read "Crawlers" below before changing Training |
| Custom rule | `Refuse AI crawlers and scrapers`, action Block | active since 25 Dec 2026; its text is under "Crawlers" |
| Custom rule | `Form only from browsers on our own pages`, action Block | active since 25 Dec 2026; its text is under "Floods and attacks" |
| Custom rules for an emergency | `Under attack 1: form from Vietnam only` (Block) and `Under attack 2: check every visitor` (Managed Challenge) | **Disabled**, to be switched on during an attack (`docs/huong-dan/khi-bi-tan-cong.md`). The Free plan has five custom rules; these are the third and the fourth |
| Rate limiting rule | `API flood guard`: paths starting `/api/`, more than 40 requests in 10 s from one address → blocked for 10 s | active since 19 Dec 2026, at 60 until 25 Dec 2026; the Free plan has one such rule |
| Emails about attacks | notification `HTTP DDoS Attack Alert`, to the account's own address | on since 25 Dec 2026; the Free plan offers none about usage, but Cloudflare writes by itself when the database's daily limit is reached |
| Certificate Transparency Monitoring | on, to the account's own address | on since 25 Dec 2026: an email when someone obtains a certificate for the domain elsewhere. Cloudflare leaves its own renewals out |
| Worker addresses | `linglot.vn` only; the Worker's two `workers.dev` switches (Workers → linglot-website → Domains) are both **off** | off since 25 Dec 2026, and `wrangler.jsonc` keeps them off at every deploy; none of the rules, limits and sign-ins on this page cover a `workers.dev` address (D-061) |
| Minimum TLS version | 1.2, for the whole zone (`app.linglot.vn` too) | set 25 Dec 2026; no browser of the last ten years needs less |
| Bot Fight Mode, AI Labyrinth | off | keep off: the first cannot leave `app.linglot.vn` out, the second adds pages of machine-written text to the site |
| D1 database | `linglot-leads`, ID `10b15f48-97ae-4a13-a379-3625feeeeb80`, Asia-Pacific | live; each deploy applies new migrations |
| Zero Trust | Free plan (billing added by Tri), team `linglot`, team domain `https://linglot.cloudflareaccess.com`, sign-in by one-time PIN | active |
| Access policy | `Linglot staff` (reusable, Allow), ID `3553db86-c7aa-4a2f-93f9-7e39d7160722`, allows one address | set by Tri; add cô Hà's email when given. Opens both Access apps below |
| Access app | `Linglot staff leads`, destination `linglot.vn/staff` (covers every path below it), 24 h session, AUD `8edefde6ed001f84403849bb10417f151a4dc620e3ea406e1d98ced9722b827a` | live; `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` in `wrangler.jsonc` match |
| Access app | `Linglot dashboard`, destination `app.linglot.vn` (self-hosted), 24 h session | live since 23 Dec 2026; uses the same `Linglot staff` policy, so an email added there opens both `linglot.vn/staff` and the dashboard |
| Tunnel | `linglot-bot`; `cloudflared` runs beside the bot on its rented server | live; set up and maintained in the Linglot-Automated project (`docs/server.md` there) |
| Email Routing | on; `lienhe@linglot.vn` and `tuyensinh@linglot.vn` → the Linglot Gmail (verified); catch-all off; MX/SPF/DKIM records added and locked | active |
| DNS records | mail records; `app` (proxied CNAME to the tunnel `linglot-bot`) | the Worker custom domain creates `linglot.vn`; `www` is a proxied record with a redirect rule |
| Faked mail (DMARC) | TXT `_dmarc`: `v=DMARC1; p=quarantine` | set 25 Dec 2026: mail that only pretends to come from `@linglot.vn` goes to spam. The site's own alerts pass, because Cloudflare signs them as linglot.vn. Before anyone sends as `@linglot.vn` from Gmail or another service, add that service's DKIM record, or its mail goes to spam too |

## Notes

- Lead alerts go from `website@linglot.vn` to the Linglot Gmail (`ALERT_FROM`, `ALERT_TO` in
  `wrangler.jsonc`). A new recipient must first be verified in Cloudflare Email Routing.
- Deploys use the token `linglot-website-deploy` (Edit Cloudflare Workers + D1 Edit), stored by Tri as
  the GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- Web Analytics is on for linglot.vn (cookieless).

## Floods and attacks (D-061)

The limits for a day are in the Worker (`worker/lead.ts`, `worker/event.ts`). These rules stand in front of
it, in Security → Security rules. They run in this order, before the rate limit, and a request that is
refused does not count towards the Worker's 100,000 requests a day.

`Form only from browsers on our own pages` refuses a POST to `/api/` whose user agent is not a browser's, and a
request that another website's page makes in the background. It lets through old browsers, which send no
`Sec-Fetch` headers, and a visitor coming back from GitHub's sign-in:

```
(http.host eq "linglot.vn" and starts_with(http.request.uri.path, "/api/") and ((http.request.method eq "POST" and not http.user_agent contains "Mozilla/" and not http.user_agent contains "Opera/" and not http.user_agent contains "UCWEB") or (any(http.request.headers["sec-fetch-site"][*] eq "cross-site") and not any(http.request.headers["sec-fetch-dest"][*] eq "document"))))
```

`Under attack 1: form from Vietnam only`:

```
(http.host eq "linglot.vn" and starts_with(http.request.uri.path, "/api/") and ip.src.country ne "VN")
```

`Under attack 2: check every visitor`:

```
(http.host eq "linglot.vn" and not cf.client.bot)
```

All of them leave `app.linglot.vn` alone. The rate limit cannot name a host on the Free plan, so it counts
`/api/` there too, which the pages of `app.linglot.vn` do not use. To check after a change (403, 400 and 303):

```bash
curl -s -o /dev/null -w "script %{http_code}\n" -d "" https://linglot.vn/api/lead
curl -s -o /dev/null -w "browser %{http_code}\n" -A Mozilla/5.0 -d "" https://linglot.vn/api/lead
curl -s -o /dev/null -w "opened %{http_code}\n" https://linglot.vn/api/lead
```

## Crawlers (D-059)

Search engines and link previews may read the site. Crawlers that collect it for AI training, AI
search or AI assistants may not. Three layers say so:

1. `public/robots.txt` asks. While Bot Preference Sync is on, Cloudflare puts its own block above our
   file; crawlers merge the two.
2. The AI crawler policies (Security → Settings → Bot traffic) refuse the crawlers Cloudflare verifies.
3. The custom rule (Security → Security rules) refuses the names below, whoever sends them, on
   `linglot.vn` and `www.linglot.vn` only. `/robots.txt` stays readable, so they can see why.

**Training must stay on Disallow, never Block.** Cloudflare counts Googlebot and BingBot as crawlers with
a mixed purpose, and Block refuses those too: the site would drop out of Google and Bing. After any
change there, open AI Crawl Control → Security: Googlebot, BingBot and Applebot must not be blocked.
A test from a computer cannot show this, because Cloudflare treats a request that only calls itself
Googlebot differently from the real one.

The rule (`tests/unit/crawlers.test.ts` checks that it names the same crawlers as `robots.txt` and that
no phone, search engine or link preview matches it):

```
(http.host in {"linglot.vn" "www.linglot.vn"} and http.request.uri.path ne "/robots.txt" and (http.user_agent wildcard "*gptbot*" or http.user_agent wildcard "*claudebot*" or http.user_agent wildcard "*claude-web*" or http.user_agent wildcard "*anthropic-ai*" or http.user_agent wildcard "*ccbot*" or http.user_agent wildcard "*bytespider*" or http.user_agent wildcard "*tiktokspider*" or http.user_agent wildcard "*amazonbot*" or http.user_agent wildcard "*diffbot*" or http.user_agent wildcard "*cohere-*" or http.user_agent wildcard "*googleother*" or http.user_agent wildcard "*google-cloudvertexbot*" or http.user_agent wildcard "*google-agent*" or http.user_agent wildcard "*googleagent*" or http.user_agent wildcard "*google-notebooklm*" or http.user_agent wildcard "*google-gemininotebook*" or http.user_agent wildcard "*gemini-deep-research*" or http.user_agent wildcard "*meta-externalagent*" or http.user_agent wildcard "*meta-externalfetcher*" or http.user_agent wildcard "*meta-webindexer*" or http.user_agent wildcard "*facebookbot*" or http.user_agent wildcard "*oai-searchbot*" or http.user_agent wildcard "*chatgpt-user*" or http.user_agent wildcard "*perplexitybot*" or http.user_agent wildcard "*perplexity-user*" or http.user_agent wildcard "*claude-searchbot*" or http.user_agent wildcard "*claude-user*" or http.user_agent wildcard "*amzn-searchbot*" or http.user_agent wildcard "*amzn-user*" or http.user_agent wildcard "*duckassistbot*" or http.user_agent wildcard "*mistralai*" or http.user_agent wildcard "*deepseekbot*" or http.user_agent wildcard "*ai2bot*" or http.user_agent wildcard "*grokbot*" or http.user_agent wildcard "*xai-grok*" or http.user_agent wildcard "*kimibot*" or http.user_agent wildcard "*kimi-user*" or http.user_agent wildcard "*kimi-searchbot*" or http.user_agent wildcard "*azureai-searchbot*" or http.user_agent wildcard "*youbot*" or http.user_agent wildcard "*exabot*" or http.user_agent wildcard "*exasearchbot*" or http.user_agent wildcard "*tavilybot*" or http.user_agent wildcard "*linkupbot*" or http.user_agent wildcard "*andibot*" or http.user_agent wildcard "*phindbot*" or http.user_agent wildcard "*iaskbot*" or http.user_agent wildcard "*manus-user*" or http.user_agent wildcard "*novaact*" or http.user_agent wildcard "*firecrawl*" or http.user_agent wildcard "*crawl4ai*" or http.user_agent wildcard "*img2dataset*" or http.user_agent wildcard "*laion*" or http.user_agent wildcard "*imagesiftbot*" or http.user_agent wildcard "*omgili*" or http.user_agent wildcard "*webzio*" or http.user_agent wildcard "*pangubot*" or http.user_agent wildcard "*timpibot*" or http.user_agent wildcard "*velenpublicwebcrawler*" or http.user_agent wildcard "*kangaroo*" or http.user_agent wildcard "*sbintuitionsbot*" or http.user_agent wildcard "*scrapy*"))
```

To let one in again, take its name out of the rule and out of `public/robots.txt`. `facebookexternalhit`
(link previews on Facebook and Messenger), Zalo and Telegram must never be added.

What this does not stop: a scraper that hides who it is, and Google's own AI summaries, which come with
being in Google Search. Students' names are marked `data-nosnippet`, so Google leaves them out of both
its snippets and its summaries. The public GitHub repository is not covered.

To check after a change (403 for the first, 200 for the others):

```bash
for a in GPTBot Googlebot facebookexternalhit/1.1 Mozilla/5.0; do curl -s -o /dev/null -w "$a %{http_code}\n" -A "$a" https://linglot.vn/; done
```
