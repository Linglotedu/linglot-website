-- Leads from the form (spec §11.3). Phone is stored normalised (0xxxxxxxxx). No raw IP anywhere.
CREATE TABLE leads (
  id TEXT PRIMARY KEY,                      -- uuid
  created_at INTEGER NOT NULL,              -- ms since epoch
  parent_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  grade INTEGER NOT NULL CHECK (grade BETWEEN 6 AND 12),
  subjects TEXT NOT NULL DEFAULT '',        -- comma list: english,ielts,maths,unsure
  note TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL CHECK (lang IN ('vi', 'en')),
  page TEXT NOT NULL DEFAULT '',            -- form location (e.g. home, contact)
  page_path TEXT,                           -- path the form was sent from (same-origin Referer), part of the consent record
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  in_app INTEGER NOT NULL DEFAULT 0,        -- 1 = Facebook or Zalo in-app browser
  suspect INTEGER NOT NULL DEFAULT 0,       -- 1 = honeypot, too fast, or IP rate; never rejected
  consent_contact INTEGER NOT NULL,
  consent_news INTEGER NOT NULL DEFAULT 0,
  consent_text_version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'enrolled', 'closed')),
  handled_by TEXT,
  source_heard TEXT,                        -- "Anh/chị biết Linglot qua đâu?" (spec §8.5)
  updated_at INTEGER NOT NULL
);
CREATE INDEX leads_phone_created ON leads (phone, created_at);
CREATE INDEX leads_status_created ON leads (status, created_at);

-- First-party beacon events (spec §8.5). No IP, no user agent, no identifiers.
CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  created_at INTEGER NOT NULL,
  name TEXT NOT NULL,
  page TEXT,
  lang TEXT,
  channel TEXT,
  location TEXT,
  in_app INTEGER NOT NULL DEFAULT 0,
  utm_source TEXT
);
CREATE INDEX events_created ON events (created_at);

-- Lead posts per hashed IP, for the "more than 5 in 10 minutes" spam signal.
-- ip_hash = SHA-256(ip + IP_SALT); rows older than a day are deleted by the daily cron.
CREATE TABLE rate (
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX rate_ip_created ON rate (ip_hash, created_at);
