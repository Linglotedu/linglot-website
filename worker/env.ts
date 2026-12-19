/** Bindings and variables of the linglot-website Worker (wrangler.jsonc). */
export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  /** Email Routing send binding; absent in some local runs. */
  MAIL?: SendEmail;
  /** Lead alert recipient and sender; empty = no email. */
  ALERT_TO: string;
  ALERT_FROM: string;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  /** Secret salt for hashing IPs. Without it no IP-based signal is recorded. */
  IP_SALT?: string;
  TELEGRAM_TOKEN?: string;
  TELEGRAM_CHAT?: string;
  /** Client ID of the Linglotedu OAuth App "Linglot website editor" (CMS sign-in); empty = off. */
  GITHUB_CLIENT_ID: string;
  /** Its client secret, a Worker secret. Without it /api/cms-auth/* answers 503. */
  GITHUB_CLIENT_SECRET?: string;
}
