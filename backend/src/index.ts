import type { DivisionId } from "../../src/types/mma";
import type { MmaDataStore, ReadResult } from "./data-store";
import { ApiError, failures, type Failure } from "./errors";
import { divisions } from "./mma";

import { activityRoute } from "./live-activities/routes";
import { accountRoute } from "./accounts/routes";
import type { LiveActivitiesEnv } from "./live-activities/event";

export { LiveActivityEvent } from "./live-activities/event";
export { MmaDataStore } from "./data-store";

type Store = DurableObjectStub<MmaDataStore>;

const jsonHeaders = {
	"Access-Control-Allow-Origin": "*",
	"Cache-Control": "no-store",
	"X-Content-Type-Options": "nosniff",
};

function fail(failure: Failure): Response {
	const [status, message] = failures[failure.code];
	const headers = new Headers(jsonHeaders);
	if (failure.retryAt) {
		headers.set("Retry-After", String(Math.max(1, Math.ceil((failure.retryAt - Date.now()) / 1000))));
	}
	if (status === 405) headers.set("Allow", "GET");
	return Response.json({ error: { code: failure.code, message } }, { status, headers });
}

function metadata(result: { fetchedAt: number | null; stale: boolean }) {
	return {
		fetchedAt: result.fetchedAt === null ? null : new Date(result.fetchedAt).toISOString(),
		stale: result.stale,
	};
}

function respond<T>(result: ReadResult<T>, select: (data: T) => unknown = (data) => data): Response {
	if (!result.ok) return fail(result.failure);
	return Response.json({ data: select(result.data), meta: metadata(result) }, { headers: jsonHeaders });
}

function badRequest(): never {
	throw new ApiError({ code: "invalid_request" });
}

function query(url: URL, ...allowed: string[]): URLSearchParams {
	const params = url.searchParams;
	const seen = new Set<string>();
	for (const key of params.keys()) {
		if (!allowed.includes(key) || seen.has(key)) badRequest();
		seen.add(key);
	}
	return params;
}

function id(segment: string): string {
	if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,127}$/.test(segment)) badRequest();
	return segment.toLowerCase();
}

function division(value: string | null): DivisionId | undefined {
	if (value === null) return undefined;
	return divisions.find((entry) => entry === value) ?? badRequest();
}

function searchTerm(params: URLSearchParams): string {
	const term = params.get("q")?.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
	if (!term || !/^[\p{L}\p{M}\p{N} .’'-]{2,60}$/u.test(term) || !/[\p{L}\p{N}]/u.test(term)) badRequest();
	return term;
}

function pageNumber(params: URLSearchParams): string {
	const page = params.get("page") ?? "1";
	if (!/^(?:[1-9]|[1-4]\d|50)$/.test(page)) badRequest();
	return page;
}

async function events(store: Store, filter: string | null): Promise<Response> {
	if (filter === "upcoming" || filter === "past") {
		return respond(await store.readEvents(filter === "past" ? "recent" : "upcoming"));
	}
	if (filter !== null && filter !== "all") badRequest();
	const [upcoming, recent] = await Promise.all([store.readEvents("upcoming"), store.readEvents("recent")]);
	if (!upcoming.ok) return fail(upcoming.failure);
	if (!recent.ok) return fail(recent.failure);
	const byId = new Map([...upcoming.data, ...recent.data].map((event) => [event.id, event]));
	return respond({
		ok: true, data: [...byId.values()], fetchedAt: Math.min(upcoming.fetchedAt ?? 0, recent.fetchedAt ?? 0),
		stale: upcoming.stale || recent.stale,
	});
}

async function home(store: Store): Promise<Response> {
	const [upcoming, recent, live] = await Promise.all([
		store.readEvents("upcoming"), store.readEvents("recent"), store.readLive(),
	]);
	if (!upcoming.ok) return fail(upcoming.failure);
	if (!recent.ok) return fail(recent.failure);
	const now = Date.now();
	const nextCountdownEvent = upcoming.data.find((event) =>
		event.status === "upcoming" && event.dateIso !== null && Date.parse(event.dateIso) > now) ?? null;
	const featuredEvent = upcoming.data.find((event) =>
		event.status === "live" || (live.ok && live.data.events.some(({ eventId }) => eventId === event.id)))
		?? nextCountdownEvent ?? upcoming.data[0] ?? recent.data[0] ?? null;
	return Response.json({
		data: {
			featuredEvent, nextCountdownEvent,
			recentResults: recent.data.flatMap((event) => event.fights ?? []).filter((fight) => fight.result !== null).slice(0, 5),
			live: live.ok ? live.data : null,
		},
		meta: {
			upcoming: metadata(upcoming), recent: metadata(recent),
			live: live.ok ? metadata(live) : { error: live.failure.code },
		},
	}, { headers: jsonHeaders });
}

async function rafRoute(url: URL, store: Store): Promise<Response> {
	switch (url.pathname) {
		case "/v1/raf/events": {
			const filter = query(url, "filter").get("filter");
			if (filter === "upcoming") return respond(await store.readRafUpcoming());
			if (filter === "past") return respond(await store.readRafHistory());
			if (filter !== null && filter !== "all") badRequest();
			const [upcoming, history] = await Promise.all([store.readRafUpcoming(), store.readRafHistory()]);
			if (!upcoming.ok) return fail(upcoming.failure);
			if (!history.ok) return fail(history.failure);
			const events = new Map([...upcoming.data, ...history.data].map((event) => [event.id, event]));
			return respond({
				ok: true, data: [...events.values()], stale: upcoming.stale || history.stale,
				fetchedAt: Math.min(upcoming.fetchedAt ?? 0, history.fetchedAt ?? 0),
			});
		}
		case "/v1/raf/search":
			return respond(await store.readRafSearch(searchTerm(query(url, "q"))));
		case "/v1/raf/athletes":
			return respond(await store.readRafAthletes(pageNumber(query(url, "page"))));
		case "/v1/raf/h2h": {
			const params = query(url, "athlete1", "athlete2");
			const first = id(params.get("athlete1") ?? "");
			const second = id(params.get("athlete2") ?? "");
			if (first === second) badRequest();
			return respond(await store.readRafHeadToHead([first, second].sort().join(":")));
		}
		case "/v1/raf/rankings":
			query(url);
			return respond(await store.readRafRankings());
		case "/v1/raf/divisions":
			query(url);
			return respond(await store.readRafDivisions());
		case "/v1/raf/champions":
			query(url);
			return respond(await store.readRafChampions());
		case "/v1/raf/live":
			query(url);
			return respond(await store.readRafLive());
	}
	const match = url.pathname.match(/^\/v1\/raf\/(events|bouts|athletes|divisions|titles)\/([^/]+)(?:\/([^/]+))?$/);
	if (!match) return fail({ code: "not_found" });
	const [, group, identifier, section] = match;
	if (group === "events" && (!section || section === "card" || section === "results")) {
		query(url);
		return respond(await store.readRafEvent(id(identifier)), (event) => {
			if (section === "card") return event.bouts;
			if (section === "results") return event.bouts.filter((bout) => bout.result !== null);
			return event;
		});
	}
	if (group === "bouts" && (!section || section === "periods")) {
		query(url);
		return respond(await store.readRafBout(id(identifier)), (bout) => {
			if (!section) return bout;
			return {
				organization: bout.organization, discipline: bout.discipline, boutId: bout.id,
				athleteIds: bout.athletes.map(({ id }) => id), periods: bout.periods, reliable: bout.periodScoresReliable,
			};
		});
	}
	if (group === "athletes" && (!section || section === "history")) {
		if (section) {
			const page = pageNumber(query(url, "page"));
			return respond(await store.readRafAthleteHistory(id(identifier), page));
		}
		query(url);
		return respond(await store.readRafAthlete(id(identifier)));
	}
	if (!section && (group === "divisions" || group === "titles")) {
		query(url);
		const itemId = id(identifier);
		return group === "divisions" ? respond(await store.readRafDivision(itemId)) : respond(await store.readRafTitle(itemId));
	}
	return fail({ code: "not_found" });
}

async function route(url: URL, store: Store): Promise<Response> {
	if (url.pathname.startsWith("/v1/raf/")) return rafRoute(url, store);
	switch (url.pathname) {
		case "/v1/home":
			query(url);
			return home(store);
		case "/v1/events":
			return events(store, query(url, "filter").get("filter"));
		case "/v1/events/search":
			return respond(await store.searchEvents(searchTerm(query(url, "q"))));
		case "/v1/live":
			query(url);
			return respond(await store.readLive());
		case "/v1/rankings": {
			const selected = division(query(url, "division").get("division"));
			return respond(await store.readRankings(), (data) => selected ? data.filter((row) => row.division === selected) : data);
		}
		case "/v1/fighters": {
			return respond(await store.readFighters(pageNumber(query(url, "page"))));
		}
		case "/v1/fighters/search": {
			const params = query(url, "q", "division");
			const term = searchTerm(params);
			const selected = division(params.get("division"));
			return respond(await store.searchFighters(term), (data) =>
				selected ? data.filter((fighter) => fighter.division === selected) : data);
		}
	}

	const match = url.pathname.match(/^\/v1\/(events|fights|fighters)\/([^/]+)(?:\/([^/]+))?$/);
	if (!match) return fail({ code: "not_found" });
	const [, group, identifier, section] = match;
	if (group === "events" && (!section || section === "card" || section === "results")) {
		query(url);
		const eventId = id(identifier);
		if (eventId === "upcoming" || eventId === "recent") badRequest();
		return respond(await store.readEvent(eventId), (data) => {
			if (section === "card") return data.fights;
			if (section === "results") return data.fights?.filter((fight) => fight.result !== null) ?? null;
			return data;
		});
	}
	if (group === "fights" && (!section || section === "rounds")) {
		const round = query(url, ...(section === "rounds" ? ["round"] : [])).get("round");
		if (round !== null && !/^(?:[1-9]|1[0-5])$/.test(round)) badRequest();
		return respond(await store.readFight(id(identifier)), (data) => {
			if (section !== "rounds") return data;
			return round === null ? data.fight.roundStats : data.fight.roundStats.filter((entry) => entry.round === Number(round));
		});
	}
	if (group === "fighters" && (!section || section === "history")) {
		query(url);
		const fighterId = id(identifier);
		if (section === "history") return respond(await store.readHistory(fighterId));
		return respond(await store.readFighter(fighterId));
	}
	return fail({ code: "not_found" });
}

export default {
	async fetch(request, env): Promise<Response> {
		try {
			const url = new URL(request.url);
			if (url.pathname === "/v1/account") {
				const key = request.headers.get("CF-Connecting-IP") ?? "unknown";
				if (!(await env.API_RATE_LIMIT.limit({ key: `account:${key}` })).success) {
					return fail({ code: "rate_limited", retryAt: Date.now() + 60_000 });
				}
				return await accountRoute(request, url, env);
			}
			if (env.ROUNDX_ACCOUNTS_ONLY === "1" && url.pathname !== "/health") return fail({ code: "not_found" });
			if (url.pathname.startsWith("/v1/live-activities/")) return await activityRoute(request, env, url);
			if (request.method !== "GET") return fail({ code: "method_not_allowed" });
			if (url.pathname === "/health") {
				query(url);
				return Response.json({ status: "ok" }, { headers: jsonHeaders });
			}
			if (env.LIVE_ACTIVITIES_MODE === "demo") return fail({ code: "not_found" });
			if (!url.pathname.startsWith("/v1/")) return fail({ code: "not_found" });
			if (url.pathname.length > 256 || url.search.length > 512) badRequest();

			const key = request.headers.get("CF-Connecting-IP") ?? "unknown";
			if (!(await env.API_RATE_LIMIT.limit({ key })).success) {
				return fail({ code: "rate_limited", retryAt: Date.now() + 60_000 });
			}
			return await route(url, env.MMA_DATA.getByName("cito-ufc-v1"));
		} catch (error) {
			if (error instanceof ApiError) return fail(error.failure);
			console.error("RoundX request failed");
			return fail({ code: "internal_error" });
		}
	},
} satisfies ExportedHandler<LiveActivitiesEnv>;
