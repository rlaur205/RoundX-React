import { reset } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import worker from "../src/index";
import pilot from "../src/accounts-pilot";
import production from "../src/accounts-production";
import migration from "../migrations/0001_accounts.sql?raw";
import recoveryMigration from "../migrations/0002_account_deletion_recovery.sql?raw";
import { lookupFirebaseAccounts, reconcileAccountDeletions } from "../scripts/reconcile-accounts.mjs";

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
	const statements = [migration, recoveryMigration].join("\n").split(";").map((statement) => statement.trim()).filter(Boolean);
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
	it("restricts the dedicated production entrypoint to its allowlist and the primary Firebase project", async () => {
		const ip = "192.0.2.61";
		const limit = vi.fn(async () => ({ success: true }));
		const consume = vi.fn(async () => 0);
		const getByName = vi.fn((_ip: string) => ({ consume }));
		const bindings = {
			ACCOUNTS_DB: db(), ACCOUNTS_RATE_LIMIT: { limit },
			ACCOUNTS_LIMITER: { getByName } as unknown as Parameters<typeof production.fetch>[1]["ACCOUNTS_LIMITER"],
			ACCOUNTS_ALLOWED_IPS: ip, FIREBASE_AUTH_API_KEY: "firebase-test-key", FIREBASE_PROJECT_ID: project,
		};
		const call = (path: string, connectingIp: string, jwt?: string, projectId = project) =>
			production.fetch(new Request(`https://accounts.example.test${path}`, {
				method: path === "/v1/account" ? "PUT" : "GET",
				headers: { "CF-Connecting-IP": connectingIp, ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) },
			}), { ...bindings, FIREBASE_PROJECT_ID: projectId });

		expect((await call("/health", "192.0.2.99")).status).toBe(404);
		expect((await call("/v1/home", ip)).status).toBe(404);
		expect((await call("/health", ip, undefined, "roundx-accounts-pilot")).status).toBe(503);
		expect(limit).not.toHaveBeenCalled();
		expect(consume).not.toHaveBeenCalled();
		expect((await call("/health", ip)).status).toBe(200);

		const otherProject = "roundx-accounts-pilot";
		const otherToken = await token("pilot-user", { aud: otherProject, iss: `https://securetoken.google.com/${otherProject}` });
		expect((await call("/v1/account", ip, otherToken)).status).toBe(401);
		expect(fetch).toHaveBeenCalledTimes(1); // JWKS only. The pilot token never reaches Identity Toolkit.
		const primaryToken = await token();
		limit.mockResolvedValueOnce({ success: false });
		expect((await call("/v1/account", ip, primaryToken)).headers.get("Retry-After")).toBe("60");
		consume.mockResolvedValueOnce(15);
		const blocked = await call("/v1/account", ip, primaryToken);
		expect(blocked.status).toBe(429);
		expect(blocked.headers.get("Retry-After")).toBe("15");
		expect(await db().prepare("SELECT COUNT(*) AS count FROM users").first("count")).toBe(0);
		expect((await call("/v1/account", ip, primaryToken)).status).toBe(200);
	});

	it("isolates the pilot by IP, Firebase project and request limit", async () => {
		const pilotProject = "roundx-auth-fixture";
		const ip = "192.0.2.61";
		const consume = vi.fn(async () => 0);
		const getByName = vi.fn((_ip: string) => ({ consume }));
		const bindings = {
			ACCOUNTS_DB: db(),
			ACCOUNTS_PILOT_LIMITER: { getByName },
			ACCOUNTS_PILOT_ALLOWED_IPS: ip,
			FIREBASE_AUTH_API_KEY: "firebase-test-key",
			FIREBASE_PROJECT_ID: pilotProject,
		};
		const requestPilot = (path: string, options: { ip?: string; jwt?: string; projectId?: string; method?: string } = {}) => {
			const headers = new Headers();
			if (options.ip) headers.set("CF-Connecting-IP", options.ip);
			if (options.jwt) headers.set("Authorization", `Bearer ${options.jwt}`);
			return pilot.fetch(new Request(`https://pilot.example.test${path}`, { headers, method: options.method }), {
				...bindings, FIREBASE_PROJECT_ID: options.projectId ?? pilotProject,
			});
		};
		expect((await requestPilot("/health")).status).toBe(404);
		expect((await requestPilot("/v1/account", { ip: "192.0.2.62", method: "DELETE" })).status).toBe(404);
		expect((await requestPilot("/v1/events", { ip })).status).toBe(404);
		expect((await requestPilot("/health", { ip, projectId: "" })).status).toBe(503);
		expect((await requestPilot("/health", { ip, projectId: project })).status).toBe(503);
		expect(getByName).not.toHaveBeenCalled();
		expect(fetch).not.toHaveBeenCalled();
		expect((await requestPilot("/health", { ip })).status).toBe(200);

		const productionToken = await token();
		expect((await requestPilot("/v1/account", { ip, jwt: productionToken, method: "DELETE" })).status).toBe(401);
		expect(await db().prepare("SELECT count(*) AS count FROM account_deletions").first("count")).toBe(0);

		const pilotToken = await token("pilot-user", { aud: pilotProject, iss: `https://securetoken.google.com/${pilotProject}` });
		consume.mockResolvedValueOnce(17);
		const blocked = await requestPilot("/v1/account", { ip, jwt: pilotToken, method: "PUT" });
		expect(blocked.status).toBe(429);
		expect(blocked.headers.get("Retry-After")).toBe("17");
		expect(getByName).toHaveBeenLastCalledWith(ip);
		expect(await db().prepare("SELECT count(*) AS count FROM users").first("count")).toBe(0);
		expect((await requestPilot("/v1/account", { ip, jwt: pilotToken, method: "PUT" })).status).toBe(200);
		expect((await request("PUT", pilotToken)).status).toBe(401);
		expect(await db().prepare("SELECT count(*) AS count FROM users").first("count")).toBe(1);
	});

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

function reconcileQuery(sql: string, params: (string | number)[]) {
	return db().prepare(sql).bind(...params).all();
}

it("writes an unchanged profile only once under concurrent upserts and updates nullable fields in place", async () => {
	await db().batch([
		db().prepare("CREATE TABLE profile_writes (kind TEXT NOT NULL)"),
		db().prepare("CREATE TRIGGER profile_insert AFTER INSERT ON users BEGIN INSERT INTO profile_writes VALUES ('insert'); END"),
		db().prepare("CREATE TRIGGER profile_update AFTER UPDATE ON users BEGIN INSERT INTO profile_writes VALUES ('update'); END"),
	]);
	const jwt = await token();
	const responses = await Promise.all([request("PUT", jwt), request("PUT", jwt), request("PUT", jwt)]);
	const records = await Promise.all(responses.map((response) => response.json<{ data: { id: string } }>()));
	const [id] = records.map((entry) => entry.data.id);
	expect(new Set(records.map((entry) => entry.data.id))).toEqual(new Set([id]));
	expect(await db().prepare("SELECT COUNT(*) AS count FROM profile_writes").first("count")).toBe(1);

	const updated = { ...profile("firebase-alice"), photoUrl: "", displayName: "", email: "" };
	users.set(jwt, updated);
	expect(await (await request("PUT", jwt)).json()).toEqual({ data: { id, photoUrl: null, name: null, email: null } });
	expect(await (await request("PUT", jwt)).json()).toEqual({ data: { id, photoUrl: null, name: null, email: null } });
	expect(await db().prepare("SELECT COUNT(*) AS count FROM profile_writes").first("count")).toBe(2);
});

it("leaves Firebase and the profile untouched when the D1 deletion transaction fails", async () => {
	const jwt = await token();
	expect((await request("PUT", jwt)).status).toBe(200);
	await db().prepare("CREATE TRIGGER fail_remove BEFORE DELETE ON users BEGIN SELECT RAISE(ABORT, 'failed delete'); END").run();
	expect((await request("DELETE", jwt)).status).toBe(503);
	expect(users.get(jwt)).toBeTruthy();
	expect(await db().prepare("SELECT COUNT(*) AS count FROM account_deletions").first("count")).toBe(0);
	expect(await db().prepare("SELECT COUNT(*) AS count FROM users").first("count")).toBe(1);
});

it("keeps the fence on a lost finalization and reconciles confirmed absence without the original token", async () => {
	const jwt = await token();
	expect((await request("PUT", jwt)).status).toBe(200);
	await db().prepare("CREATE TRIGGER fail_finish BEFORE UPDATE OF expires_at ON account_deletions BEGIN SELECT RAISE(ABORT, 'failed finish'); END").run();
	expect((await request("DELETE", jwt)).status).toBe(503);
	expect(users.get(jwt)).toBeNull();
	expect(await db().prepare("SELECT pending_uid, expires_at FROM account_deletions").first()).toEqual({
		pending_uid: "firebase-alice", expires_at: null,
	});

	await db().prepare("DROP TRIGGER fail_finish").run();
	await expect(reconcileAccountDeletions(reconcileQuery, async () => { throw new Error("Firebase authorization failed"); }, { apply: true })).rejects.toThrow();
	expect(await db().prepare("SELECT expires_at FROM account_deletions").first("expires_at")).toBeNull();
	const lookup = async (uids: string[]) => {
		expect(uids).toEqual(["firebase-alice"]);
		return new Set<string>();
	};
	expect(await reconcileAccountDeletions(reconcileQuery, lookup)).toMatchObject({ absent: 1, finalized: 0 });
	expect(await db().prepare("SELECT expires_at FROM account_deletions").first("expires_at")).toBeNull();

	const concurrent = await Promise.all([
		reconcileAccountDeletions(reconcileQuery, lookup, { apply: true }),
		reconcileAccountDeletions(reconcileQuery, lookup, { apply: true }),
	]);
	expect(concurrent.reduce((count, run) => count + run.finalized, 0)).toBe(1);
	const completed = await db().prepare("SELECT expires_at, pending_uid, pending_since FROM account_deletions").first();
	expect(completed).toMatchObject({ pending_uid: null, pending_since: null });
	expect(completed?.expires_at).toBeGreaterThan(Date.now());
	expect((await request("DELETE", jwt)).status).toBe(204);
	expect(await db().prepare("SELECT expires_at, pending_uid, pending_since FROM account_deletions").first()).toEqual(completed);
});

it("leaves active and legacy pending deletions alone and only purges expired fences", async () => {
	const jwt = await token();
	failFirebaseDelete = true;
	expect((await request("DELETE", jwt)).status).toBe(503);
	await db().batch([
		db().prepare("INSERT INTO account_deletions (subject_hash, expires_at) VALUES ('legacy', NULL), ('expired', 1), ('live', ?)").bind(Date.now() + 60_000),
	]);
	const actual = await reconcileAccountDeletions(reconcileQuery, async () => new Set(["firebase-alice"]), { apply: true });
	expect(actual).toMatchObject({ checked: 1, present: 1, finalized: 0, legacyPending: 1, purged: 1 });
	expect(await db().prepare("SELECT COUNT(*) AS count FROM account_deletions").first("count")).toBe(3);
	expect((await request("PUT", jwt)).status).toBe(409);

	failFirebaseDelete = false;
	expect((await request("DELETE", jwt)).status).toBe(204);
	expect(await db().prepare("SELECT COUNT(*) AS count FROM account_deletions WHERE pending_uid IS NOT NULL").first("count")).toBe(0);
});

it("does not provision a stale concurrent profile once deletion has fenced off the identity", async () => {
	const jwt = await token();
	expect((await request("PUT", jwt)).status).toBe(200);
	const originalFetch = globalThis.fetch;
	let release!: () => void;
	let started!: () => void;
	const pending = new Promise<void>((resolve) => { release = resolve; });
	const firstLookup = new Promise<void>((resolve) => { started = resolve; });
	let held = false;
	vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
		const response = await originalFetch(input, init);
		if (!held && new URL(input instanceof Request ? input.url : input).pathname === "/v1/accounts:lookup") {
			held = true;
			started();
			await pending;
		}
		return response;
	});
	const sync = request("PUT", jwt);
	await firstLookup;
	try {
		expect((await request("DELETE", jwt)).status).toBe(204);
	} finally {
		release();
	}
	expect(await (await sync).json()).toEqual({ error: { code: "deletion_pending" } });
	expect(await db().prepare("SELECT COUNT(*) AS count FROM users").first("count")).toBe(0);
});

it("only accepts an explicit, successful administrative lookup as evidence of absence", async () => {
	const uids = ["firebase-alice"];
	const lookup = (response: Response) => lookupFirebaseAccounts("roundx-d330b", "fixture-credential", uids,
		async (url, init) => {
			expect(url).toBe("https://identitytoolkit.googleapis.com/v1/projects/roundx-d330b/accounts:lookup");
			expect(JSON.parse(init.body)).toEqual({ localId: uids });
			return response;
		});
	expect(await lookup(Response.json({ kind: "identitytoolkit#GetAccountInfoResponse" }))).toEqual(new Set());
	expect(await lookup(Response.json({ users: [{ localId: uids[0] }] }))).toEqual(new Set(uids));
	await expect(lookup(Response.json({}))).rejects.toThrow();
	await expect(lookup(Response.json({ users: [{ localId: "different-uid" }] }))).rejects.toThrow();
	await expect(lookup(firebaseError("PERMISSION_DENIED", 403))).rejects.toThrow();
});

it("does not treat an ambiguous Firebase token rejection as deletion confirmation", async () => {
	const jwt = await token();
	failFirebaseDelete = true;
	expect((await request("DELETE", jwt)).status).toBe(503);
	const originalFetch = globalThis.fetch;
	vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) =>
		new URL(input instanceof Request ? input.url : input).pathname === "/v1/accounts:lookup"
			? Promise.resolve(firebaseError("INVALID_ID_TOKEN"))
			: originalFetch(input, init));
	expect((await request("DELETE", jwt)).status).toBe(401);
	expect(await db().prepare("SELECT expires_at FROM account_deletions").first("expires_at")).toBeNull();

	vi.stubGlobal("fetch", originalFetch);
	failFirebaseDelete = false;
	expect((await request("DELETE", jwt)).status).toBe(204);
	vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) =>
		new URL(input instanceof Request ? input.url : input).pathname === "/v1/accounts:lookup"
			? Promise.resolve(firebaseError("INVALID_ID_TOKEN"))
			: originalFetch(input, init));
	expect((await request("DELETE", jwt)).status).toBe(204);
	expect((await request("PUT", jwt)).status).toBe(401);
});
