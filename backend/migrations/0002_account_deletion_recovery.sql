ALTER TABLE account_deletions ADD COLUMN pending_uid TEXT;
ALTER TABLE account_deletions ADD COLUMN pending_since INTEGER;

CREATE INDEX account_deletions_pending
ON account_deletions (subject_hash)
WHERE expires_at IS NULL AND pending_uid IS NOT NULL;
