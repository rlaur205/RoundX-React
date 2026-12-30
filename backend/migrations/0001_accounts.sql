CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  firebase_uid TEXT UNIQUE NOT NULL,
  email_key TEXT UNIQUE,
  email TEXT,
  name TEXT,
  photo_url TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE account_deletions (
  subject_hash TEXT PRIMARY KEY NOT NULL,
  expires_at INTEGER
);

CREATE INDEX account_deletions_expiry ON account_deletions (expires_at);
