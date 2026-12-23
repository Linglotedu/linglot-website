# app.linglot.vn: the Linglot Assistant dashboard on the domain

Planned 18 Dec 2026 · Status: **live since 23 Dec 2026** · Applies to: the Linglot-Automated project
and the Cloudflare account that hosts linglot.vn.

## What exists now (23 Dec 2026)

| Address | What it is | Who can open it |
|---|---|---|
| `linglot.vn` | the website (Worker `linglot-website`) | everyone |
| `linglot.vn/staff` | the lead list, same Worker | Access app "Linglot staff leads" |
| `app.linglot.vn` | the bot's dashboard | Access app "Linglot dashboard", then the dashboard's own password |

- The bot and its dashboard run all day in Docker on a **rented Linux server in Vietnam**. Tri's laptop
  is only a development computer now.
- `app.linglot.vn` is a proxied CNAME to the Cloudflare Tunnel `linglot-bot`. `cloudflared` runs beside
  the bot on the server and passes requests to the dashboard. The server has no public web port: the
  tunnel is the only way in.
- Sign-in: a one-time code by email (24-hour session), then the dashboard's own password.
- Both Access apps use the same reusable policy, "Linglot staff". **Adding or removing someone there
  changes both** `linglot.vn/staff` and `app.linglot.vn`. To give someone only one, make a separate policy.
- Server setup and tunnel steps:
  [docs/server.md in Linglot-Automated](https://github.com/Linglotedu/Linglot-Automated/blob/main/docs/server.md).
  This repository is public: never write the server's address, its SSH port or the tunnel token here.

Not done:

- The `X-Robots-Tag: noindex` rule (Design, point 4). Visitors without access only get the sign-in
  redirect.
- Cô Hà's email is not in the policy yet.

The rest of this page is the original plan, kept for its reasons. Where it speaks of the bot PC, the
Windows service or moving to cô Hà's PC, the section above replaces it.

## What exists today

- The Linglot Assistant admin page listens on `http://127.0.0.1:47800`, and only there.
  - The port is `adminPort`, default 47800, set in `data/config/machine.yaml`.
  - Every request needs the admin token, which lives in `data/config/admin-token`.
  - `hostAllowed()` accepts only `127.0.0.1:<port>` and `localhost:<port>` as the Host header.
- Its cookies are `lgl_admin` (HttpOnly) and `lgl_csrf`. Both are `SameSite=Strict` and `Path=/`,
  with no `Domain` attribute and no `Secure` flag.
- The bot runs on Tri's PC for now and will move to cô Hà's PC later. Both are home Windows machines,
  probably behind carrier NAT, with no open ports.

## Design

The website keeps `linglot.vn`. The panel gets its own host, **`app.linglot.vn`**. It never sits
under a path of the website, because its root-relative URLs and `Path=/` cookies would clash.

```
Phone or laptop ── https://app.linglot.vn ──> Cloudflare Access (sign-in by emailed PIN)
                                                  │ allowed staff only
                                                  ▼
                                   Cloudflare Tunnel (outbound from the bot PC, no open ports)
                                                  │
                                   cloudflared Windows service on the bot PC
                                                  │ Host rewritten to 127.0.0.1:47800
                                                  ▼
                                   Linglot Assistant admin page (unchanged code)
```

1. **Tunnel.** `cloudflared` runs as a Windows service on the bot PC. The tunnel is named
   `linglot-bot`, with one ingress rule:
   ```yaml
   ingress:
     - hostname: app.linglot.vn
       service: http://127.0.0.1:47800
       originRequest:
         httpHostHeader: 127.0.0.1:47800   # the panel's Host check passes with no code change
         access:
           required: true                  # cloudflared itself rejects requests without a valid Access token
           teamName: <team>                # the Zero Trust team name
           audTag: [<AUD of the Access app>]
     - service: http_status:404
   ```
   The tunnel connects outbound, so nothing on the home router changes.
2. **Access.** A Zero Trust "self-hosted application" for `app.linglot.vn` (the free plan covers up
   to 50 users).
   - Policy: allow only named emails (Tri, cô Hà).
   - Sign-in method: **one-time PIN by email**. Google sign-in is blocked inside Zalo's in-app
     browser, which is where staff often tap links.
   - Session length: 24 h.
3. **The panel's own token stays** as a second lock. Everyone shares that one token, so per-person
   identity comes from Access. Rotate the token when someone leaves.
4. **Search engines.** The panel is never linked from the website. Add `X-Robots-Tag: noindex` to the
   panel's responses through a Cloudflare Transform Rule on `app.linglot.vn`, so the panel code needs
   no change.
5. **Staff lead list.** The website's `/staff/leads` (plan Task 7) uses the same Access team, with
   its own app on `linglot.vn/staff/*` and the same staff emails. One sign-in method covers both.

## Small changes in Linglot-Automated, later

These are optional, and none of them is needed on the first day.

- Add `Secure` to the `lgl_admin` and `lgl_csrf` cookies when the request arrived over HTTPS (header
  `X-Forwarded-Proto: https`, or `Cf-Visitor`). This is safe because the browser only ever sees
  `https://app.linglot.vn`.
- Show the signed-in Access email (header `Cf-Access-Authenticated-User-Email`) in the panel's audit
  trail next to "who changed this setting".
- Add a "Truy cập từ xa" (remote access) line to the panel's Trạng thái page, showing whether the
  `cloudflared` service is running.

## Order of work

1. Linglot.vn's DNS is on Cloudflare: the zone is active and the nameservers have been changed at
   P.A.
2. Install `cloudflared` on the bot PC. Get it from the official Cloudflare download or with `winget
   install Cloudflare.cloudflared`, and check the publisher signature.
3. `cloudflared tunnel login`, `cloudflared tunnel create linglot-bot`, and write
   `%USERPROFILE%\.cloudflared\config.yml` with the ingress above.
4. `cloudflared tunnel route dns linglot-bot app.linglot.vn`. This creates the only public record
   for `app`, and only at this step.
5. Create the Access application and policy, then copy the AUD tag into `config.yml`.
6. `cloudflared service install`, then restart the service.
7. Test from a phone on 4G, not on the home Wi-Fi:
   - `https://app.linglot.vn` asks for the email PIN;
   - after the PIN, the panel asks for its token;
   - a non-staff email gets no PIN.
8. When the bot moves to cô Hà's PC, repeat steps 2, 3 and 6 there, using the same tunnel
   credentials file moved with the backup, or a new tunnel. Then stop the service on Tri's PC.

## Risks

- **Home PC uptime.** When the PC is off, `app.linglot.vn` shows a Cloudflare error page. The bot is
  down then anyway, and the panel's own backup alert channel already covers that.
- **Access misconfigured, for example "Everyone" allowed.** `access.required: true` in cloudflared
  still rejects requests without an Access token for this app's AUD, and the panel token remains as
  a second lock.
- **The tunnel credentials file** (`%USERPROFILE%\.cloudflared\*.json`) is a secret. It never goes in
  either repo or a support bundle.
