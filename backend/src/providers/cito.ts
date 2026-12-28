import { ApiError, type Failure } from "../errors";
import type { MmaProvider } from "../mma";
import { UFC } from "../organizations";
import * as decode from "./cito-decode";

const BASE_URL = "https://api.citoapi.com/api/v1";
const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;

export interface QuotaReceipt {
	periodEnd: number | null;
	creditsRemaining: number | null;
	creditsUsed: number | null;
	pauseUntil: number | null;
}

function unsignedHeader(headers: Headers, name: string): number | null {
	const value = headers.get(name);
	if (!value || !/^\d+$/.test(value)) return null;
	const parsed = Number(value);
	return Number.isSafeInteger(parsed) ? parsed : null;
}

async function readJson(response: Response): Promise<unknown> {
	if (!response.body) return null;
	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	const parts: string[] = [];
	let length = 0;
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			length += value.byteLength;
			if (length > MAX_RESPONSE_BYTES) {
				await reader.cancel();
				return null;
			}
			parts.push(decoder.decode(value, { stream: true }));
		}
		parts.push(decoder.decode());
		return JSON.parse(parts.join(""));
	} catch {
		return null;
	} finally {
		reader.releaseLock();
	}
}

function classifyError(status: number, code: string | null, retryAt: number): Failure {
	if (status === 401 || status === 402 || code === "API_KEY_REVOKED") return { code: "upstream_unavailable", retryAt };
	if (code === "HISTORICAL_ARCHIVE_CAP_EXCEEDED" || code === "HISTORY_WINDOW_EXCEEDED" || status === 403) {
		return { code: "coverage_unavailable" };
	}
	if (status === 429) return { code: "quota_limited", retryAt };
	if (status === 404) return { code: "not_found" };
	return { code: "upstream_unavailable" };
}

export function createCitoClient(
	organization: string,
	apiKey: string,
	observeQuota: (receipt: QuotaReceipt & { status: number; freePlan: boolean }) => void,
	request: typeof fetch = fetch,
) {
	return async (path: string, params?: Record<string, string>) => {
		if (!apiKey) throw new ApiError({ code: "upstream_unavailable" });
		const url = new URL(`${BASE_URL}/${organization}${path}`);
		if (params) url.search = new URLSearchParams(params).toString();
		let response: Response;
		let body: unknown;
		const controller = new AbortController();
		const timeout = setTimeout(() => controller.abort(), 5_000);
		try {
			response = await request(url, {
				headers: { accept: "application/json", "x-api-key": apiKey },
				redirect: "manual",
				signal: controller.signal,
			});
			body = await readJson(response);
		} catch {
			throw new ApiError({ code: "upstream_unavailable" });
		} finally {
			clearTimeout(timeout);
		}
		const headers = response.headers;
		const now = Date.now();
		const periodEnd = (unsignedHeader(headers, "x-ratelimit-monthly-reset") ?? 0) * 1000 || null;
		const retryAfter = unsignedHeader(headers, "retry-after");
		const retryAt = retryAfter === null
			? Math.max(now + 60_000, (unsignedHeader(headers, "x-ratelimit-reset") ?? 0) * 1000)
			: now + Math.max(retryAfter, 1) * 1000;

		const payload = decode.optionalObject(body);
		const errorCode = decode.text(decode.optionalObject(payload?.error)?.code);
		let pauseUntil: number | null = null;
		if (response.status === 429 && errorCode !== "HISTORICAL_ARCHIVE_CAP_EXCEEDED") {
			pauseUntil = errorCode === "MONTHLY_LIMIT_REACHED" ? Math.max(periodEnd ?? 0, retryAt) : retryAt;
		}
		if ([401, 402].includes(response.status) || errorCode === "API_KEY_REVOKED"
			|| (organization === UFC.organization && errorCode === "GAME_NOT_INCLUDED")) {
			pauseUntil = now + 60 * 60_000;
		}
		observeQuota({
			status: response.status,
			freePlan: headers.get("x-cito-tier") === "FREE",
			periodEnd,
			creditsRemaining: unsignedHeader(headers, "x-cito-credits-remaining")
				?? unsignedHeader(headers, "x-ratelimit-monthly-remaining"),
			creditsUsed: unsignedHeader(headers, "x-cito-credits-used"),
			pauseUntil,
		});
		if (!response.ok) throw new ApiError(classifyError(response.status, errorCode, pauseUntil ?? retryAt));
		if (payload?.success !== true || payload.data == null) decode.invalidData();
		return { data: payload.data, meta: decode.optionalObject(payload.meta) ?? {} };
	};
}

export type CitoClient = ReturnType<typeof createCitoClient>;

export async function readCitoLiveBout(get: CitoClient, id: string) {
	const { data, meta } = await get(`/live/${encodeURIComponent(id)}`);
	return decode.live({ liveBouts: [data] }, meta);
}

export function createCitoProvider(get: CitoClient): MmaProvider {
	return {
		upcoming: async () => decode.list((await get("/events/upcoming", { includeBouts: "true", limit: "12" })).data).map(decode.event),
		recent: async () => decode.list((await get("/events/recent", { includeBouts: "true", limit: "5" })).data).map(decode.event),
		eventSearch: async (query) => {
			const { data } = await get("/search", { q: query });
			const found = new Map<string, ReturnType<typeof decode.event>>();
			for (const item of decode.list(decode.object(data).events)) {
				const event = decode.event({ ...decode.object(item), bouts: null });
				if (!event.dateIso || Date.parse(event.dateIso) >= Date.now()) continue;
				if (event.status !== "completed" && event.status !== "unknown") continue;
				if (!found.has(event.id)) found.set(event.id, event);
				if (found.size === 20) break;
			}
			return [...found.values()];
		},
		event: async (id) => decode.event((await get(`/events/${encodeURIComponent(id)}`)).data),
		fight: async (id) => {
			const row = decode.object((await get(`/bouts/${encodeURIComponent(id)}`)).data);
			const event = decode.eventSummary(decode.object(row.event));
			return { fight: decode.fight(row, event.id), event };
		},
		rankings: async () => decode.rankings((await get("/rankings/media", { limit: "250" })).data),
		fighters: async (page) => {
			const { data, meta } = await get("/fighters", { active: "true", page, limit: "50" });
			return { fighters: decode.list(data).map(decode.fighter), nextPage: decode.number(meta.nextPage) };
		},
		search: async (query) => {
			const { data } = await get("/search", { q: query });
			return decode.list(decode.object(data).fighters).slice(0, 30).map(decode.fighter);
		},
		fighter: async (id) => decode.fighter((await get(`/fighters/${encodeURIComponent(id)}`)).data),
		history: async (id) => {
			const { data, meta } = await get(`/fighters/${encodeURIComponent(id)}/career`, { limit: "50" });
			return decode.history(data, meta);
		},
		live: async () => {
			const { data, meta } = await get("/live");
			return decode.live(data, meta);
		},
	};
}
