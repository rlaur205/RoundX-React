import { DurableObject } from "cloudflare:workers";

import { ApiError, type Failure } from "./errors";
import type { EventSummary, FighterComparisonProfile, FighterProfile, FighterSummary, LiveBoard, MmaEvent, Resource, Resources } from "./mma";
import type { RafRankings } from "../../src/types/raf-rankings";
import { loadRafRankingsPage } from "./providers/raf-rankings-page";
import { loadRafRankings } from "./providers/raf-rankings";
import { RAF, UFC, type Organization } from "./organizations";
import { createCitoClient, createCitoProvider, readCitoLiveBout, type CitoClient } from "./providers/cito";
import { createRafProvider, type RafChampion, type RafResource, type RafResources } from "./providers/cito-raf";
import { applyCard, applyFight, applySchedule, loadOfficialCard, officialSlug, type OfficialCard } from "./providers/ufc-card";
import { DAY, HOUR, MINUTE, Quota } from "./quota";

interface CachedData<T> {
	data: T;
	fetchedAt: number;
	freshUntil: number;
	staleUntil: number;
}

interface CacheEntry<T> {
	value?: CachedData<T>;
	failure?: Failure & { until: number };
}

export type ActivityCard = { event: MmaEvent; cardAt: number; window: boolean };

export type ReadResult<T> =
	| { ok: true; data: T; fetchedAt: number | null; stale: boolean }
	| { ok: false; failure: Failure };

const LIVE_AHEAD = 30 * MINUTE;
const LIVE_AFTER = 8 * HOUR;
const MAX_PENDING = 4;
const OFFICIAL_BATCH_SIZE = 2;
const RAF_LIVE_INTERVAL = 15 * MINUTE;
const RAF_LIVE_AFTER = 6 * HOUR;

function cacheKey(organization: Organization, resource: string, id: string): string {
	return `${organization.organization}:${organization.discipline}:${resource}:${id}`;
}

function rafWindowStart(event: RafResources["upcoming"][number]): number {
	return event.startsAt ? Date.parse(event.startsAt) - LIVE_AHEAD : Infinity;
}

function inRafWindow(event: RafResources["upcoming"][number], now: number): boolean {
	const start = rafWindowStart(event);
	if (event.status === "live") return !event.startsAt || now <= start + LIVE_AHEAD + RAF_LIVE_AFTER;
	return event.status === "scheduled" && start <= now && now <= start + LIVE_AHEAD + RAF_LIVE_AFTER;
}

function eventWindowStart(event: MmaEvent): number {
	const start = event.earlyPrelimsDateIso ?? event.prelimsDateIso ?? event.dateIso;
	return start ? Date.parse(start) - LIVE_AHEAD : Infinity;
}

function inEventWindow(event: MmaEvent, now: number): boolean {
	if (event.status === "live" && (!event.dateIso || now <= Date.parse(event.dateIso) + LIVE_AFTER)) return true;
	if (event.status !== "upcoming" || !event.dateIso) return false;
	return eventWindowStart(event) <= now && now <= Date.parse(event.dateIso) + LIVE_AFTER;
}

function display<T>(value: CachedData<T>, now: number): ReadResult<T> {
	return { ok: true, data: value.data, fetchedAt: value.fetchedAt, stale: value.freshUntil <= now };
}

function positiveInteger(value: string, fallback: number, min = 1): number {
	const parsed = Number(value);
	return Number.isSafeInteger(parsed) && parsed >= min ? parsed : fallback;
}

type RankingsEnv = Env & { RAF_RANKINGS_FEED_URL?: string; RAF_RANKINGS_PRIVATE?: string };
type RankingsCache = { data?: RafRankings; fetchedAt?: number; nextRefresh: number; stale: boolean };
const rankingsKey = "raf:official-rankings";

export class MmaDataStore extends DurableObject<RankingsEnv> {
	private rankingsRefresh?: Promise<RankingsCache>;
	private readonly sql = this.ctx.storage.sql;
	private readonly quota = new Quota(
		this.ctx.storage.kv,
		Math.min(500, positiveInteger(this.env.CITO_MONTHLY_BUDGET, 500)),
	);
	private readonly liveInterval = positiveInteger(this.env.LIVE_REFRESH_SECONDS, 360, 60) * 1000;
	private readonly pending = new Map<string, Promise<Failure | undefined>>();
	private readonly officialPending = new Map<string, Promise<OfficialCard | undefined>>();
	// Keep quota feedback ordered before sending another request, even for distinct cache keys.
	private tail = Promise.resolve();

	constructor(ctx: DurableObjectState, env: RankingsEnv) {
		super(ctx, env);
		this.sql.exec(`CREATE TABLE IF NOT EXISTS cache (
			key TEXT PRIMARY KEY, entry TEXT NOT NULL, expires_at INTEGER NOT NULL
		)`);
		this.sql.exec("CREATE INDEX IF NOT EXISTS cache_expiration ON cache(expires_at)");
	}

	private async read<K extends Resource>(resource: K, id = ""): Promise<ReadResult<Resources[K]>> {
		return this.readCached(UFC, resource, id, (get) => createCitoProvider(get)[resource](id),
			(data, now) => this.policy(resource, data, now));
	}

	private async readCached<T>(
		organization: Organization,
		resource: string,
		id: string,
		load: (get: CitoClient) => Promise<T>,
		policy: (data: T, now: number) => { fresh: number; stale: number },
	): Promise<ReadResult<T>> {
		const key = cacheKey(organization, resource, id);
		const now = Date.now();
		let entry = organization === UFC ? this.getUfc<T>(resource, id) : this.get<T>(key);
		if (entry?.value && entry.value.freshUntil > now) return display(entry.value, now);
		if (entry?.failure && entry.failure.until > now) return this.resolve(entry, now);

		let refresh = this.pending.get(key);
		if (!refresh) {
			const pendingLimit = organization === UFC ? MAX_PENDING : MAX_PENDING - 1;
			if (!this.env.CITO_API_KEY || this.pending.size >= pendingLimit) {
				const failure: Failure = { code: "upstream_unavailable", retryAt: now + MINUTE };
				return this.resolve({ ...entry, failure: { ...failure, until: now + MINUTE } }, now);
			}
			refresh = this.tail.then(() => this.refresh(organization, resource, key, entry?.value, load, policy))
				.finally(() => this.pending.delete(key));
			this.pending.set(key, refresh);
			this.tail = refresh.then(() => {}, () => {});
		}
		const failure = await refresh;
		if (failure) return { ok: false, failure };
		entry = this.get<T>(key);
		return this.resolve(entry, Date.now());
	}

	private readRaf<K extends RafResource>(resource: K, id = ""): Promise<ReadResult<RafResources[K]>> {
		const load = (get: CitoClient) => createRafProvider(get)[resource](id) as Promise<RafResources[K]>;
		return this.readCached(RAF, resource, id, load, (data, now) => this.rafPolicy(resource, data, now));
	}

	private get rankingsEnabled(): boolean {
		return this.env.RAF_RANKINGS_PRIVATE === "1" || !!this.env.RAF_RANKINGS_FEED_URL;
	}

	async readRafRankings(): Promise<ReadResult<RafRankings>> {
		if (!this.rankingsEnabled) return { ok: false, failure: { code: "coverage_unavailable" } };
		const cached = this.ctx.storage.kv.get<RankingsCache>(rankingsKey);
		const state = cached && cached.nextRefresh > Date.now() ? cached : await this.refreshRafRankings();
		return state.data
			? { ok: true, data: state.data, fetchedAt: state.fetchedAt ?? null, stale: state.stale }
			: { ok: false, failure: { code: "upstream_unavailable" } };
	}

	async alarm() {
		if (!this.rankingsEnabled) return;
		const cached = this.ctx.storage.kv.get<RankingsCache>(rankingsKey);
		if (cached && cached.nextRefresh > Date.now()) {
			await this.ctx.storage.setAlarm(cached.nextRefresh);
		} else {
			await this.refreshRafRankings();
		}
	}

	private refreshRafRankings(): Promise<RankingsCache> {
		if (!this.rankingsRefresh) {
			this.rankingsRefresh = this.updateRafRankings().finally(() => { this.rankingsRefresh = undefined; });
		}
		return this.rankingsRefresh;
	}

	private async updateRafRankings(): Promise<RankingsCache> {
		const cached = this.ctx.storage.kv.get<RankingsCache>(rankingsKey);
		let next: RankingsCache;
		try {
			const data = this.env.RAF_RANKINGS_FEED_URL
				? await loadRafRankings(this.env.RAF_RANKINGS_FEED_URL)
				: await loadRafRankingsPage();
			if (cached?.data && Date.parse(data.publishedAt) < Date.parse(cached.data.publishedAt)) {
				throw new ApiError({ code: "invalid_upstream_data" });
			}
			const now = Date.now();
			next = { data, fetchedAt: now, nextRefresh: now + 12 * HOUR, stale: false };
		} catch {
			next = { ...cached, nextRefresh: Date.now() + 12 * HOUR, stale: true };
		}
		this.ctx.storage.kv.put(rankingsKey, next);
		await this.ctx.storage.setAlarm(next.nextRefresh);
		return next;
	}

	readRafUpcoming() { return this.readRaf("upcoming"); }
	readRafHistory() { return this.readRaf("history"); }
	async readRafAthletes(page: string): Promise<ReadResult<RafResources["athletes"]>> {
		const roster = await this.readRaf("athletes", page);
		if (!roster.ok || this.env.RAF_RANKINGS_PRIVATE !== "1") return roster;
		const rankings = await this.readRafRankings();
		return {
			...roster, stale: roster.stale || !rankings.ok || rankings.stale,
			data: { ...roster.data, athletes: roster.data.athletes.map((athlete) => ({
				...athlete, titles: rankings.ok ? this.officialTitles(athlete, rankings.data) : null,
			})) },
		};
	}
	readRafSearch(term: string) { return this.readRaf("search", term); }
	async readRafAthlete(id: string): Promise<ReadResult<RafResources["athlete"]>> {
		const profile = await this.readRaf("athlete", id);
		if (!profile.ok || this.env.RAF_RANKINGS_PRIVATE !== "1") return profile;
		const rankings = await this.readRafRankings();
		return {
			...profile, stale: profile.stale || !rankings.ok || rankings.stale,
			data: { ...profile.data, titles: rankings.ok ? this.officialTitles(profile.data, rankings.data) : null },
		};
	}

	private officialTitles(athlete: RafResources["athlete"], rankings: RafRankings) {
		const normalize = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "")
			.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
		return rankings.boards.filter(({ kind, champion }) => kind === "division" && champion
			&& (champion.profileId === athlete.id || (champion.officialSlug === athlete.id
				&& normalize(champion.name) === normalize(athlete.name))))
			.map(({ id, name }) => ({ id, name, type: null }));
	}
	readRafAthleteHistory(id: string, page: string) { return this.readRaf("athleteHistory", `${id}:${page}`); }
	readRafHeadToHead(pair: string) { return this.readRaf("headToHead", pair); }
	async readRafDivisions(): Promise<ReadResult<RafResources["divisions"]>> {
		if (this.env.RAF_RANKINGS_PRIVATE !== "1") return this.readRaf("divisions");
		const rankings = await this.readRafRankings();
		if (!rankings.ok) return rankings;
		const cached = this.get<RafResources["divisions"]>(cacheKey(RAF, "divisions", ""))?.value?.data;
		const data = rankings.data.boards.filter(({ kind }) => kind === "division").map((board) => {
			const published = board.champion;
			const id = published?.profileId ?? published?.officialSlug;
			return {
				...RAF, id: board.id, name: board.name, gender: board.group === "women" ? "female" : "male",
				limitLb: cached?.find(({ id }) => id === board.id)?.limitLb ?? null,
				vacant: board.vacant,
				champion: id && published ? { ...RAF, id, name: published.name } : null,
			};
		});
		return { ...rankings, data };
	}
	async readRafDivision(id: string): Promise<ReadResult<RafResources["division"]>> {
		const detail = await this.readRaf("division", id);
		if (!detail.ok || this.env.RAF_RANKINGS_PRIVATE !== "1") return detail;
		const rankings = await this.readRafDivisions();
		const official = rankings.ok ? rankings.data.find((division) => division.id === id) : undefined;
		const champion = official?.champion ?? null;
		const vacant = official?.vacant ?? null;
		const title = official && detail.data.title ? { ...detail.data.title, champion, vacant } : null;
		return {
			...detail,
			stale: detail.stale || !rankings.ok || rankings.stale,
			data: { ...detail.data, champion, vacant, title },
		};
	}
	async readRafChampions(): Promise<ReadResult<RafChampion[]>> {
		const divisions = await this.readRafDivisions();
		if (!divisions.ok) return divisions;

		// The division catalog supplies the current champion and explicit vacancies for each weight class.
		const data = divisions.data
			.filter(({ champion, vacant }) => champion ? vacant !== true : vacant === true)
			.map(({ id, name, gender, vacant, champion }) => ({
				...RAF, id, name, gender, vacant, champion,
				type: null,
				division: name,
				previousChampion: null,
				lastUpdatedAt: null,
			}));
		return { ...divisions, data };
	}
	readRafTitle(id: string) { return this.readRaf("title", id); }

	private cachedRafEvent(id: string): CachedData<RafResources["event"]> | undefined {
		const live = this.get<RafResources["live"]>(cacheKey(RAF, "live", id))?.value;
		const now = Date.now();
		if (live && live.freshUntil > now) return { ...live, data: live.data.event };
		const card = this.get<RafResources["event"]>(cacheKey(RAF, "event", id))?.value;
		return card && card.freshUntil > now ? card : undefined;
	}

	async readRafEvent(id: string): Promise<ReadResult<RafResources["event"]>> {
		const card = this.cachedRafEvent(id);
		return card ? display(card, Date.now()) : this.readRaf("event", id);
	}

	async readRafBout(id: string): Promise<ReadResult<RafResources["bout"]>> {
		// Cito's RAF bout IDs start with the event slug. Use it only to find an exact match in cache.
		const [eventId] = id.split("--", 1);
		const card = eventId !== id ? this.cachedRafEvent(eventId) : undefined;
		const bout = card?.data.bouts.find((entry) => entry.id === id);
		return card && bout ? display({ ...card, data: bout }, Date.now()) : this.readRaf("bout", id);
	}

	async readRafLive() {
		const schedule = await this.readRaf("upcoming");
		if (!schedule.ok) return schedule;
		const active = schedule.data.filter((event) => inRafWindow(event, Date.now()));
		if (!active.length && schedule.stale) {
			return { ok: false, failure: { code: "upstream_unavailable" } } as const;
		}
		const snapshots = await Promise.all(active.map(({ id }) => this.readRaf("live", id)));
		const events: RafResources["live"][] = [];
		let fetchedAt = schedule.fetchedAt;
		let stale = schedule.stale;
		for (const snapshot of snapshots) {
			if (!snapshot.ok) return snapshot;
			events.push(snapshot.data);
			fetchedAt = Math.min(fetchedAt ?? Infinity, snapshot.fetchedAt ?? Infinity);
			stale ||= snapshot.stale;
		}
		return {
			ok: true, fetchedAt, stale,
			data: {
				...RAF, state: active.length ? "tracking" : "outside_event_window", events,
				recommendedPollSeconds: active.length ? RAF_LIVE_INTERVAL / 1000 : null,
			},
		} as const;
	}

	async readEvents(resource: "upcoming" | "recent"): Promise<ReadResult<MmaEvent[]>> {
		return this.enrichEvents(await this.read(resource));
	}

	async readFight(id: string): Promise<ReadResult<Resources["fight"]>> {
		const result = await this.read("fight", id);
		if (!result.ok) return result;
		const { fight, event } = result.data;
		const official = await this.officialCard(event);
		const [restored] = this.restorePhotos([applyFight(fight, official)]);
		const comparisonProfiles: FighterComparisonProfile[] = [];
		const now = Date.now();
		for (const id of new Set([restored.redFighter?.id, restored.blueFighter?.id])) {
			if (!id) continue;
			// Read the stored profile directly so a cache miss never schedules an upstream refresh.
			const value = this.getUfc<FighterProfile>("fighter", id)?.value;
			if (!value || value.freshUntil <= now || value.data.id !== id) continue;
			const { age, heightCm, reachCm, stance, record: { wins, losses, draws } } = value.data;
			comparisonProfiles.push({ id, age, heightCm, reachCm, stance, record: { wins, losses, draws } });
		}
		return {
			...result,
			data: {
				fight: restored,
				event: applySchedule(event, official),
				...(comparisonProfiles.length ? { comparisonProfiles } : {}),
			},
		};
	}

	readRankings(): Promise<ReadResult<Resources["rankings"]>> {
		return this.read("rankings");
	}

	readFighters(page: string): Promise<ReadResult<Resources["fighters"]>> {
		return this.read("fighters", page);
	}

	async searchEvents(term: string): Promise<ReadResult<MmaEvent[]>> {
		return this.enrichEvents(await this.read("eventSearch", term));
	}

	searchFighters(term: string): Promise<ReadResult<Resources["search"]>> {
		return this.read("search", term);
	}

	readFighter(id: string): Promise<ReadResult<Resources["fighter"]>> {
		return this.read("fighter", id);
	}

	readHistory(id: string): Promise<ReadResult<Resources["history"]>> {
		return this.read("history", id);
	}

	async readEvent(id: string): Promise<ReadResult<MmaEvent>> {
		const now = Date.now();
		let newest = this.getUfc<MmaEvent>("event", id)?.value;
		if (newest && newest.freshUntil <= now) newest = undefined;
		for (const resource of ["upcoming", "recent"] as const) {
			const snapshot = this.getUfc<MmaEvent[]>(resource)?.value;
			if (!snapshot || snapshot.freshUntil <= now || (newest && newest.fetchedAt > snapshot.fetchedAt)) continue;
			const event = snapshot.data.find((candidate) => candidate.id === id);
			if (event?.fights) newest = { ...snapshot, data: event };
		}
		const result = newest ? display(newest, now) : await this.read("event", id);
		if (!result.ok) return result;
		const card = applyCard(result.data, await this.officialCard(result.data));
		return { ...result, data: { ...card, fights: card.fights && this.restorePhotos(card.fights) } };
	}

	// Admission only uses the same cached card the app already opened.
	readActivityCard(id: string): ActivityCard | undefined {
		const now = Date.now();
		const entries = [this.getUfc<MmaEvent>("event", id)?.value];
		for (const resource of ["upcoming", "recent"] as const) {
			const cached = this.getUfc<MmaEvent[]>(resource)?.value;
			const data = cached?.data.find((event) => event.id === id && event.fights !== null);
			if (cached && data) entries.push({ ...cached, data });
		}
		const newest = entries.filter((item): item is CachedData<MmaEvent> => item !== undefined && item.staleUntil > now)
			.sort((a, b) => b.fetchedAt - a.fetchedAt)[0];
		if (!newest) return;
		const official = this.get<OfficialCard>(`ufc-card:${officialSlug(id)}`)?.value;
		const event = applyCard(newest.data, official && official.staleUntil > now ? official.data : undefined);
		return { event, cardAt: newest.fetchedAt, window: inEventWindow(event, now) && newest.freshUntil > now };
	}

	readActivityLive(): ReadResult<LiveBoard> {
		return this.resolve(this.getUfc<LiveBoard>("live"), Date.now());
	}

	async readActivityLiveBout(id: string): Promise<ReadResult<LiveBoard>> {
		// Same live budget, serialized quota and refresh interval as the shared board.
		return this.readCached(UFC, "live", id, (get) => readCitoLiveBout(get, id),
			(data, now) => this.policy("live", data, now));
	}

	async readLive(): Promise<ReadResult<LiveBoard>> {
		const schedule = await this.readEvents("upcoming");
		if (!schedule.ok) return schedule;
		if (schedule.data.some((event) => inEventWindow(event, Date.now()))) return this.read("live");

		// An expired schedule can omit a newly announced or rescheduled event.
		if (schedule.stale) return { ok: false, failure: { code: "upstream_unavailable" } };
		return {
			ok: true,
			data: {
				state: "outside_event_window", providerLagSeconds: null,
				recommendedPollSeconds: null, events: [], liveFights: [],
			},
			fetchedAt: schedule.fetchedAt,
			stale: false,
		};
	}

	private async enrichEvents(result: ReadResult<MmaEvent[]>): Promise<ReadResult<MmaEvent[]>> {
		if (!result.ok) return result;
		const data: MmaEvent[] = [];
		for (let index = 0; index < result.data.length; index += OFFICIAL_BATCH_SIZE) {
			const batch = result.data.slice(index, index + OFFICIAL_BATCH_SIZE);
			data.push(...await Promise.all(batch.map(async (event) => {
				const card = applyCard(event, await this.officialCard(event));
				return { ...card, fights: card.fights && this.restorePhotos(card.fights) };
			})));
		}
		return { ...result, data };
	}

	private restorePhotos(fights: Resources["fight"]["fight"][]) {
		const missing = new Set(fights.flatMap((fight) => [fight.redFighter, fight.blueFighter])
			.filter((fighter): fighter is FighterSummary => Boolean(fighter && !fighter.photoUrl))
			.map((fighter) => fighter.id));
		if (!missing.size) return fights;
		const photos = new Map<string, string>();
		const add = (fighter: FighterSummary | null | undefined) => {
			if (fighter && missing.has(fighter.id) && fighter.photoUrl?.startsWith("https://")) {
				photos.set(fighter.id, fighter.photoUrl);
			}
		};
		const cached = <T>(resource: Resource, id = ""): T | undefined => {
			const value = this.getUfc<T>(resource, id)?.value;
			return value && value.staleUntil > Date.now() ? value.data : undefined;
		};
		for (const id of missing) add(cached<FighterSummary>("fighter", id));
		for (const event of [...(cached<MmaEvent[]>("upcoming") ?? []), ...(cached<MmaEvent[]>("recent") ?? [])]) {
			for (const fight of event.fights ?? []) { add(fight.redFighter); add(fight.blueFighter); }
		}
		for (const board of cached<Resources["rankings"]>("rankings") ?? []) {
			add(board.champion);
			for (const entry of board.entries) add(entry.fighter);
		}
		for (const fighter of cached<Resources["fighters"]>("fighters", "1")?.fighters ?? []) add(fighter);
		const restore = (fighter: FighterSummary | null) => {
			const photoUrl = fighter && !fighter.photoUrl ? photos.get(fighter.id) : undefined;
			return fighter && photoUrl ? { ...fighter, photoUrl } : fighter;
		};
		return fights.map((fight) => ({
			...fight, redFighter: restore(fight.redFighter), blueFighter: restore(fight.blueFighter),
		}));
	}

	private async officialCard(event: EventSummary): Promise<OfficialCard | undefined> {
		const slug = officialSlug(event.id);
		const key = `ufc-card:${slug}`;
		const now = Date.now();
		const entry = this.get<OfficialCard>(key);
		if (entry?.value && entry.value.freshUntil > now) return entry.value.data;
		const stale = entry?.value && entry.value.staleUntil > now ? entry.value : undefined;
		if (entry?.failure && entry.failure.until > now) return stale?.data;
		const pending = this.officialPending.get(key);
		if (pending) return pending;
		const refresh = this.refreshOfficial(slug, key, event, stale).finally(() => this.officialPending.delete(key));
		this.officialPending.set(key, refresh);
		return refresh;
	}

	private async refreshOfficial(slug: string, key: string, event: EventSummary, stale?: CachedData<OfficialCard>) {
		const data = await loadOfficialCard(slug).catch(() => undefined);
		const now = Date.now();
		const completed = event.status === "completed" && event.dateIso && now - Date.parse(event.dateIso) > 2 * DAY;
		if (!data) {
			this.save(key, { value: stale, failure: { code: "upstream_unavailable", until: now + HOUR } }, now);
			return stale?.data;
		}
		const fresh = completed ? 30 * DAY : HOUR;
		this.save(key, { value: {
			data, fetchedAt: now, freshUntil: now + fresh, staleUntil: now + fresh + (completed ? 180 * DAY : DAY),
		} }, now);
		return data;
	}

	private get<T>(key: string): CacheEntry<T> | undefined {
		const row = this.sql.exec<{ entry: string }>("SELECT entry FROM cache WHERE key = ?", key).toArray()[0];
		// Rows are only written by this Durable Object from validated provider values.
		return row && JSON.parse(row.entry) as CacheEntry<T>;
	}

	private getUfc<T>(resource: string, id = ""): CacheEntry<T> | undefined {
		// Older rows already belong to UFC. Continue serving them until their normal expiry.
		return this.get<T>(cacheKey(UFC, resource, id)) ?? this.get<T>(`${resource}:${id}`);
	}

	private resolve<T>(entry: CacheEntry<T> | undefined, now: number): ReadResult<T> {
		if (entry?.value && entry.value.staleUntil > now) return display(entry.value, now);
		const saved = entry?.failure;
		return {
			ok: false,
			failure: saved && saved.until > now
				? { code: saved.code, retryAt: saved.retryAt }
				: { code: "upstream_unavailable" },
		};
	}

	private save<T>(key: string, entry: CacheEntry<T>, now: number): void {
		const expiration = Math.max(entry.value?.staleUntil ?? 0, entry.failure?.until ?? 0);
		this.sql.exec("DELETE FROM cache WHERE expires_at <= ?", now);
		this.sql.exec("INSERT OR REPLACE INTO cache (key, entry, expires_at) VALUES (?, ?, ?)", key, JSON.stringify(entry), expiration);
	}

	private async refresh<T>(
		organization: Organization,
		resource: string,
		key: string,
		previous: CachedData<T> | undefined,
		load: (get: CitoClient) => Promise<T>,
		policy: (data: T, now: number) => { fresh: number; stale: number },
	): Promise<Failure | undefined> {
		const secondary = organization.organization !== UFC.organization;
		let data: T;
		try {
			const apiKey = this.env.CITO_API_KEY;
			if (!apiKey) throw new ApiError({ code: "upstream_unavailable" });
			this.quota.reserve(resource, Date.now(), secondary);
			const get = createCitoClient(organization.organization, apiKey, (receipt) => {
				this.quota.observe(resource, receipt, Date.now(), secondary);
				console.info("roundx.cito.request", {
					organization: organization.organization, resource,
					status: receipt.status, credits: receipt.creditsUsed, freePlan: receipt.freePlan,
				});
			});
			data = await load(get);
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;
			const now = Date.now();
			const { code, retryAt } = error.failure;
			// Global quota rejections need no per-ID record. This bounds storage under cache-miss traffic.
			if (code === "quota_limited") {
				if (!previous || previous.staleUntil <= now) return error.failure;
				this.save(key, {
					value: previous,
					failure: { code, retryAt, until: Math.min(previous.staleUntil, retryAt ?? now + MINUTE) },
				}, now);
				return;
			}
			const cooldown = code === "not_found" ? 6 * HOUR
				: code === "coverage_unavailable" ? DAY : 5 * MINUTE;
			this.save(key, {
				value: code !== "not_found" && previous && previous.staleUntil > now ? previous : undefined,
				failure: { code, retryAt, until: Math.max(now + cooldown, retryAt ?? 0) },
			}, now);
			return;
		}

		const now = Date.now();
		const { fresh, stale } = policy(data, now);
		this.save(key, { value: {
			data, fetchedAt: now, freshUntil: now + fresh, staleUntil: now + fresh + stale,
		} }, now);
	}

	private rafPolicy(resource: RafResource, data: RafResources[RafResource], now: number) {
		switch (resource) {
			case "upcoming": {
				const events = data as RafResources["upcoming"];
				if (events.some((event) => inRafWindow(event, now))) return { fresh: HOUR, stale: DAY };
				const nextWindow = Math.min(...events.map(rafWindowStart).filter((start) => start > now));
				return { fresh: Math.min(12 * HOUR, nextWindow - now), stale: 2 * DAY };
			}
			case "event": {
				const event = data as RafResources["event"];
				if (event.status === "completed") return { fresh: 7 * DAY, stale: 30 * DAY };
				const fresh = inRafWindow(event, now) ? RAF_LIVE_INTERVAL
					: Math.min(2 * HOUR, Math.max(MINUTE, rafWindowStart(event) - now));
				return { fresh, stale: DAY };
			}
			case "bout": return {
				fresh: (data as RafResources["bout"]).status === "completed" ? 7 * DAY : RAF_LIVE_INTERVAL,
				stale: 7 * DAY,
			};
			case "live": return { fresh: RAF_LIVE_INTERVAL, stale: 2 * RAF_LIVE_INTERVAL };
			case "athletes": case "athlete": return { fresh: 7 * DAY, stale: 14 * DAY };
			default: return { fresh: 2 * DAY, stale: 7 * DAY };
		}
	}

	private policy(resource: Resource, data: Resources[Resource], now: number): { fresh: number; stale: number } {
		switch (resource) {
			case "upcoming": {
				const events = data as MmaEvent[];
				if (events.some((event) => inEventWindow(event, now))) return { fresh: 30 * MINUTE, stale: 2 * DAY };
				const nextWindow = Math.min(...events.map(eventWindowStart).filter((start) => start > now));
				return { fresh: Math.min(12 * HOUR, nextWindow - now), stale: 2 * DAY };
			}
			case "recent": return { fresh: 12 * HOUR, stale: 2 * DAY };
			case "event": {
				const event = data as MmaEvent;
				if (event.status === "completed") return { fresh: 2 * DAY, stale: 7 * DAY };
				const fresh = inEventWindow(event, now) ? 15 * MINUTE : Math.min(HOUR, Math.max(MINUTE, eventWindowStart(event) - now));
				return { fresh, stale: DAY };
			}
			case "fight": {
				const { fight, event } = data as Resources["fight"];
				if (fight.status === "completed") {
					if (fight.roundStats.length) return { fresh: 7 * DAY, stale: 14 * DAY };
					const olderEvent = event.dateIso && now - Date.parse(event.dateIso) >= DAY;
					return { fresh: olderEvent ? DAY : 30 * MINUTE, stale: 2 * DAY };
				}
				return { fresh: 30 * MINUTE, stale: HOUR };
			}
			case "rankings": return { fresh: DAY, stale: 7 * DAY };
			case "fighters": case "fighter": case "history": return { fresh: 7 * DAY, stale: 14 * DAY };
			case "eventSearch": case "search": return { fresh: DAY, stale: 2 * DAY };
			case "live": return { fresh: this.liveInterval, stale: 2 * this.liveInterval };
		}
	}
}
