import { firebaseProjectId } from "../../src/types/account";
import { accountRoute } from "./accounts/routes";
import { AccountsPilotRateLimiter } from "./accounts-pilot";

export { AccountsPilotRateLimiter as AccountsRateLimiter };

interface ProductionAccountsEnv {
	ACCOUNTS_DB: D1Database;
	ACCOUNTS_RATE_LIMIT: RateLimit;
	ACCOUNTS_LIMITER: DurableObjectNamespace<AccountsPilotRateLimiter>;
	ACCOUNTS_ALLOWED_IPS?: string;
	FIREBASE_AUTH_API_KEY?: string;
	FIREBASE_PROJECT_ID?: string;
}

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

function unavailable() {
	return Response.json({ error: { code: "accounts_unavailable" } }, { status: 503, headers });
}

function rateLimited(seconds: number) {
	return Response.json({ error: { code: "rate_limited" } }, {
		status: 429,
		headers: { ...headers, "Retry-After": String(seconds) },
	});
}

export default {
	async fetch(request, env): Promise<Response> {
		const ip = request.headers.get("CF-Connecting-IP");
		const url = new URL(request.url);
		const health = url.pathname === "/health" && request.method === "GET" && !url.search;
		if (!ip || !env.ACCOUNTS_ALLOWED_IPS?.split(",").some((allowed) => allowed.trim() === ip)
			|| (!health && url.pathname !== "/v1/account")) {
			return Response.json({ error: { code: "not_found" } }, { status: 404, headers });
		}
		if (env.FIREBASE_PROJECT_ID !== firebaseProjectId || !env.FIREBASE_AUTH_API_KEY || !env.ACCOUNTS_DB) {
			return unavailable();
		}

		try {
			if (!(await env.ACCOUNTS_RATE_LIMIT.limit({ key: ip })).success) return rateLimited(60);
			const retryAfter = await env.ACCOUNTS_LIMITER.getByName(ip).consume();
			if (retryAfter > 0) return rateLimited(retryAfter);
			if (health) return Response.json({ status: "ok" }, { headers });
			return await accountRoute(request, url, env, firebaseProjectId);
		} catch {
			console.error("RoundX production accounts request failed");
			return unavailable();
		}
	},
} satisfies ExportedHandler<ProductionAccountsEnv>;
