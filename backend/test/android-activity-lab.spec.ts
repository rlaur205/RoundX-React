import { evictDurableObject, reset, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { activityEnabled, ANDROID_DEMO_EVENT, DEMO_EVENT } from "../src/live-activities/event";

const key = "a".repeat(64);
const owner = "b".repeat(64);
const other = "c".repeat(64);
const fid = `c${"1".repeat(21)}`;
const rotated = `d${"2".repeat(21)}`;
const base = "https://roundx.test";
const path = `/v1/live-activities/${ANDROID_DEMO_EVENT}/android`;
const event = () => env.LIVE_ACTIVITY_EVENTS.getByName(ANDROID_DEMO_EVENT);
const runAlarm = () => runDurableObjectAlarm(event());
const sent: { fid: string; data: Record<string, string>; android: { ttl: string; priority: string } }[] = [];
let now: number;
let oauthCalls: number;
let delivery: () => Response;

function request(action: string, method = "GET", bearer?: string, body?: object, ip: string | null = "192.0.2.61") {
	const headers = new Headers();
	if (ip) headers.set("CF-Connecting-IP", ip);
	if (bearer) headers.set("Authorization", `Bearer ${bearer}`);
	if (body) headers.set("Content-Type", "application/json");
	return exports.default.fetch(`${base}${path}/${action}`, { method, headers, body: body && JSON.stringify(body) });
}

const subscribe = (value: string | null, version = now, bearer = owner, expiresAtMs = now + 8 * 60 * 60_000) =>
	request("subscription", "PUT", bearer, { fid: value, version, expiresAtMs });
const advance = (step: number) => request("advance", "POST", key, { step });
const status = async () => (await request("status", "GET", key)).json();

beforeEach(() => {
	now = Date.now();
	oauthCalls = 0;
	sent.length = 0;
	delivery = () => Response.json({ name: "projects/roundx-fcm-fixture/messages/1" });
	vi.spyOn(Date, "now").mockImplementation(() => now);
	vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
		const req = new Request(input, init);
		expect(req.redirect).toBe("manual");
		expect(req.headers.has("x-api-key")).toBe(false);
		if (req.url === "https://oauth2.googleapis.com/token") {
			oauthCalls++;
			const body = new URLSearchParams(await req.text());
			expect(body.get("grant_type")).toBe("urn:ietf:params:oauth:grant-type:jwt-bearer");
			const claims = body.get("assertion")!.split(".")[1];
			expect(JSON.parse(atob(claims.replaceAll("-", "+").replaceAll("_", "/")))).toMatchObject({
				iss: env.FCM_CLIENT_EMAIL, scope: "https://www.googleapis.com/auth/firebase.messaging",
				aud: "https://oauth2.googleapis.com/token",
			});
			return Response.json({ access_token: `fixture-access-token-${oauthCalls}`, expires_in: 3600 });
		}
		expect(req.url).toBe("https://fcm.googleapis.com/v1/projects/roundx-fcm-fixture/messages:send");
		expect(req.headers.get("Authorization")).toBe(`Bearer fixture-access-token-${oauthCalls}`);
		const { message } = await req.json<{ message: (typeof sent)[number] }>();
		expect(message).not.toHaveProperty("notification");
		sent.push(message);
		return delivery();
	});
});

afterEach(async () => {
	await reset();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

it("runs the isolated FCM laboratory through the shared sequence and publishes an ordered terminal state", async () => {
	expect(env.CITO_API_KEY).toBeUndefined();
	expect(env.APNS_PRIVATE_KEY).toBeUndefined();
	for (const url of ["/v1/live", "/v1/events", `/v1/live-activities/${DEMO_EVENT}/snapshot`,
		`/v1/live-activities/${ANDROID_DEMO_EVENT}/snapshot`, "/v1/live-activities/ufc-1/android/snapshot"]) {
		expect((await exports.default.fetch(base + url)).status).toBe(404);
	}
	expect(await (await request("snapshot")).json()).toMatchObject({
		attributes: { eventId: ANDROID_DEMO_EVENT, isDemo: true }, revision: 0, end: false,
	});
	expect(await (await subscribe(fid)).json()).toEqual({ registered: true });

	for (let step = 1; step <= 12; step++) {
		now += 20_000;
		expect((await advance(step)).status).toBe(200);
		expect(await runAlarm()).toBe(true);
		expect(await status()).toMatchObject({ step, accepted: 1 });
		if (step === 6) await evictDurableObject(event());
	}
	const revisions = sent.map(({ data }) => Number(data.revision));
	expect(revisions).toHaveLength(12);
	expect(revisions.every((revision, index) => index === 0 || revision > revisions[index - 1])).toBe(true);
	expect(sent.every((message) => message.fid === fid && message.data.eventId === ANDROID_DEMO_EVENT)).toBe(true);
	expect(sent.map(({ data }) => JSON.parse(data.snapshot).phase)).toEqual([
		"live", "live", "intermission", "live", "paused", "paused", "live", "finished", "live", "live", "finished", "finished",
	]);
	expect(sent.at(-1)).toMatchObject({ data: { end: "1" }, android: { priority: "HIGH" } });
	expect(Number.parseInt(sent.at(-1)!.android.ttl)).toBeGreaterThanOrEqual(899);
	expect(await status()).toMatchObject({ subscribers: 0 });
	expect(await (await request("snapshot")).json()).toMatchObject({ revision: revisions.at(-1), end: true });
	expect((await subscribe(rotated, now + 1)).status).toBe(410);
	expect((await request("reset", "POST", key)).status).toBe(200);
	expect(await (await request("snapshot")).json()).toMatchObject({ revision: revisions.at(-1), end: false });
	expect(oauthCalls).toBe(2);
	const store = env.MMA_DATA.getByName("cito-ufc-v1");
	expect(await runInDurableObject(store, (_object, state) => state.storage.kv.get("quota") ?? null)).toBeNull();
}, 20_000);

it("guards controls, ownership, cancellation and duplicate steps", async () => {
	expect((await request("advance", "POST", owner, { step: 1 })).status).toBe(401);
	expect((await request("reset", "POST")).status).toBe(401);
	expect((await request("subscription", "PUT", undefined, { fid, version: now })).status).toBe(401);
	expect((await subscribe("bad token")).status).toBe(400);
	expect((await subscribe(fid, now + 6 * 60_000)).status).toBe(400);
	expect((await subscribe(fid, now, owner, now - 1)).status).toBe(400);
	expect((await subscribe(fid)).status).toBe(200);
	expect((await subscribe(fid, now, other)).status).toBe(409);
	expect((await subscribe(null, now + 1)).status).toBe(200);
	expect(await (await subscribe(fid)).json()).toEqual({ registered: false });
	expect((await advance(1)).status).toBe(409);
	now += 2000;
	expect((await subscribe(rotated)).status).toBe(200);
	expect((await advance(1)).status).toBe(200);
	await runAlarm();
	expect(await (await advance(1)).json()).toMatchObject({ duplicate: true });
	await runAlarm();
	expect(sent.map((message) => message.fid)).toEqual([rotated]);
});

it("respects Retry-After, removes unregistered tokens, and never sends expired updates", async () => {
	await subscribe(fid);
	await advance(1);
	delivery = () => new Response(null, { status: 429, headers: { "Retry-After": "90" } });
	await runAlarm();
	expect(await status()).toMatchObject({ throttled: 1, subscribers: 1 });
	now += 61_000;
	await runAlarm();
	expect(sent).toHaveLength(1);
	now += 31_000;
	delivery = () => Response.json({ error: { details: [
		{ "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError", errorCode: "UNREGISTERED" },
	] } }, { status: 404 });
	await runAlarm();
	expect(await status()).toMatchObject({ invalid: 1, subscribers: 0 });

	const expires = now + 7 * 60_000;
	expect((await subscribe(rotated, now, owner, expires)).status).toBe(200);
	expect((await advance(2)).status).toBe(200);
	now += 6 * 60_000;
	await runAlarm();
	expect(sent).toHaveLength(2);
	now = expires + 1;
	await runAlarm();
	expect(await status()).toMatchObject({ subscribers: 0 });
});

it("does not forward a message to a redirect destination", async () => {
	await subscribe(fid);
	await advance(1);
	delivery = () => new Response(null, { status: 307, headers: { Location: "https://redirect.example.test" } });
	await runAlarm();
	expect(sent).toHaveLength(1);
	expect(await status()).toMatchObject({ rejected: 1 });
});

it("activates live Android explicitly and independently of APNs", () => {
	const real = { ...env, LIVE_ACTIVITIES_MODE: "cito" };
	expect(activityEnabled({ ...real, LIVE_ACTIVITIES_ANDROID_ENABLED: "0" }, "ufc-1", "fcm")).toBe(false);
	const enabled = { ...real, LIVE_ACTIVITIES_ANDROID_ENABLED: "1" };
	expect(activityEnabled(enabled, "ufc-1", "fcm")).toBe(true);
	expect(activityEnabled(enabled, "ufc-1", "apns")).toBe(false);
	expect(activityEnabled(enabled, ANDROID_DEMO_EVENT, "fcm")).toBe(false);
});

it("enforces hosted pilot ingress and capacity while allowing existing installations to renew", async () => {
	const restricted = env.LIVE_ACTIVITIES_DEMO_ACCESS === "ip";
	expect((await request("snapshot", "GET", undefined, undefined, "2001:db8::1")).status).toBe(200);
	for (const ip of [null, "192.0.2.62"]) {
		expect((await request("snapshot", "GET", undefined, undefined, ip)).status).toBe(restricted ? 404 : 200);
		expect((await request("status", "GET", key, undefined, ip)).status).toBe(restricted ? 404 : 200);
		const put = await request("subscription", "PUT", other, {}, ip);
		expect(put.status).toBe(restricted ? 404 : 400);
	}
	for (let index = 1; index <= 6; index++) {
		const response = await subscribe(`pilot-fid-${index}`, now, index.toString(16).repeat(64));
		expect(response.status).toBe(restricted && index === 6 ? 409 : 200);
	}
	expect((await subscribe(rotated, now + 1, "1".repeat(64))).status).toBe(200);
	expect(await status()).toMatchObject({ subscribers: restricted ? 5 : 6 });
});

it("renews FCM authorization after a 401 and before expiry without reopening an old subscription", async () => {
	await subscribe(fid);
	await advance(1);
	delivery = () => new Response(null, { status: 401 });
	await runAlarm();
	expect(await status()).toMatchObject({ unavailable: 1 });
	expect(oauthCalls).toBe(1);
	now += 61_000;
	delivery = () => new Response(null, { status: 200 });
	await runAlarm();
	expect(await status()).toMatchObject({ accepted: 1 });
	expect(oauthCalls).toBe(2);

	const previousVersion = now;
	now += 59 * 60_000 + 1000;
	expect((await subscribe(rotated)).status).toBe(200);
	expect(await (await subscribe(fid, previousVersion)).json()).toEqual({ registered: false });
	await advance(2);
	await runAlarm();
	expect(oauthCalls).toBe(3);
	expect(sent.at(-1)?.fid).toBe(rotated);
	expect(await status()).toMatchObject({ subscribers: 1, accepted: 1 });
});
