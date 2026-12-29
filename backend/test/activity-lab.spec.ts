import { evictDurableObject, reset, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEMO_EVENT } from "../src/live-activities/event";
import type { apnsPayload } from "../src/live-activities/apns";
import worker from "../src/index";

const key = "a".repeat(64);
const owner = "b".repeat(64);
const other = "c".repeat(64);
const oldToken = "12".repeat(32);
const newToken = "34".repeat(32);
const minute = 60_000;
const start = Date.now();
const object = () => env.LIVE_ACTIVITY_EVENTS.getByName(DEMO_EVENT);
const dataStore = () => env.MMA_DATA.getByName("cito-ufc-v1");
const pushBodies: ReturnType<typeof apnsPayload>[] = [];
const requests: { host: string; path: string }[] = [];
let now: number;
let pushReply: () => Response;

function request(action: string, method = "GET", bearer?: string, body?: object) {
	const headers = new Headers({ "CF-Connecting-IP": "192.0.2.35" });
	if (bearer !== undefined) headers.set("Authorization", `Bearer ${bearer}`);
	if (body !== undefined) headers.set("Content-Type", "application/json");
	return exports.default.fetch(`https://roundx.test/v1/live-activities/${DEMO_EVENT}/${action}`, {
		method, headers, body: body === undefined ? undefined : JSON.stringify(body),
	});
}

const advance = (step: number) => request("advance", "POST", key, { step });
const status = async () => (await request("status", "GET", key)).json();
const subscribe = (token: string | null, version = now, bearer = owner) =>
	request("subscription", "PUT", bearer, { token, version });

beforeEach(() => {
	now = start;
	pushBodies.length = 0;
	requests.length = 0;
	pushReply = () => new Response(null, { status: 200 });
	vi.spyOn(Date, "now").mockImplementation(() => now);
	vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
		const req = new Request(input, init);
		const url = new URL(req.url);
		requests.push({ host: url.host, path: url.pathname });
		expect(url.host).toBe("api.sandbox.push.apple.com");
		expect(req.method).toBe("POST");
		expect(req.redirect).toBe("manual");
		expect(req.headers.get("apns-topic")).toBe("com.roundx.fixture.push-type.liveactivity");
		expect(req.headers.has("x-api-key")).toBe(false);
		pushBodies.push(await req.json());
		return pushReply();
	});
});

afterEach(async () => {
	await reset();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe("Live Activity sandbox", () => {
	it("runs all twelve steps on a single stored activity without any Cito credit or outbound request", async () => {
		expect(env.CITO_API_KEY).toBeUndefined();
		expect((await exports.default.fetch("https://roundx.test/v1/live")).status).toBe(404);
		expect((await exports.default.fetch("https://roundx.test/v1/events")).status).toBe(404);
		expect((await request("snapshot")).headers.get("Cache-Control")).toBe("no-store");
		expect((await subscribe(oldToken)).status).toBe(200);
		for (let step = 1; step <= 12; step++) {
			now += 20_000;
			expect((await advance(step)).status).toBe(200);
			expect(await runDurableObjectAlarm(object())).toBe(true);
			expect(await status()).toMatchObject({ step, accepted: 1 });
			if (step === 3) await evictDurableObject(object());
		}

		const sequence = pushBodies.map(({ aps }) => aps["content-state"]);
		expect(sequence.map((state) => state.phase)).toEqual([
			"live", "live", "intermission", "live", "paused", "paused", "live", "finished", "live", "live", "finished", "finished",
		]);
		expect(sequence[1].clock).toEqual({ remainingSeconds: 5, running: true });
		expect(sequence[2].round).toBe(2);
		expect(sequence[5].clock?.running).toBe(false);
		expect(sequence[5].left).toBeDefined();
		expect(sequence[8].bout?.order).toBe(2);
		expect(sequence[8].lastBout?.winner).toBe("left");
		expect(pushBodies.at(-1)?.aps.event).toBe("end");
		expect(requests).toEqual(Array.from({ length: 12 }, () =>
			({ host: "api.sandbox.push.apple.com", path: `/3/device/${oldToken}` })));
		expect(await status()).toMatchObject({ subscribers: 0 });
		expect(await runInDurableObject(dataStore(), (_instance, state) => state.storage.kv.get("quota") ?? null)).toBeNull();
	}, 20_000);

	it("protects controls, rejects malformed bodies and keeps token ownership isolated", async () => {
		expect((await request("advance", "POST", owner, { step: 1 })).status).toBe(401);
		expect((await request("status", "GET", owner)).status).toBe(401);
		expect((await request("reset", "POST")).status).toBe(401);
		expect((await request("subscription", "PUT", undefined, { token: oldToken, version: now })).status).toBe(401);
		expect((await request("subscription", "PUT", owner, { token: "z".repeat(64), version: now })).status).toBe(400);
		expect((await request("subscription", "PUT", owner, { token: oldToken, version: now, filler: "x".repeat(2048) })).status).toBe(400);
		expect((await subscribe(oldToken, now + 6 * minute)).status).toBe(400);
		expect((await subscribe(oldToken)).status).toBe(200);
		expect((await subscribe(oldToken, now, other)).status).toBe(409);
		expect((await subscribe(null, now + 1, other)).status).toBe(200);
		expect((await request("reset", "POST", key)).status).toBe(409);
		expect(await status()).toMatchObject({ subscribers: 1 });
		expect(JSON.stringify(await status())).not.toMatch(new RegExp(`${oldToken}|${key}|${owner}`));

		const production = { ...env, APNS_ENVIRONMENT: "production" };
		expect((await worker.fetch(new Request(`https://roundx.test/v1/live-activities/${DEMO_EVENT}/snapshot`), production)).status).toBe(404);
	});

	it("keeps cancellation ahead of a delayed registration and prevents duplicate delivery", async () => {
		expect((await subscribe(null, now + 1)).status).toBe(200);
		expect(await (await subscribe(oldToken, now)).json()).toEqual({ registered: false });
		expect(await status()).toMatchObject({ subscribers: 0 });

		now += 2000;
		expect((await subscribe(newToken)).status).toBe(200);
		expect((await advance(1)).status).toBe(200);
		await runDurableObjectAlarm(object());
		expect(await (await advance(1)).json()).toMatchObject({ duplicate: true });
		await runDurableObjectAlarm(object());
		expect((await advance(2)).status).toBe(429);
		expect(requests.map(({ path }) => path)).toEqual([`/3/device/${newToken}`]);
	});

	it("expires the raw token while retaining its version against delayed replay", async () => {
		const original = now;
		expect((await subscribe(oldToken)).status).toBe(200);
		const before = await runInDurableObject(object(), (_instance, state) =>
			state.storage.sql.exec<{ device: string }>("SELECT device FROM subscriptions").one().device);
		expect(before).toMatch(/^[a-f0-9]{64}$/);
		expect(before).not.toBe(owner);

		now += 8 * 60 * minute + 1;
		expect(await runDurableObjectAlarm(object())).toBe(true);
		expect(await status()).toMatchObject({ subscribers: 0 });
		expect(await (await subscribe(oldToken, original)).json()).toEqual({ registered: false });
		expect(await runInDurableObject(object(), (_instance, state) =>
			state.storage.sql.exec<{ token: string | null }>("SELECT token FROM subscriptions").one().token)).toBeNull();
		expect(requests).toEqual([]);
	});

	it("does not forward the APNs authorization or token to a redirect destination", async () => {
		expect((await subscribe(oldToken)).status).toBe(200);
		expect((await advance(1)).status).toBe(200);
		pushReply = () => new Response(null, { status: 307, headers: { Location: "https://redirect.example.test" } });
		await runDurableObjectAlarm(object());
		expect(await status()).toMatchObject({ rejected: 1 });
		expect(requests).toEqual([{ host: "api.sandbox.push.apple.com", path: `/3/device/${oldToken}` }]);
	});

	it("backs off after APNs throttling, drops invalid tokens and resumes with the rotated token", async () => {
		expect((await subscribe(oldToken)).status).toBe(200);
		expect((await advance(1)).status).toBe(200);
		pushReply = () => Response.json({ reason: "TooManyRequests" }, { status: 429 });
		await runDurableObjectAlarm(object());
		expect(await status()).toMatchObject({ throttled: 1 });
		await runDurableObjectAlarm(object());
		expect(requests).toHaveLength(1);
		now += minute + 1000;
		pushReply = () => Response.json({ reason: "Unregistered" }, { status: 410 });
		await runDurableObjectAlarm(object());
		expect(await status()).toMatchObject({ invalid: 1, subscribers: 0 });
		expect((await subscribe(newToken)).status).toBe(200);
		pushReply = () => new Response(null, { status: 200 });
		await runDurableObjectAlarm(object());
		expect(requests.at(-1)?.path).toBe(`/3/device/${newToken}`);
		expect(await status()).toMatchObject({ subscribers: 1, accepted: 1 });
	});
});

it("migrates persisted APNs subscriptions without losing their owner or token", async () => {
	await runInDurableObject(object(), (_instance, state) => {
		const sql = state.storage.sql;
		sql.exec("DROP TABLE subscriptions");
		sql.exec(`CREATE TABLE subscriptions (
			device TEXT PRIMARY KEY, token TEXT UNIQUE, version INTEGER NOT NULL, expires INTEGER NOT NULL,
			sent INTEGER NOT NULL DEFAULT 0, retry INTEGER NOT NULL DEFAULT 0, verified INTEGER NOT NULL DEFAULT 0
		)`);
		sql.exec("INSERT INTO subscriptions (device, token, version, expires) VALUES (?, ?, ?, ?)",
			"legacy-installation", oldToken, now, now + minute);
	});
	await evictDurableObject(object());
	expect(await runInDurableObject(object(), (_instance, state) =>
		state.storage.sql.exec("SELECT device, platform, token FROM subscriptions").one()))
		.toMatchObject({ device: "legacy-installation", platform: "apns", token: oldToken });
	expect(await status()).toMatchObject({ subscribers: 1 });
});
