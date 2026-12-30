import { reset } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import worker from "../src/index";
import migration from "../migrations/0001_accounts.sql?raw";

const project = "roundx-d330b";
const issuer = `https://securetoken.google.com/${project}`;
const keyPair = await generateKeyPair("RS256", { extractable: true });
const jwk = { ...await exportJWK(keyPair.publicKey), kid: "firebase-test", alg: "RS256" };
const wrongKeyPair = await generateKeyPair("RS256");
const db = () => env.ACCOUNTS_DB!;
const now = () => Math.floor(Date.now() / 1000);

type StubUser = {
	localId: string;
	email: string;
	emailVerified: boolean;
	displayName: string;
	photoUrl: string;
	validSince?: string;
	disabled?: boolean;
};
const users = new Map<string, StubUser | null>();
let failFirebaseDelete = false;

async function token(uid = "firebase-alice", options?: {
	provider?: string; authTime?: number; expiration?: number; issuedAt?: number; aud?: string; iss?: string; wrongKey?: boolean;
}) {
	const issuedAt = options?.issuedAt ?? now() - 1;
	const jwt = await new SignJWT({
		auth_time: options?.authTime ?? issuedAt,
		firebase: { sign_in_provider: options?.provider ?? "google.com" },
	})
		.setProtectedHeader({ alg: "RS256", kid: jwk.kid })
		.setIssuer(options?.iss ?? issuer)
		.setAudience(options?.aud ?? project)
		.setSubject(uid)
		.setIssuedAt(issuedAt)
		.setExpirationTime(options?.expiration ?? issuedAt + 3600)
		.sign(options?.wrongKey ? wrongKeyPair.privateKey : keyPair.privateKey);
	users.set(jwt, profile(uid));
	return jwt;
}

function profile(uid: string): StubUser {
	return {
		localId: uid, email: "alice@example.test", emailVerified: true,
		displayName: "Alice", photoUrl: "https://example.test/photo.png",
	};
}

function request(method: string, jwt?: string, path = "/v1/account") {
	return worker.fetch(new Request(`https://roundx.test${path}`, {
		method, headers: jwt ? { Authorization: `Bearer ${jwt}` } : {},
	}), env);
}

function firebaseError(message: string, status = 400) {
	return Response.json({ error: { message } }, { status });
}

beforeEach(async () => {
	users.clear();
	failFirebaseDelete = false;
	const statements = migration.split(";").map((statement) => statement.trim()).filter(Boolean);
	await db().batch(statements.map((statement) => db().prepare(statement)));
	vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
		const request = new Request(input, init);
		const url = new URL(request.url);
		if (url.hostname === "www.googleapis.com") {
			expect(url.pathname).toBe("/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
			return Response.json({ keys: [jwk] });
		}
		expect(url.hostname).toBe("identitytoolkit.googleapis.com");
		expect(url.searchParams.get("key")).toBe("firebase-test-key");
		const { idToken } = await request.json() as { idToken: string };
		const user = users.get(idToken);
		if (!user) return firebaseError("USER_NOT_FOUND");
		if (url.pathname === "/v1/accounts:lookup") return Response.json({ users: [user] });
		expect(url.pathname).toBe("/v1/accounts:delete");
		if (failFirebaseDelete) return firebaseError("INTERNAL_ERROR", 500);
		for (const [jwt, entry] of users) {
			if (entry?.localId === user.localId) users.set(jwt, null);
		}
		return Response.json({});
	}));
});

afterEach(async () => {
	vi.unstubAllGlobals();
	await reset();
});

describe("RoundX accounts", () => {
	it("provides a private account route and isolates the local environment from Cito", async () => {
		expect((await request("GET", undefined, "/health")).status).toBe(200);
		expect((await request("GET", undefined, "/v1/home")).status).toBe(404);
		expect((await request("GET")).headers.get("Allow")).toBe("PUT, DELETE");
		expect((await request("PUT")).status).toBe(401);
		expect(fetch).not.toHaveBeenCalled();
	});

	it("rejects untrusted, expired, future, and revoked Firebase sessions", async () => {
		const invalid = [
			await token("alice", { aud: "another-firebase-project" }),
			await token("alice", { iss: "https://accounts.google.com" }),
			await token("alice", { expiration: now() - 30 }),
			await token("alice", { issuedAt: now() + 300 }),
			await token("alice", { wrongKey: true }),
			await token("alice", { authTime: now() - 240 }),
		];
		const revoked = invalid.at(-1)!;
		users.set(revoked, { ...profile("alice"), validSince: String(now() - 100) });
		for (const jwt of invalid) expect((await request("PUT", jwt)).status).toBe(401);
		expect((await request("DELETE", revoked)).status).toBe(401);
		expect(await db().prepare("SELECT count(*) AS count FROM users").first("count")).toBe(0);
		expect(await db().prepare("SELECT count(*) AS count FROM account_deletions").first("count")).toBe(0);
	});

	it("provisions one stable user across concurrent requests and linked providers", async () => {
		const google = await token();
		const apple = await token("firebase-alice", { provider: "apple.com" });
		users.set(apple, { ...profile("firebase-alice"), displayName: "Alice Updated" });
		const [first, second] = await Promise.all([request("PUT", google), request("PUT", google)]);
		const updated = await request("PUT", apple);
		expect(first.headers.get("Cache-Control")).toBe("no-store");
		expect([first.status, second.status, updated.status]).toEqual([200, 200, 200]);
		const [original, repeated, linked] = await Promise.all([first.json(), second.json(), updated.json()]) as
			{ data: { id: string; name: string; email: string; photoUrl: string } }[];
		expect(original.data).toMatchObject({ name: "Alice", email: "alice@example.test", photoUrl: "https://example.test/photo.png" });
		expect(original.data.id).toMatch(/^[a-f0-9-]{36}$/);
		expect(repeated.data.id).toBe(original.data.id);
		expect(linked.data).toMatchObject({ id: original.data.id, name: "Alice Updated" });
		expect(await db().prepare("SELECT count(*) AS count FROM users").first("count")).toBe(1);

		const other = await token("firebase-duplicate");
		users.set(other, { ...profile("firebase-duplicate"), email: " Alice@Example.Test " });
		const duplicate = await request("PUT", other);
		expect(duplicate.status).toBe(409);
		expect(await duplicate.json()).toEqual({ error: { code: "email_conflict" } });
		expect(await db().prepare("SELECT count(*) AS count FROM users").first("count")).toBe(1);
	});

	it("requires recent auth and resumes deletion after a Firebase outage without reprovisioning", async () => {
		const fresh = await token();
		const old = await token("firebase-alice", { authTime: now() - 900 });
		expect((await request("PUT", fresh)).status).toBe(200);
		expect((await request("DELETE", old)).status).toBe(403);

		failFirebaseDelete = true;
		expect((await request("DELETE", fresh)).status).toBe(503);
		expect(await db().prepare("SELECT count(*) AS count FROM users").first("count")).toBe(0);
		const pending = await request("PUT", fresh);
		expect(await pending.json()).toEqual({ error: { code: "deletion_pending" } });

		failFirebaseDelete = false;
		expect((await request("DELETE", fresh)).status).toBe(204);
		expect((await request("DELETE", fresh)).status).toBe(204);
		expect((await request("PUT", old)).status).toBe(401);
		expect(await db().prepare("SELECT count(*) AS count FROM users").first("count")).toBe(0);
		expect(await db().prepare("SELECT expires_at FROM account_deletions").first<number>("expires_at")).toBeGreaterThan(Date.now());
	});
});
