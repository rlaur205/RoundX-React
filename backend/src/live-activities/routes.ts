import { ANDROID_DEMO_EVENT, DEMO_EVENT, activityEnabled, subscriptionDuration, subscriptionHistory, type LiveActivitiesEnv } from "./event";

const encoder = new TextEncoder();
const hexSecret = /^[a-f0-9]{64}$/;
const activityToken = /^(?:[a-f0-9]{2}){16,256}$/;
const fcmInstallation = /^[A-Za-z0-9_-]{1,256}$/;

function activityReply({ body, status }: { body: object; status: number }) {
	return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

const activityError = (status: number) => activityReply({ status, body: { error: "live_activity_unavailable" } });

async function digest(value: string) {
	return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

async function jsonBody(request: Request): Promise<Record<string, unknown> | undefined> {
	if (!request.body || request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return;
	const reader = request.body.getReader();
	const decoder = new TextDecoder();
	let total = 0;
	let raw = "";
	try {
		for (;;) {
			const { value, done } = await reader.read();
			if (done) break;
			total += value.byteLength;
			if (total > 2048) {
				await reader.cancel();
				return;
			}
			raw += decoder.decode(value, { stream: true });
		}
		const body: unknown = JSON.parse(raw + decoder.decode());
		if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
	} catch {
		return;
	}
}

export async function activityRoute(request: Request, env: LiveActivitiesEnv, url: URL): Promise<Response> {
	const path = /^\/v1\/live-activities\/([a-z0-9][a-z0-9-]{0,119})\/(android\/)?(snapshot|subscription|advance|reset|status)$/.exec(url.pathname);
	if (!path || url.search) return activityError(404);
	const [, eventId, android, action] = path;
	const platform = android ? "fcm" : "apns";
	const demo = eventId === DEMO_EVENT || eventId === ANDROID_DEMO_EVENT;
	if (!activityEnabled(env, eventId, platform)) return activityError(404);

	const ip = request.headers.get("CF-Connecting-IP");
	if (android && demo && env.LIVE_ACTIVITIES_DEMO_ACCESS === "ip"
		&& (!ip || !env.FCM_PILOT_ALLOWED_IPS?.split(",").some((allowed) => allowed.trim() === ip))) return activityError(404);
	if (!(await env.API_RATE_LIMIT.limit({ key: `activity:${ip ?? "unknown"}` })).success) return activityError(429);
	const bearer = request.headers.get("Authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
	const card = demo ? undefined : await env.MMA_DATA.getByName("cito-ufc-v1").readActivityCard(eventId);
	if (!demo && !card) return activityError(404);
	const object = env.LIVE_ACTIVITY_EVENTS.getByName(eventId);
	if (action === "snapshot" && request.method === "GET") {
		const start = android ? await object.androidSnapshot() : await object.initial();
		return start ? Response.json(start, { headers: { "Cache-Control": "no-store" } }) : activityError(409);
	}
	if (action === "subscription" && request.method === "PUT") {
		if (!bearer) return activityError(401);
		const body = await jsonBody(request);
		const now = Date.now();
		const version = body?.version;
		const token = android ? body?.fid : body?.token;
		if (typeof version !== "number" || !Number.isSafeInteger(version)
			|| version < now - subscriptionHistory || version > now + 5 * 60_000
			|| !(token === null || (typeof token === "string" && (android ? fcmInstallation : activityToken).test(token)))) return activityError(400);
		const expiry = body?.expiresAtMs;
		if (android && token !== null && (typeof expiry !== "number" || !Number.isSafeInteger(expiry)
			|| expiry <= now || expiry > now + subscriptionDuration + 5 * 60_000)) return activityError(400);
		const device = Array.from(await digest(bearer), (byte) => byte.toString(16).padStart(2, "0")).join("");
		if (android && !(await env.API_RATE_LIMIT.limit({ key: `activity-installation:${device}` })).success) return activityError(429);
		if (android && token && card && !card.window) return activityError(409);
		const expiresAt = android && token !== null && typeof expiry === "number" ? expiry : undefined;
		return activityReply(await object.subscribe(android ? `fcm:${device}` : device, token, version, platform, expiresAt));
	}
	if (demo && ((action === "status" && request.method === "GET")
		|| ((action === "advance" || action === "reset") && request.method === "POST"))) {
		const key = env.LIVE_ACTIVITIES_DEMO_KEY;
		if (!key || !hexSecret.test(key) || !bearer
			|| !crypto.subtle.timingSafeEqual(await digest(key), await digest(bearer))) return activityError(401);
		if (action === "status") return activityReply(await object.status());
		if (action === "reset") return activityReply(await object.reset());
		const body = await jsonBody(request);
		return typeof body?.step === "number" && Number.isSafeInteger(body.step)
			? activityReply(await object.advance(body.step)) : activityError(400);
	}
	return activityError(405);
}
