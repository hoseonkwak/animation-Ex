CREATE TABLE library_sessions (
  token_hash TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  expires INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX library_expiry ON library_sessions(expires);
CREATE TABLE library_items (
  owner TEXT NOT NULL,
  list TEXT NOT NULL CHECK(list IN ('saved','practiceLater')),
  slug TEXT NOT NULL REFERENCES animation_entries(slug) ON DELETE CASCADE,
  saved_at TEXT NOT NULL,
  PRIMARY KEY(owner, list, slug)
) WITHOUT ROWID;
