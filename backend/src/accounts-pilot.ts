import { DurableObject } from "cloudflare:workers";
import { firebaseProjectId } from "../../src/types/account";
import { accountRoute } from "./accounts/routes";

interface AccountsPilotEnv {
	ACCOUNTS_DB: D1Database;
	ACCOUNTS_PILOT_LIMITER: {
		getByName(ip: string): { consume(): Promise<number> };
	};
	ACCOUNTS_PILOT_ALLOWED_IPS?: string;
	FIREBASE_AUTH_API_KEY?: string;
	FIREBASE_PROJECT_ID?: string;
}

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const notFound = () => Response.json({ error: { code: "not_found" } }, { status: 404, headers });
const requestLimit = 30;
const windowMs = 60_000;

export class AccountsPilotRateLimiter extends DurableObject {
	consume(): number {
		const now = Date.now();
		const storage = this.ctx.storage.kv;
		const recent = (storage.get<number[]>("requests") ?? []).filter((time) => time > now - windowMs);
		if (recent.length >= requestLimit) {
			return Math.ceil((Math.min(...recent) + windowMs - now) / 1000);
		}
		recent.push(now);
		storage.put("requests", recent);
		return 0;
	}
}

export default {
	async fetch(request, env): Promise<Response> {
		const ip = request.headers.get("CF-Connecting-IP");
		if (!ip || !env.ACCOUNTS_PILOT_ALLOWED_IPS?.split(",").some((allowed) => allowed.trim() === ip)) {
			return notFound();
		}

		const url = new URL(request.url);
		if (url.pathname !== "/v1/account" && (url.pathname !== "/health" || request.method !== "GET" || url.search)) {
			return notFound();
		}

		const projectId = env.FIREBASE_PROJECT_ID?.trim();
		if (!projectId || projectId === firebaseProjectId || !env.FIREBASE_AUTH_API_KEY || !env.ACCOUNTS_DB) {
			return Response.json({ error: { code: "accounts_unavailable" } }, { status: 503, headers });
		}

		try {
			const retryAfter = await env.ACCOUNTS_PILOT_LIMITER.getByName(ip).consume();
			if (retryAfter > 0) {
				return Response.json({ error: { code: "rate_limited" } }, {
					status: 429,
					headers: { ...headers, "Retry-After": retryAfter.toString() },
				});
			}
			if (url.pathname === "/health") return Response.json({ status: "ok" }, { headers });
			return await accountRoute(request, url, env, projectId);
		} catch {
			console.error("RoundX accounts pilot request failed");
			return Response.json({ error: { code: "accounts_unavailable" } }, { status: 503, headers });
		}
	},
} satisfies ExportedHandler<AccountsPilotEnv>;
