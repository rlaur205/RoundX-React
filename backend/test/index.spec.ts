import { evictDurableObject, reset, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import worker from "../src/index";
import type { Fight, MmaEvent } from "../src/mma";
import { event as decodeEvent, fight as decodeFight, fighter as decodeFighter } from "../src/providers/cito-decode";
import { DAY, HOUR, MINUTE, Quota } from "../src/quota";
import { cards, citoCard, officialPages } from "./card-fixtures";
import { completedFight, fighter, mediaRankings, pastEvent, scheduledEvent, upstream } from "./fixtures";
import { rafAthlete, rafBout, rafPast, rafScheduled, rafTitle } from "./raf-fixtures";

declare module "cloudflare:workers" {
	// eslint-disable-next-line @typescript-eslint/no-empty-object-type
	interface ProvidedEnv extends Env {}
}

const request = (path: string, ip = "192.0.2.1") => exports.default.fetch(`https://roundx.test${path}`, {
	headers: { "CF-Connecting-IP": ip },
});

const store = () => env.MMA_DATA.getByName("cito-ufc-v1");
const outbound = new Map<string, () => Response | Promise<Response>>();
const calls: string[] = [];
const official = new Map<string, string>();
const officialCalls: string[] = [];
let rankingsFeed: (() => Response) | undefined;
let rankingsFeedCalls = 0;

beforeEach(() => {
	rankingsFeed = undefined;
	rankingsFeedCalls = 0;
	outbound.clear();
	official.clear();
	calls.length = 0;
	officialCalls.length = 0;
	vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
		const req = new Request(input, init);
		const url = new URL(req.url);
		if (url.href === "https://rankings.example.test/raf") {
			expect(req.headers.has("x-api-key")).toBe(false);
			rankingsFeedCalls++;
			if (!rankingsFeed) throw new Error("Unexpected rankings request");
			return rankingsFeed();
		}
		if (url.origin === "https://www.ufcespanol.com" || url.origin === "https://www.ufc.com") {
			expect(req.headers.has("x-api-key")).toBe(false);
			expect(req.redirect).toBe("manual");
			officialCalls.push(url.pathname);
			const html = official.get(url.pathname);
			return html ? new Response(html, { headers: { "content-type": "text/html" } }) : new Response(null, { status: 404 });
		}
		expect(url.origin).toBe("https://api.citoapi.com");
		expect(req.headers.get("x-api-key")).toBe("fixture-key");
		expect(req.method).toBe("GET");
		expect(req.redirect).toBe("manual");
		const path = url.pathname + url.search;
		calls.push(path);
		const reply = outbound.get(path);
		if (!reply) throw new Error("Unexpected outbound request");
		return reply();
	});
});

afterEach(async () => {
	await reset();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

const upcoming = "/api/v1/ufc/events/upcoming?includeBouts=true&limit=12";
const recent = "/api/v1/ufc/events/recent?includeBouts=true&limit=5";
const rankings = "/api/v1/ufc/rankings/media?limit=250";
const live = "/api/v1/ufc/live";

describe("Official UFC cards", () => {
	it("restores missing photos from existing cached fighter data without refreshing Cito", async () => {
		const fixture = cards[0];
		const legacy = decodeEvent(citoCard(fixture));
		const target = legacy.fights![0].redFighter!;
		const photo = "https://photos.example/cached.png";
		await runInDurableObject(store(), (_object, state) => {
			const now = Date.now();
			for (const [key, data] of [
				["event:" + legacy.id, legacy],
				["fighter:" + target.id, { ...target, photoUrl: photo }],
			] as const) {
				const value = { data, fetchedAt: now, freshUntil: now + DAY, staleUntil: now + 7 * DAY };
				state.storage.sql.exec("INSERT INTO cache VALUES (?, ?, ?)", key, JSON.stringify({ value }), value.staleUntil);
			}
		});
		for (const [path, html] of officialPages(fixture)) official.set(path, html);
		const { data } = await (await request("/v1/events/" + legacy.id)).json<{ data: MmaEvent }>();
		expect(data.fights?.find((fight) => fight.redFighter?.id === target.id)?.redFighter?.photoUrl).toBe(photo);
		expect(calls).toEqual([]);
	});

	it.each(cards)("uses the official $slug positions, titles and start time", async (fixture) => {
		const eventPath = "/v1/events/" + fixture.citoSlug;
		const cito = citoCard(fixture);
		const bouts = cito.bouts.map((bout) => ({
			...bout,
			fighters: bout.fighters.map((fighter) => ({
				...fighter,
				imageUrl: fixture.positioned ? "https://photos.example/" + fighter.fighterSlug : null,
				profile: { headshotUrl: "https://photos.example/headshot/" + fighter.fighterSlug },
			})),
		}));
		outbound.set("/api/v1/ufc/events/" + fixture.citoSlug, () => upstream({ ...cito, bouts }));
		for (const [path, html] of officialPages(fixture)) official.set(path, html);
		const [detail, card] = await Promise.all([request(eventPath), request(eventPath + "/card")]);
		const { data } = await detail.json<{ data: MmaEvent }>();
		expect(data).toMatchObject({
			dateIso: new Date(Number(fixture.mainTime) * 1000).toISOString(),
			eventTimeZone: "America/New_York",
		});
		const expected = fixture.sections.flatMap(({ bouts }, index) => bouts.map(([id, , , title], position) => ({
			id: "bout-" + id,
			order: (index + 1) * 1000 + position + 1,
			segment: ["main", "prelims", "early_prelims"][index],
			isMainEvent: index === 0 && position === 0,
			isCoMainEvent: index === 0 && position === 1,
			isTitleFight: Boolean(title),
			redFighter: { photoUrl: "https://photos.example/" + (fixture.positioned ? "" : "headshot/") + "fighter-" + id + "-0" },
		})));
		expect(data.fights).toMatchObject(expected);
		expect(await card.json()).toMatchObject({ data: expected });
		if (fixture.status === "completed") {
			expect(await (await request(eventPath + "/results")).json()).toMatchObject({ data: expected });
		}
		expect(calls).toEqual(["/api/v1/ufc/events/" + fixture.citoSlug]);
		expect(officialCalls).toEqual(officialPages(fixture).map(([path]) => path));
	});

	it("corrects previously cached historical fights and shares official metadata with search after eviction", async () => {
		const fixture = cards[0];
		const cito = citoCard(fixture);
		const legacy = decodeEvent(cito);
		const key = "event:" + legacy.id;
		legacy.eventTimeZone = undefined;
		for (const bout of legacy.fights ?? []) {
			delete bout.providerBoutId;
			delete bout.isMainEvent;
			delete bout.isCoMainEvent;
			bout.segment = "main";
			bout.isTitleFight = false;
		}
		await runInDurableObject(store(), (_object, state) => {
			const fetchedAt = Date.now();
			const value = { data: legacy, fetchedAt, freshUntil: fetchedAt + DAY, staleUntil: fetchedAt + 7 * DAY };
			state.storage.sql.exec("INSERT INTO cache VALUES (?, ?, ?)", key, JSON.stringify({ value }), value.staleUntil);
		});
		for (const [path, html] of officialPages(fixture)) official.set(path, html);
		expect(await (await request("/v1/events/" + legacy.id)).json()).toMatchObject({
			data: {
				dateIso: "2024-04-14T02:00:00.000Z",
				fights: expect.arrayContaining([
					expect.objectContaining({ id: "bout-11234", isMainEvent: true, isTitleFight: true }),
					expect.objectContaining({ id: "bout-11190", segment: "early_prelims", isMainEvent: false }),
				]),
			},
		});
		expect(calls).toEqual([]);

		await evictDurableObject(store());
		official.clear();
		const search = "/api/v1/ufc/search?q=ufc+300";
		outbound.set(search, () => upstream({ events: [{ ...cito, bouts: null }] }));
		expect(await (await request("/v1/events/search?q=UFC%20300")).json()).toMatchObject({
			data: [{ id: legacy.id, dateIso: "2024-04-14T02:00:00.000Z", fights: null }],
		});
		expect((await request("/v1/events/" + legacy.id + "/results")).status).toBe(200);
		expect(calls).toEqual([search]);
		expect(officialCalls).toEqual(officialPages(fixture).map(([path]) => path));
	});

	it("leaves historical placeholders unclassified when the official card is unavailable", async () => {
		const fixture = cards[0];
		outbound.set("/api/v1/ufc/events/" + fixture.citoSlug, () => upstream(citoCard(fixture)));
		const response = await request("/v1/events/" + fixture.citoSlug + "/card");
		const { data } = await response.json<{ data: Fight[] }>();
		expect(data).toHaveLength(13);
		for (const entry of data) {
			expect(entry).toMatchObject({ segment: null, order: null, isMainEvent: false, isCoMainEvent: false, isTitleFight: null });
		}
	});

	it("does not promote the next fight or a conflicting Cito bout when the official main is missing", async () => {
		const fixture = cards[2];
		const raw = citoCard(fixture);
		const missingMain = raw.bouts.shift()!;
		raw.bouts.push({ ...missingMain, id: "rescheduled", dataId: "99", fighters: [] });
		outbound.set("/api/v1/ufc/events/" + fixture.citoSlug, () => upstream(raw));
		for (const [path, html] of officialPages(fixture)) official.set(path, html);
		const { data } = await (await request("/v1/events/" + fixture.citoSlug + "/card")).json<{ data: Fight[] }>();
		expect(data[0]).toMatchObject({ id: "bout-13208", isMainEvent: false, isCoMainEvent: true });
		expect(data.some(({ isMainEvent }) => isMainEvent)).toBe(false);
		expect(data.at(-1)).toMatchObject({ id: "rescheduled", segment: null, order: null });
	});

	it("opens the live window during official prelims even when Cito reports a different start", async () => {
		const fixture = cards[2];
		vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-12T21:45:00Z"));
		const raw = { ...citoCard(fixture), status: "scheduled", startsAt: "2026-12-13T02:00:00Z" };
		outbound.set(upcoming, () => upstream([raw]));
		outbound.set(live, () => upstream({ events: [], liveBouts: [] }));
		for (const [path, html] of officialPages(fixture)) official.set(path, html);
		expect(await (await request("/v1/live")).json()).toMatchObject({ data: { state: "idle" } });
		expect(await (await request("/v1/events?filter=upcoming")).json()).toMatchObject({
			data: [{ prelimsDateIso: "2026-12-13T00:00:00.000Z", earlyPrelimsDateIso: "2026-12-12T22:00:00.000Z" }],
		});
		expect(calls).toEqual([upcoming, live]);
	});
});

describe("RoundX Worker", () => {
	it("uses available fighter photos in fight detail, rankings and profile responses", async () => {
		const photo = "https://photos.example/luna.png";
		const invalid = "https://";
		outbound.set("/api/v1/ufc/bouts/13579", () => upstream({
			...completedFight, event: pastEvent,
			fighters: [
				{ ...completedFight.fighters[0], imageUrl: invalid, profile: { headshotUrl: photo } },
				completedFight.fighters[1],
			],
		}));
		outbound.set(rankings, () => upstream([
			{ ...mediaRankings[0], imageUrl: invalid, fighter: { imageUrl: photo } },
		]));
		outbound.set("/api/v1/ufc/fighters/luna-reyes", () => upstream({
			...fighter, headshotUrl: invalid, imageUrl: photo,
		}));
		expect(await (await request("/v1/fights/13579")).json()).toMatchObject({
			data: { fight: { redFighter: { photoUrl: photo }, blueFighter: { photoUrl: null } } },
		});
		expect(await (await request("/v1/rankings")).json()).toMatchObject({
			data: [{ champion: { photoUrl: photo } }],
		});
		expect(await (await request("/v1/fighters/luna-reyes")).json()).toMatchObject({ data: { photoUrl: photo } });
		expect(calls).toEqual(["/api/v1/ufc/bouts/13579", rankings, "/api/v1/ufc/fighters/luna-reyes"]);
	});

	it("validates routes and parameters before calling the provider", async () => {
		for (const path of [
			"/v1/events?filter=past&filter=upcoming", "/v1/fights/%2fadmin",
			"/v1/events/upcoming", "/v1/fights/13579/rounds?round=0",
			"/v1/rankings?division=bantam", "/v1/fighters?page=51",
			"/v1/fighters/search?q=+", "/v1/live?endpoint=%2Fufc",
		]) {
			expect((await request(path)).status).toBe(400);
		}
		expect((await request("/v1/proxy")).status).toBe(404);
		expect((await exports.default.fetch("https://roundx.test/health", { method: "POST" })).headers.get("Allow")).toBe("GET");
		expect(await (await request("/health")).json()).toEqual({ status: "ok" });
		expect(calls).toEqual([]);
	});

	it("returns 429 for an exhausted client limit without reaching Cito", async () => {
		const response = await worker.fetch(new Request("https://roundx.test/v1/events"), {
			...env,
			API_RATE_LIMIT: { limit: async () => ({ success: false }) },
		});
		expect(response.status).toBe(429);
		expect(response.headers.get("Retry-After")).toBe("60");
		expect(calls).toEqual([]);
	});

	it("assembles home and reuses the bundled card for detail, card and results", async () => {
		outbound.set(upcoming, () => upstream([scheduledEvent(Date.now() + DAY)]));
		outbound.set(recent, () => upstream([{ ...pastEvent, bouts: [completedFight] }]));
		const response = await request("/v1/home");
		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({
			data: {
				nextCountdownEvent: { id: "ufc-901" }, featuredEvent: { id: "ufc-901" },
				recentResults: [{ id: "13579" }], live: { state: "outside_event_window" },
			},
			meta: { recent: { stale: false }, upcoming: { stale: false } },
		});
		expect(await (await request("/v1/events/ufc-900")).json()).toMatchObject({ data: { id: "ufc-900" } });
		expect(await (await request("/v1/events/ufc-900/card")).json()).toMatchObject({ data: [{ id: "13579" }] });
		expect(await (await request("/v1/events/ufc-900/results")).json()).toMatchObject({
			data: [{ result: { winnerCorner: "red", method: "SUB", round: 2 } }],
		});
		expect((await request("/v1/events?filter=all")).status).toBe(200);
		expect(calls).toEqual([upcoming, recent]);
	});

	it("shares fight detail and round stats, preserving missing metrics and genuine zeros", async () => {
		const path = "/api/v1/ufc/bouts/13579";
		outbound.set(path, () => upstream({ ...completedFight, event: pastEvent }));
		const [detail, rounds] = await Promise.all([
			request("/v1/fights/13579"),
			request("/v1/fights/13579/rounds?round=2", "192.0.2.2"),
		]);
		expect(await detail.json()).toMatchObject({
			data: { fight: { liveTrackingId: "ufc-13579" }, event: { id: "ufc-900" } },
		});
		expect(await rounds.json()).toMatchObject({
			data: [{
				round: 2,
				red: { sigStrikesLanded: 5, takedownsLanded: 0, controlTimeSeconds: 62, sigStrikesTarget: { leg: null } },
				blue: { sigStrikesLanded: 0, takedownsLanded: null, controlTimeSeconds: null },
			}],
		});
		expect(await (await request("/v1/fights/13579/rounds?round=1")).json()).toMatchObject({ data: [] });
		expect(calls).toEqual([path]);
	});

	it.each<{ cache: string; fresh: string[]; expired: string[] }>([
		{ cache: "complete", fresh: ["luna-reyes", "maria-sol"], expired: [] },
		{ cache: "partial", fresh: ["luna-reyes"], expired: [] },
		{ cache: "expired", fresh: [], expired: ["luna-reyes", "maria-sol"] },
		{ cache: "empty", fresh: [], expired: [] },
	])("enriches the fight from $cache profile cache without calling Cito", async ({ fresh, expired }) => {
		const event = decodeEvent(pastEvent);
		const fight = decodeFight(completedFight, event.id);
		await runInDurableObject(store(), (_object, state) => {
			const now = Date.now();
			const seed = (key: string, data: unknown, freshUntil: number) => {
				const value = { data, fetchedAt: now - 2 * DAY, freshUntil, staleUntil: now + DAY };
				state.storage.sql.exec("INSERT INTO cache VALUES (?, ?, ?)", key, JSON.stringify({ value }), value.staleUntil);
			};
			seed("fight:13579", { fight, event }, now + DAY);
			for (const slug of [...fresh, ...expired]) {
				const profile = decodeFighter({ ...fighter, slug, age: 30, stance: "Southpaw", record: { wins: 0, losses: 2 } });
				seed("fighter:" + slug, profile, fresh.includes(slug) ? now + DAY : now - MINUTE);
			}
		});

		const response = await request("/v1/fights/13579");
		expect(response.status).toBe(200);
		const { data } = await response.json<{ data: Record<string, unknown> }>();
		expect(data).toMatchObject({ fight: { id: "13579" }, event: { id: "ufc-900" } });
		if (fresh.length) {
			expect(data.comparisonProfiles).toEqual(fresh.map((id) => ({
				id, age: 30, heightCm: 165.1, reachCm: null, stance: "Southpaw",
				record: { wins: 0, losses: 2, draws: null },
			})));
		} else {
			expect(data).not.toHaveProperty("comparisonProfiles");
		}
		expect(calls).toEqual([]);
	});

	it("coalesces ranking filters, keeps ties and persists the cache after eviction", async () => {
		outbound.set(rankings, () => upstream(mediaRankings));
		const filtered = await request("/v1/rankings?division=women_flyweight");
		expect(await filtered.json()).toMatchObject({
			data: [{
				champion: { id: "luna-reyes" }, gender: "women",
				entries: [{ rank: 1, delta: -1 }, { rank: 1, delta: 1 }],
			}],
		});
		await evictDurableObject(store());
		expect((await request("/v1/rankings")).status).toBe(200);
		expect(calls).toEqual([rankings]);
	});

	it("normalizes fighter profiles, reuses search variants and discloses history coverage", async () => {
		outbound.set("/api/v1/ufc/fighters/luna-reyes", () => upstream(fighter));
		outbound.set("/api/v1/ufc/fighters?active=true&page=1&limit=50", () => upstream([fighter], { nextPage: 2 }));
		outbound.set("/api/v1/ufc/search?q=luna+reyes", () => upstream({ fighters: [fighter], events: [], bouts: [] }));
		outbound.set("/api/v1/ufc/fighters/luna-reyes/career?limit=50", () => upstream({
			fights: [{
				date: "2026-12-12", opponent: { name: "María Sol" }, event: { name: "UFC 900" },
				boutId: "13579", result: "W", method: "Submission", round: 2, titleFight: false,
			}],
		}, { hasMore: true, historyWindow: { days: 30 } }));

		expect(await (await request("/v1/fighters/Luna-Reyes")).json()).toMatchObject({
			data: {
				heightCm: 165.1, stance: null, record: { draws: null, noContests: 0 },
				winDistribution: { subWins: 4 }, careerStats: { strikingAccuracyPct: 52, strikingDefensePct: null },
			},
		});
		expect(await (await request("/v1/fighters")).json()).toMatchObject({ data: { nextPage: 2 } });
		expect(await (await request("/v1/fighters/search?q=%20LUNA%20%20Reyes&division=lightweight")).json()).toMatchObject({ data: [] });
		expect(await (await request("/v1/fighters/search?q=luna+reyes")).json()).toMatchObject({ data: [{ id: "luna-reyes" }] });
		expect(await (await request("/v1/fighters/luna-reyes/history")).json()).toMatchObject({
			data: { fights: [{ fightId: "13579", result: "W" }], historyWindowDays: 30, hasMore: true },
		});
		expect(calls).toHaveLength(4);
	});

	it("refreshes one shared live feed inside the event window and marks stale data on failure", async () => {
		const now = Date.now();
		const clock = vi.spyOn(Date, "now").mockReturnValue(now);
		outbound.set(upcoming, () => upstream([scheduledEvent(now - MINUTE)]));
		outbound.set(live, () => upstream({
			events: [{ eventSlug: "ufc-901", status: "live" }],
			liveBouts: [{ boutId: "ufc-13579", status: "live", currentRound: 2, currentTime: "2:15" }],
		}, { lagSeconds: 60, recommendedPollSeconds: 10 }));

		const snapshots = await Promise.all([request("/v1/live"), request("/v1/live", "192.0.2.2")]);
		for (const response of snapshots) {
			expect(await response.json()).toMatchObject({
				data: { state: "tracking", providerLagSeconds: 60, liveFights: [{ clock: "2:15" }] },
				meta: { stale: false },
			});
		}
		clock.mockReturnValue(now + 7 * MINUTE);
		outbound.set(live, () => new Response("provider detail", { status: 503 }));
		const stale = await request("/v1/live");
		expect(stale.status).toBe(200);
		expect(await stale.json()).toMatchObject({ meta: { stale: true, fetchedAt: new Date(now).toISOString() } });
		expect((await request("/v1/live")).status).toBe(200);
		expect(calls).toEqual([upcoming, live, live]);
	});

	it("searches historical event metadata once and retrieves a completed card on demand", async () => {
		const path = "/api/v1/ufc/search?q=ufc+300";
		const detail = "/api/v1/ufc/events/ufc-300-pereira-vs-hill";
		const historical = {
			...pastEvent, slug: "ufc-300-pereira-vs-hill", title: "UFC 300",
			startsAt: "2024-04-13T22:00:00Z",
		};
		outbound.set(path, () => upstream({
			fighters: [], bouts: [],
			events: [historical, historical, scheduledEvent(Date.now() + DAY)],
		}));
		outbound.set(detail, () => upstream({
			...historical, bouts: [{ ...completedFight, roundStats: [] }],
		}));

		expect((await request("/v1/events/search?q=a")).status).toBe(400);
		expect((await request("/v1/events/search?q=ufc&q=300")).status).toBe(400);
		const [a, b] = await Promise.all([
			request("/v1/events/search?q=UFC%20%20300"),
			request("/v1/events/search?q=ufc+300", "192.0.2.2"),
		]);
		for (const response of [a, b]) {
			expect(response.status).toBe(200);
			expect(await response.json()).toMatchObject({ data: [{ id: historical.slug, fights: null }] });
		}
		await evictDurableObject(store());
		expect((await request("/v1/events/search?q=ufc+300")).status).toBe(200);
		expect(calls).toEqual([path]);
		expect(await (await request("/v1/events/" + historical.slug)).json()).toMatchObject({
			data: { fights: [{ result: { method: "SUB" }, roundStats: [] }] },
		});
		expect((await request("/v1/events/" + historical.slug + "/results")).status).toBe(200);
		expect(calls).toEqual([path, detail]);
	});

	it("allows recent data when Cito denies deep history", async () => {
		outbound.set("/api/v1/ufc/bouts/old-bout", () => Response.json({
			success: false, error: { code: "HISTORICAL_ARCHIVE_CAP_EXCEEDED" },
		}, { status: 429, headers: { "Retry-After": "3600" } }));
		outbound.set(recent, () => upstream([{ ...pastEvent, bouts: [] }]));

		expect(await (await request("/v1/fights/old-bout")).json()).toMatchObject({
			error: { code: "coverage_unavailable" },
		});
		expect((await request("/v1/events?filter=past")).status).toBe(200);
		expect(calls).toEqual(["/api/v1/ufc/bouts/old-bout", recent]);
	});

	it("caches misses and safely rejects malformed data and quota exhaustion", async () => {
		const missing = "/api/v1/ufc/fighters/missing";
		outbound.set(missing, () => Response.json({ error: { message: "internal URL" } }, { status: 404 }));
		expect((await request("/v1/fighters/missing")).status).toBe(404);
		expect((await request("/v1/fighters/missing")).status).toBe(404);
		outbound.set(rankings, () => upstream({ upstreamDebug: "private" }));
		const malformed = await request("/v1/rankings");
		expect(malformed.status).toBe(502);
		expect(await malformed.text()).not.toContain("private");

		const resetAt = Math.floor((Date.now() + HOUR) / 1000);
		outbound.set(upcoming, () => Response.json({
			success: false, error: { code: "MONTHLY_LIMIT_REACHED", message: "private quota details" },
		}, { status: 429, headers: { "Retry-After": "3600", "X-RateLimit-Monthly-Reset": String(resetAt) } }));
		const limited = await request("/v1/events?filter=upcoming");
		expect(limited.status).toBe(503);
		expect(await limited.text()).not.toContain("private");
		expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(3500);
		await evictDurableObject(store());
		expect((await request("/v1/events?filter=past")).status).toBe(503);
		expect(calls).toEqual([missing, rankings, upcoming]);
	});
});

describe("Quota accounting", () => {
	it("reserves credits atomically, uses the key's reset date and preserves core capacity", async () => {
		await runInDurableObject(store(), (_object, state) => {
			const now = Date.now();
			const quota = new Quota(state.storage.kv, 4);
			quota.reserve("fight", now);
			expect(() => quota.reserve("fighter", now)).toThrow("quota_limited");
			quota.reserve("live", now);
			quota.observe("live", {
				periodEnd: now + DAY, creditsRemaining: 1, creditsUsed: 1, pauseUntil: null,
			}, now);
			quota.reserve("upcoming", now);
			expect(() => quota.reserve("recent", now)).toThrow("quota_limited");
			expect(() => quota.reserve("recent", now + DAY)).not.toThrow();
		});
	});

	it("does not carry over previous spending when the key resets during a call", async () => {
		await runInDurableObject(store(), (_object, state) => {
			const now = Date.now();
			const quota = new Quota(state.storage.kv, 3);
			quota.reserve("upcoming", now);
			quota.observe("upcoming", {
				periodEnd: now + MINUTE, creditsRemaining: 2, creditsUsed: 1, pauseUntil: null,
			}, now);
			quota.reserve("recent", now + MINUTE - 1);
			quota.observe("recent", {
				periodEnd: now + DAY, creditsRemaining: 2, creditsUsed: 1, pauseUntil: null,
			}, now + MINUTE);
			quota.reserve("upcoming", now + 2 * MINUTE);
			expect(() => quota.reserve("rankings", now + 2 * MINUTE)).not.toThrow();
		});
	});

	it("enforces the total and minute limits when quota headers are absent", async () => {
		await runInDurableObject(store(), (_object, state) => {
			const now = Date.now();
			const quota = new Quota(state.storage.kv, 11);
			for (let i = 0; i < 10; i++) quota.reserve("upcoming", now);
			expect(() => quota.reserve("recent", now)).toThrow("quota_limited");
			quota.reserve("recent", now + MINUTE);
			expect(() => quota.reserve("rankings", now + 2 * MINUTE)).toThrow("quota_limited");
		});
	});
});

describe("RAF backend", () => {
	const api = "/v1/raf";
	const cito = "/api/v1/raf";
	const schedule = cito + "/events?status=scheduled%2Clive&limit=50";
	const identity = { organization: "raf", discipline: "freestyle_wrestling" };
	const payload = async (path: string) => {
		const response = await request(api + path);
		expect(response.status).toBe(200);
		return response.json<{ data: unknown; meta: unknown }>();
	};

	it("lists upcoming and archived events through a shared catalog", async () => {
		outbound.set(schedule, () => upstream([rafScheduled]));
		outbound.set(cito + "/coverage", () => upstream({ events: [
			{ ...rafPast, slug: "raf01", name: "RAF 01", date: "2025-08-30", bouts: 10, completed: 10 },
			rafScheduled,
		] }));
		expect(await payload("/events")).toMatchObject({ data: [
			{ ...identity, id: "raf17", startsAt: rafScheduled.startsAt },
			{ ...identity, id: "raf01", date: "2025-08-30", boutCount: 10 },
		] });
		expect(await payload("/events?filter=past")).toMatchObject({ data: [{ id: "raf01" }] });
		expect(await payload("/events?filter=upcoming")).toMatchObject({ data: [{ id: "raf17" }] });
		expect(calls).toEqual([schedule, cito + "/coverage"]);
	});

	it("deduplicates the historical event, card and results and keeps wrestling scoring on the bout", async () => {
		const eventPath = "/events/" + rafPast.slug;
		const boutPath = "/bouts/" + rafBout.boutId;
		const card = [rafBout, { ...rafBout, boutId: "raf13--other-bout", status: "scheduled", result: null }];
		outbound.set(cito + eventPath + "/bouts", () => upstream(card, { event: rafPast }));
		const [event, cardResponse, results] = await Promise.all([
			payload(eventPath), payload(eventPath + "/card"), payload(eventPath + "/results"),
		]);
		expect(event).toMatchObject({ data: { ...identity, id: rafPast.slug, bouts: [{ id: rafBout.boutId }, { result: null }] } });
		expect(cardResponse).toMatchObject({ data: [{ id: rafBout.boutId }, { id: "raf13--other-bout" }] });
		expect(results).toMatchObject({ data: [{ id: rafBout.boutId, result: { method: "tech_fall", methodConfirmed: true } }] });
		const detail = await (await request(api + boutPath)).json<{ data: Record<string, unknown> }>();
		expect(detail.data).toMatchObject({ ...identity, athletes: [{ takedowns: 2 }, { takedowns: 0 }], result: { endPeriod: 2 } });
		expect(detail.data).not.toHaveProperty("roundStats");
		expect(await payload(boutPath + "/periods")).toMatchObject({ data: {
			...identity, athleteIds: ["colby-covington", "belal-muhammad"],
			periods: rafBout.periods, reliable: true,
		} });
		expect(calls).toEqual([cito + eventPath + "/bouts"]);
	});

	it("preserves missing scores and caches coverage errors without trying paid endpoints", async () => {
		const path = "/bouts/" + rafBout.boutId;
		outbound.set(cito + path, () => upstream({ ...rafBout, periods: null, periodScoresReliable: null }));
		outbound.set(cito + "/events/raf01/bouts", () => Response.json({
			success: false, error: { code: "HISTORICAL_ARCHIVE_CAP_EXCEEDED" },
		}, { status: 429 }));
		expect(await payload(path + "/periods")).toMatchObject({ data: { periods: null, reliable: null } });
		for (const suffix of ["/card", "/results"]) {
			expect(await (await request(api + "/events/raf01" + suffix)).json()).toMatchObject({
				error: { code: "coverage_unavailable" },
			});
		}
		expect((await request(api + path + "/stats")).status).toBe(404);
		expect(calls).toEqual([cito + path, cito + "/events/raf01/bouts"]);
	});

	it("returns directory, search, profile rights and paginated athlete history", async () => {
		const athletePath = "/athletes/" + rafAthlete.slug;
		outbound.set(cito + "/athletes?page=2&limit=50", () => upstream([rafAthlete], { nextPage: 3 }));
		outbound.set(cito + "/search?q=colby", () => upstream([{ type: "athlete", slug: rafAthlete.slug, name: rafAthlete.name }]));
		outbound.set(cito + athletePath, () => upstream(rafAthlete));
		outbound.set(cito + athletePath + "/bouts?page=1&limit=50", () => upstream([rafBout], { nextPage: null }));
		expect(await payload("/athletes?page=2")).toMatchObject({
			data: { ...identity, nextPage: 3, athletes: [{ id: rafAthlete.slug }] },
		});
		expect(await payload("/search?q=%20CoLbY%20")).toMatchObject({
			data: [{ ...identity, type: "athlete", id: rafAthlete.slug }],
		});
		expect(await payload(athletePath)).toMatchObject({ data: {
			...identity, headshot: rafAthlete.headshot, record: { wins: 5 },
		} });
		expect(await payload(athletePath + "/history")).toMatchObject({
			data: { ...identity, nextPage: null, bouts: [{ id: rafBout.boutId }] },
		});
		expect((await request(api + "/athletes?page=0")).status).toBe(400);
		expect(calls).toHaveLength(4);
	});

	it("uses a single cache entry for both orders of a head-to-head lookup", async () => {
		const path = "/h2h?athlete1=belal-muhammad&athlete2=colby-covington";
		const reversed = "/h2h?athlete2=belal-muhammad&athlete1=colby-covington";
		outbound.set(cito + path, () => upstream({
			athletes: ["belal-muhammad", "colby-covington"],
			record: { "colby-covington": 1, "belal-muhammad": 0 }, meetings: [],
		}));
		const [first, second] = await Promise.all([payload(path), payload(reversed)]);
		expect(first).toEqual(second);
		expect(first).toMatchObject({ data: { ...identity, record: { "colby-covington": 1 }, meetings: [] } });
		expect(calls).toEqual([cito + path]);
	});

	it("returns divisions, current champions and title bouts", async () => {
		const division = { key: "men-heavyweight", name: "Heavyweight", limitLb: 285, champion: rafTitle.champion };
		outbound.set(cito + "/divisions", () => upstream([division]));
		outbound.set(cito + "/divisions/men-heavyweight", () => upstream({ ...division, title: rafTitle, recentBouts: [] }));
		outbound.set(cito + "/titles/men-heavyweight", () => upstream({ ...rafTitle, changes: [], titleBouts: [] }));
		expect(await payload("/divisions")).toMatchObject({ data: [{ ...identity, id: "men-heavyweight", limitLb: 285 }] });
		expect(await payload("/divisions/men-heavyweight")).toMatchObject({ data: { title: { id: "men-heavyweight" } } });
		expect(await payload("/champions")).toMatchObject({ data: [{ ...identity, champion: { id: "wyatt-hendrickson" } }] });
		expect(await payload("/titles/men-heavyweight")).toMatchObject({ data: { ...identity, changes: [], bouts: [] } });
	});

	it("derives RAF champions from the cached division catalog without another upstream request", async () => {
		const champion = rafTitle.champion;
		outbound.set(cito + "/divisions", () => upstream([
			{ key: "men-heavyweight", name: "Heavyweight", vacant: false, champion },
			{ key: "men-vacant", name: "Vacant", vacant: true, champion: null },
			{ key: "men-unknown", name: "Unknown", champion: null },
			{ key: "men-contradictory", name: "Contradictory", vacant: true, champion },
		]));
		const divisions = await payload("/divisions");
		await evictDurableObject(store());
		const titles = await payload("/champions");
		expect(titles.meta).toEqual(divisions.meta);
		expect(titles.data).toEqual([
			{ ...identity, id: "men-heavyweight", name: "Heavyweight", division: "Heavyweight", gender: null,
				vacant: false, champion: { ...identity, id: "wyatt-hendrickson", name: champion.name },
				type: null, previousChampion: null, lastUpdatedAt: null },
			{ ...identity, id: "men-vacant", name: "Vacant", division: "Vacant", gender: null, vacant: true,
				champion: null, type: null, previousChampion: null, lastUpdatedAt: null },
		]);
		expect(calls).toEqual([cito + "/divisions"]);
	});

	it("only polls near an event and shares the fight-night card with the event route", async () => {
		const start = Date.parse(rafScheduled.startsAt);
		const clock = vi.spyOn(Date, "now").mockReturnValue(start - HOUR);
		outbound.set(schedule, () => upstream([rafScheduled]));
		expect(await payload("/live")).toMatchObject({ data: { ...identity, state: "outside_event_window", events: [] } });
		expect(calls).toEqual([schedule]);
		clock.mockReturnValue(start);
		const ongoing = { ...rafScheduled, status: "live" };
		outbound.set(schedule, () => upstream([ongoing]));
		const published = { ...rafBout, boutId: "raf17--example-bout", event: rafScheduled };
		outbound.set(cito + "/live/events/raf17", () => upstream({
			event: ongoing, state: "live", inBoutScoring: false, lastResult: published, card: [published],
		}));
		expect(await payload("/live")).toMatchObject({ data: {
			state: "tracking", recommendedPollSeconds: 900,
			events: [{ event: { id: "raf17", status: "live" }, inBoutScoring: false, lastResult: { result: { method: "tech_fall" } } }],
		} });
		expect(await payload("/events/raf17/results")).toMatchObject({ data: [{ id: published.boutId }] });
		expect(calls).toEqual([schedule, schedule, cito + "/live/events/raf17"]);
	});

	it("keeps disjoint durable caches for identical UFC and RAF IDs and retains legacy UFC rows", async () => {
		const slug = rafAthlete.slug;
		const ufc = "/api/v1/ufc/fighters/" + slug;
		outbound.set(ufc, () => upstream({ ...fighter, slug }));
		outbound.set(cito + "/athletes/" + slug, () => upstream(rafAthlete));
		const readUfc = async () => {
			const response = await request("/v1/fighters/" + slug);
			expect(response.status).toBe(200);
			const { data } = await response.json<{ data: Record<string, unknown> }>();
			expect(data).toMatchObject({ id: slug, name: fighter.name });
			expect(data).not.toHaveProperty("organization");
		};
		const readRaf = async () => expect(await payload("/athletes/" + slug)).toMatchObject({
			data: { ...identity, id: slug, name: rafAthlete.name },
		});
		await Promise.all([readUfc(), readRaf(), readRaf()]);
		await evictDurableObject(store());
		await Promise.all([readUfc(), readRaf()]);
		expect(calls).toHaveLength(2);

		await runInDurableObject(store(), (_object, state) => {
			const now = Date.now();
			const value = { data: { id: "legacy-profile", name: "Legacy" }, fetchedAt: now, freshUntil: now + DAY, staleUntil: now + DAY };
			state.storage.sql.exec("INSERT INTO cache VALUES (?, ?, ?)", "fighter:legacy-profile", JSON.stringify({ value }), value.staleUntil);
		});
		expect(await (await request("/v1/fighters/legacy-profile")).json()).toMatchObject({ data: { name: "Legacy" } });
		expect(calls).toHaveLength(2);
	});

	it("blocks RAF when the observed balance is reserved for UFC across Durable Object eviction", async () => {
		outbound.set(schedule, () => upstream([rafScheduled], {}, { "x-cito-credits-remaining": "100" }));
		await payload("/events?filter=upcoming");
		await evictDurableObject(store());
		expect(await (await request(api + "/champions")).json()).toMatchObject({ error: { code: "quota_limited" } });
		outbound.set(rankings, () => upstream(mediaRankings));
		expect((await request("/v1/rankings")).status).toBe(200);
		expect(calls).toEqual([schedule, rankings]);
	});

	it("accounts for both organizations within 500 credits and gives RAF its own smaller ceiling", async () => {
		await runInDurableObject(store(), (_object, state) => {
			const quota = new Quota(state.storage.kv, 500);
			const start = Date.now();
			for (let i = 0; i < 100; i++) quota.reserve("event", start + i * MINUTE, true);
			const end = start + 100 * MINUTE;
			expect(() => quota.reserve("upcoming", end, true)).toThrow("quota_limited");
			for (let i = 0; i < 400; i++) quota.reserve(i < 125 ? "fight" : "recent", end + i * MINUTE);
			expect(() => quota.reserve("upcoming", end + 400 * MINUTE)).toThrow("quota_limited");
			expect(() => quota.reserve("event", start + 30 * DAY, true)).not.toThrow();
		});
	});

	it("shares the minute limit while holding back RAF bursts and live spending", async () => {
		await runInDurableObject(store(), (_object, state) => {
			const quota = new Quota(state.storage.kv, 500);
			const start = Date.now();
			for (let i = 0; i < 4; i++) quota.reserve("live", start, true);
			expect(() => quota.reserve("event", start, true)).toThrow("quota_limited");
			for (let i = 0; i < 6; i++) quota.reserve("upcoming", start);
			expect(() => quota.reserve("live", start)).toThrow("quota_limited");
			for (let i = 1; i <= 36; i++) quota.reserve("live", start + i * MINUTE, true);
			expect(() => quota.reserve("live", start + 37 * MINUTE, true)).toThrow("quota_limited");
			expect(() => quota.reserve("event", start + 37 * MINUTE, true)).not.toThrow();
		});
	});
});


it("serves the published RAF ranks, champions and vacancies from one persistent snapshot", async () => {
	// Workerd schedules alarms using real time, independently of the JavaScript clock mock.
	const now = Date.now();
	const clock = vi.spyOn(Date, "now").mockReturnValue(now);
	const athlete = { name: "Sample Athlete", profileId: null, wins: 3, losses: 1 };
	const data = {
		sourceUrl: "https://www.realamericanfreestyle.com/rankings",
		publishedAt: "2026-12-23",
		boards: ["men", "women", "crossover"].flatMap((group) => [
			{ id: group + "-p4p", name: "PxP", group, kind: "p4p", champion: null, vacant: false,
				entries: [{ rank: 2, athlete }, { rank: 5, athlete: { ...athlete, name: "Other Athlete" } }] },
			{ id: group + "-division", name: "Division", group, kind: "division", champion: group === "men" ? athlete : null,
				vacant: group === "women", entries: group === "crossover" ? [{ rank: 2, athlete }] : [] },
		]),
	};
	rankingsFeed = () => Response.json(data);
	const read = async () => {
		const response = await request("/v1/raf/rankings");
		expect(response.status).toBe(200);
		return response.json<{ data: unknown; meta: { fetchedAt: string | null } }>();
	};
	const first = [await read(), await read()];
	expect(first[0]).toEqual(first[1]);
	expect(first[0]).toMatchObject({ data, meta: { stale: false } });
	await runInDurableObject(store(), async (_object, state) => {
		expect(state.storage.kv.get("raf:official-rankings")).toMatchObject({ data, stale: false });
		expect(await state.storage.getAlarm()).toBe(now + 12 * HOUR);
	});
	expect(rankingsFeedCalls).toBe(1);
	const refreshAt = now + 13 * HOUR;
	clock.mockReturnValue(refreshAt);
	rankingsFeed = () => Response.json({ ...data, boards: [] });
	expect(await runDurableObjectAlarm(store())).toBe(true);
	await runInDurableObject(store(), async (_object, state) => {
		expect(await state.storage.getAlarm()).toBe(refreshAt + 12 * HOUR);
	});
	expect(await read()).toMatchObject({ data, meta: { stale: true, fetchedAt: first[0].meta.fetchedAt } });
	expect(rankingsFeedCalls).toBe(2);
	expect(calls).toEqual([]);
});
