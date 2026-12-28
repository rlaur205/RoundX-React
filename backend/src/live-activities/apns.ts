import type { FightSnapshot } from "../../../src/features/live-activities/contract";

export interface PushUpdate {
	snapshot: FightSnapshot;
	timestamp: number;
	end: boolean;
	important: boolean;
}

export type Delivery = "accepted" | "invalid" | "throttled" | "unavailable" | "rejected";
export interface ActivityTransport {
	send(token: string, update: PushUpdate): Promise<Delivery>;
}

export type ApnsEnv = {
	APNS_TEAM_ID?: string;
	APNS_KEY_ID?: string;
	APNS_PRIVATE_KEY?: string;
	APNS_BUNDLE_ID?: string;
	APNS_ENVIRONMENT?: string;
};

export function apnsConfigured(env: ApnsEnv): boolean {
	return !!(env.APNS_TEAM_ID && env.APNS_KEY_ID && env.APNS_PRIVATE_KEY && env.APNS_BUNDLE_ID
		&& (env.APNS_ENVIRONMENT === "sandbox" || env.APNS_ENVIRONMENT === "production"));
}

const encode = (value: string) => new TextEncoder().encode(value);
const base64url = (value: Uint8Array) => btoa(String.fromCharCode(...value))
	.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");

export function apnsPayload(update: PushUpdate) {
	const { timestamp, snapshot, end } = update;
	return { aps: {
		timestamp,
		event: end ? "end" : "update",
		"content-state": snapshot,
		"relevance-score": snapshot.phase === "live" ? 100 : 10,
		...(end ? { "dismissal-date": timestamp + 15 * 60 }
			: snapshot.staleAtMs ? { "stale-date": Math.ceil(snapshot.staleAtMs / 1000) } : {}),
	} };
}

export class ApnsTransport implements ActivityTransport {
	private authorization?: { createdAt: number; value: Promise<string> };

	constructor(private readonly env: ApnsEnv, private readonly request: typeof fetch = (input, init) => fetch(input, init)) {}

	private token(now: number) {
		if (!this.authorization || now - this.authorization.createdAt >= 45 * 60) {
			this.authorization = { createdAt: now, value: this.sign(now) };
		}
		return this.authorization.value;
	}

	private async sign(iat: number) {
		const { APNS_PRIVATE_KEY, APNS_KEY_ID, APNS_TEAM_ID } = this.env;
		const pem = APNS_PRIVATE_KEY!.replaceAll("\\n", "\n");
		const pkcs8 = Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s/g, "")), (char) => char.charCodeAt(0));
		const key = await crypto.subtle.importKey("pkcs8", pkcs8, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
		const jwt = [base64url(encode(JSON.stringify({ alg: "ES256", kid: APNS_KEY_ID }))),
			base64url(encode(JSON.stringify({ iss: APNS_TEAM_ID, iat })))].join(".");
		const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, encode(jwt));
		return `bearer ${jwt}.${base64url(new Uint8Array(signature))}`;
	}

	async send(token: string, update: PushUpdate): Promise<Delivery> {
		const body = JSON.stringify(apnsPayload(update));
		if (encode(body).length > 4096) return "rejected";
		const now = Math.floor(Date.now() / 1000);
		const stale = Math.floor((update.snapshot.staleAtMs ?? Infinity) / 1000);
		const expiration = update.end ? update.timestamp + 15 * 60
			: Math.min(update.timestamp + 5 * 60, stale > update.timestamp ? stale : Infinity);
		if (expiration <= now) return "rejected";
		const host = this.env.APNS_ENVIRONMENT === "sandbox" ? "api.sandbox.push.apple.com" : "api.push.apple.com";
		try {
			const authorization = await this.token(now);
			const response = await this.request(`https://${host}/3/device/${token}`, {
				method: "POST", redirect: "manual", signal: AbortSignal.timeout(8_000),
				headers: {
					authorization, "content-type": "application/json",
					"apns-topic": `${this.env.APNS_BUNDLE_ID}.push-type.liveactivity`,
					"apns-push-type": "liveactivity", "apns-priority": update.important ? "10" : "5",
					"apns-expiration": String(expiration),
				},
				body,
			});
			if (response.ok) return "accepted";
			if (response.status >= 300 && response.status < 400) {
				await response.body?.cancel();
				return "rejected";
			}
			const data = await response.json<{ reason?: string }>().catch(() => null);
			if (response.status === 410 || data?.reason === "BadDeviceToken" || data?.reason === "DeviceTokenNotForTopic") {
				return "invalid";
			}
			if (response.status === 429) return "throttled";
			if (response.status >= 500) return "unavailable";
			// Fixed diagnostics only. APNs URLs contain ActivityKit tokens.
			console.warn("roundx.apns.rejected", { status: response.status });
			return "rejected";
		} catch {
			return "unavailable";
		}
	}
}
