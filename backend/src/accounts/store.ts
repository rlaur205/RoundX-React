import type { RoundXAccount } from "../../../src/types/account";
import { AccountError } from "./firebase";
import { ACCOUNT_DELETION_FENCE_MS } from "./deletion-policy.mjs";

type Profile = Omit<RoundXAccount, "id"> & { emailKey: string | null };

async function subjectHash(uid: string) {
	const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid));
	return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

export async function saveAccount(db: D1Database, uid: string, profile: Profile): Promise<RoundXAccount> {
	const key = await subjectHash(uid);
	const now = Date.now();
	const [, result, deletion] = await db.batch<RoundXAccount>([
		db.prepare(`
			INSERT INTO users (id, firebase_uid, email_key, email, name, photo_url, created_at)
			SELECT ?, ?, ?, ?, ?, ?, ?
			WHERE NOT EXISTS (
				SELECT 1 FROM account_deletions WHERE subject_hash = ? AND (expires_at IS NULL OR expires_at > ?)
			)
			  AND NOT EXISTS (SELECT 1 FROM users WHERE email_key = ? AND firebase_uid <> ?)
			ON CONFLICT(firebase_uid) DO UPDATE SET
				email_key = excluded.email_key, email = excluded.email, name = excluded.name, photo_url = excluded.photo_url
			WHERE users.email_key IS NOT excluded.email_key OR users.email IS NOT excluded.email
				OR users.name IS NOT excluded.name OR users.photo_url IS NOT excluded.photo_url
		`).bind(crypto.randomUUID(), uid, profile.emailKey, profile.email, profile.name, profile.photoUrl, now,
			key, now, profile.emailKey, uid),
		db.prepare(`
			SELECT id, email, name, photo_url AS photoUrl FROM users
			WHERE firebase_uid = ? AND NOT EXISTS (
				SELECT 1 FROM users WHERE email_key = ? AND firebase_uid <> ?
			) AND NOT EXISTS (
				SELECT 1 FROM account_deletions WHERE subject_hash = ? AND (expires_at IS NULL OR expires_at > ?)
			)
		`).bind(uid, profile.emailKey, uid, key, now),
		db.prepare(`
			SELECT 1 FROM account_deletions WHERE subject_hash = ? AND (expires_at IS NULL OR expires_at > ?)
		`).bind(key, now),
	]);
	const account = result.results[0];
	if (account) return account;
	throw new AccountError(deletion.results.length ? "deletion_pending" : "email_conflict");
}

export async function removeAccount(db: D1Database, uid: string) {
	const now = Date.now();
	await db.batch([
		db.prepare(`
			INSERT INTO account_deletions (subject_hash, pending_uid, pending_since) VALUES (?, ?, ?)
			ON CONFLICT(subject_hash) DO UPDATE SET
				pending_uid = excluded.pending_uid, pending_since = excluded.pending_since, expires_at = NULL
			WHERE account_deletions.expires_at <= ?
				OR (account_deletions.expires_at IS NULL AND account_deletions.pending_uid IS NULL)
		`).bind(await subjectHash(uid), uid, now, now),
		db.prepare("DELETE FROM users WHERE firebase_uid = ?").bind(uid),
	]);
}

export async function completeAccountDeletion(db: D1Database, uid: string) {
	// Keep the fence beyond the lifetime of any Firebase token issued before deletion.
	const expiresAt = Date.now() + ACCOUNT_DELETION_FENCE_MS;
	await db.prepare(`
		UPDATE account_deletions SET expires_at = ?, pending_uid = NULL, pending_since = NULL
		WHERE subject_hash = ? AND expires_at IS NULL
	`)
		.bind(expiresAt, await subjectHash(uid)).run();
}

export async function accountDeletionCompleted(db: D1Database, uid: string) {
	return !!await db.prepare("SELECT 1 FROM account_deletions WHERE subject_hash = ? AND expires_at > ?")
		.bind(await subjectHash(uid), Date.now()).first();
}
