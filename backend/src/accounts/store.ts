import type { RoundXAccount } from "../../../src/types/account";
import { AccountError } from "./firebase";

type Profile = Omit<RoundXAccount, "id"> & { emailKey: string | null };

async function subjectHash(uid: string) {
	const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid));
	return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

export async function saveAccount(db: D1Database, uid: string, profile: Profile): Promise<RoundXAccount> {
	const key = await subjectHash(uid);
	const now = Date.now();
	const [result, deletion] = await db.batch<RoundXAccount>([
		db.prepare(`
			INSERT INTO users (id, firebase_uid, email_key, email, name, photo_url, created_at)
			SELECT ?, ?, ?, ?, ?, ?, ?
			WHERE NOT EXISTS (SELECT 1 FROM account_deletions WHERE subject_hash = ?)
			  AND NOT EXISTS (SELECT 1 FROM users WHERE email_key = ? AND firebase_uid <> ?)
			ON CONFLICT(firebase_uid) DO UPDATE SET
				email_key = excluded.email_key, email = excluded.email, name = excluded.name, photo_url = excluded.photo_url
			RETURNING id, email, name, photo_url AS photoUrl
		`).bind(crypto.randomUUID(), uid, profile.emailKey, profile.email, profile.name, profile.photoUrl, now,
			key, profile.emailKey, uid),
		db.prepare("SELECT 1 FROM account_deletions WHERE subject_hash = ?").bind(key),
		db.prepare("DELETE FROM account_deletions WHERE expires_at <= ?").bind(now),
	]);
	const account = result.results[0];
	if (account) return account;
	throw new AccountError(deletion.results.length ? "deletion_pending" : "email_conflict");
}

export async function removeAccount(db: D1Database, uid: string) {
	await db.batch([
		db.prepare(`
			INSERT INTO account_deletions (subject_hash) VALUES (?)
			ON CONFLICT(subject_hash) DO NOTHING
		`).bind(await subjectHash(uid)),
		db.prepare("DELETE FROM users WHERE firebase_uid = ?").bind(uid),
	]);
}

export async function completeAccountDeletion(db: D1Database, uid: string) {
	// Keep the fence beyond the lifetime of any Firebase token issued before deletion.
	const expiresAt = Date.now() + 2 * 60 * 60 * 1000;
	await db.prepare("UPDATE account_deletions SET expires_at = ? WHERE subject_hash = ?")
		.bind(expiresAt, await subjectHash(uid)).run();
}
