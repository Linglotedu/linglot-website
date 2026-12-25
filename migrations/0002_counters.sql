-- How often something happened in one day (D-061, worker/counters.ts): forms from one address, enquiries
-- stored, alert emails sent, clicks kept.
-- `day` is the number of days since 1970-01-01 in UTC, so a day starts at 07:00 in Vietnam; the daily job deletes
-- the days before. For an address, `key` is 'ip:' and SHA-256(ip + IP_SALT), never the address itself.
-- It replaces `rate`, one row per form, which the Worker no longer writes. `rate` stays for now because the
-- version before this one needs it, should a deploy have to be rolled back.
CREATE TABLE counters (
  day INTEGER NOT NULL,
  key TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, key)
) WITHOUT ROWID;
