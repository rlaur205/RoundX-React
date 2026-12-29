import { MINUTE } from "../quota";
import { base64url, encode, pkcs8, type ActivityTransport, type DeliveryResult, type PushUpdate } from "./transport";

const tokenUrl = "https://oauth2.googleapis.com/token";
const scope = "https://www.googleapis.com/auth/firebase.messaging";

export type FcmEnv = {
	FCM_PROJECT_ID?: string;
	FCM_CLIENT_EMAIL?: string;
	FCM_PRIVATE_KEY?: string;
};

export function fcmConfigured(env: FcmEnv): boolean {
	return !!(env.FCM_PROJECT_ID && /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(env.FCM_PROJECT_ID)
		&& env.FCM_CLIENT_EMAIL && env.FCM_PRIVATE_KEY);
}

function retryAt(response: Response, now: number) {
	const value = response.headers.get("Retry-After");
	const seconds = value && /^\d+$/.test(value) ? Number(value) : null;
	const date = seconds === null ? Date.parse(value ?? "") : now + seconds * 1000;
	return Math.max(now + MINUTE, Number.isFinite(date) ? date : 0);
}

export class FcmTransport implements ActivityTransport {
	private authorization?: Promise<{ token: string; expires: number }>;

	constructor(private readonly env: FcmEnv, private readonly request: typeof fetch = (input, init) => fetch(input, init)) {}

	private async exchange() {
		const now = Math.floor(Date.now() / 1000);
		const header = base64url(encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
		const claims = base64url(encode(JSON.stringify({
			iss: this.env.FCM_CLIENT_EMAIL, scope, aud: tokenUrl, iat: now, exp: now + 3600,
		})));
		const unsigned = `${header}.${claims}`;
		const key = await crypto.subtle.importKey("pkcs8", pkcs8(this.env.FCM_PRIVATE_KEY!),
			{ name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
		const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, encode(unsigned));
		const response = await this.request(tokenUrl, {
			method: "POST", redirect: "manual", signal: AbortSignal.timeout(8_000),
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({
				grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
				assertion: `${unsigned}.${base64url(new Uint8Array(signature))}`,
			}),
		});
		if (!response.ok) {
			await response.body?.cancel();
			throw new Error("FCM authorization unavailable");
		}
		const body = await response.json<{ access_token?: string; expires_in?: number }>();
		const lifetime = body.expires_in;
		if (!body.access_token || typeof lifetime !== "number" || !Number.isFinite(lifetime) || lifetime <= 0) {
			throw new Error("Invalid FCM authorization response");
		}
		return { token: body.access_token, expires: (now + lifetime) * 1000 };
	}

	private async accessToken() {
		const current = this.authorization;
		if (current && (await current).expires <= Date.now() + MINUTE && this.authorization === current) {
			this.authorization = undefined;
		}
		const pending = this.authorization ??= this.exchange();
		try {
			return (await pending).token;
		} catch (error) {
			if (this.authorization === pending) this.authorization = undefined;
			throw error;
		}
	}

	async send(fid: string, update: PushUpdate, eventId: string, bootstrap: boolean): Promise<DeliveryResult> {
		const now = Date.now();
		const until = update.timestamp * 1000 + (update.end ? 15 : 5) * MINUTE;
		const expires = bootstrap ? now + MINUTE : Math.min(until, update.end
			? Infinity : update.snapshot.staleAtMs ?? Infinity);
		const ttl = Math.floor((expires - now) / 1000);
		if (ttl <= 0) return "rejected";
		const data = {
			kind: "roundx.live.v1", eventId, revision: String(update.timestamp), expiresAtMs: String(expires),
			end: update.end ? "1" : "0", snapshot: JSON.stringify(update.snapshot),
		};
		// FCM limits data messages to 4 KB. Include the JSON encoding in the budget.
		if (encode(JSON.stringify(data)).length > 4096) return "rejected";
		try {
			const authorization = await this.accessToken();
			const response = await this.request(`https://fcm.googleapis.com/v1/projects/${this.env.FCM_PROJECT_ID}/messages:send`, {
				method: "POST", redirect: "manual", signal: AbortSignal.timeout(8_000),
				headers: { Authorization: `Bearer ${authorization}`, "Content-Type": "application/json" },
				body: JSON.stringify({
					message: { fid, data, android: {
						ttl: `${ttl}s`, priority: update.important || update.end ? "HIGH" : "NORMAL",
						collapse_key: `roundx:${eventId}`, restricted_package_name: "com.roundx.mmalive",
					} },
				}),
			});
			if (response.ok) {
				await response.body?.cancel();
				return "accepted";
			}
			if (response.status === 429 || response.status >= 500) {
				await response.body?.cancel();
				return { status: response.status === 429 ? "throttled" : "unavailable", retryAt: retryAt(response, now) };
			}
			if (response.status === 401) {
				if (this.authorization && (await this.authorization.catch(() => undefined))?.token === authorization) {
					this.authorization = undefined;
				}
				await response.body?.cancel();
				return { status: "unavailable", retryAt: now + MINUTE };
			}
			if (response.status === 404) {
				const body = await response.json<{ error?: { details?: { "@type"?: string; errorCode?: string }[] } }>()
					.catch(() => null);
				if (body?.error?.details?.some((detail) =>
					detail["@type"] === "type.googleapis.com/google.firebase.fcm.v1.FcmError" &&
					detail.errorCode === "UNREGISTERED")) return "invalid";
			} else {
				await response.body?.cancel();
			}
			return "rejected";
		} catch {
			return "unavailable";
		}
	}
}
