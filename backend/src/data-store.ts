import { DurableObject } from "cloudflare:workers";

import { ApiError, type Failure } from "./errors";
import type { EventSummary, FighterComparisonProfile, FighterProfile, FighterSummary, LiveBoard, MmaEvent, Resource, Resources } from "./mma";
import { createCitoProvider } from "./providers/cito";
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

export type ReadResult<T> =
	| { ok: true; data: T; fetchedAt: number | null; stale: boolean }
	| { ok: false; failure: Failure };

const LIVE_AHEAD = 30 * MINUTE;
const LIVE_AFTER = 8 * HOUR;
const MAX_PENDING = 4;
const OFFICIAL_BATCH_SIZE = 2;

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

export class MmaDataStore extends DurableObject<Env> {
	private readonly sql = this.ctx.storage.sql;
	private readonly quota = new Quota(
		this.ctx.storage.kv,
		positiveInteger(this.env.CITO_MONTHLY_BUDGET, 500),
	);
	private readonly liveInterval = positiveInteger(this.env.LIVE_REFRESH_SECONDS, 360, 60) * 1000;
	private readonly pending = new Map<string, Promise<Failure | undefined>>();
	private readonly officialPending = new Map<string, Promise<OfficialCard | undefined>>();
	// Keep quota feedback ordered before sending another request, even for distinct cache keys.
	private tail = Promise.resolve();

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		this.sql.exec(`CREATE TABLE IF NOT EXISTS cache (
			key TEXT PRIMARY KEY, entry TEXT NOT NULL, expires_at INTEGER NOT NULL
		)`);
		this.sql.exec("CREATE INDEX IF NOT EXISTS cache_expiration ON cache(expires_at)");
	}

	private async read<K extends Resource>(resource: K, id = ""): Promise<ReadResult<Resources[K]>> {
		const key = `${resource}:${id}`;
		const now = Date.now();
		let entry = this.get<Resources[K]>(key);
		if (entry?.value && entry.value.freshUntil > now) return display(entry.value, now);
		if (entry?.failure && entry.failure.until > now) return this.resolve(entry, now);

		let refresh = this.pending.get(key);
		if (!refresh) {
			if (!this.env.CITO_API_KEY || this.pending.size >= MAX_PENDING) {
				const failure: Failure = { code: "upstream_unavailable", retryAt: now + MINUTE };
				return this.resolve({ ...entry, failure: { ...failure, until: now + MINUTE } }, now);
			}
			refresh = this.tail.then(() => this.refresh(resource, id, key, entry?.value))
				.finally(() => this.pending.delete(key));
			this.pending.set(key, refresh);
			this.tail = refresh.then(() => {}, () => {});
		}
		const failure = await refresh;
		if (failure) return { ok: false, failure };
		entry = this.get<Resources[K]>(key);
		return this.resolve(entry, Date.now());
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
			const value = this.get<FighterProfile>(`fighter:${id}`)?.value;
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
		let newest = this.get<MmaEvent>(`event:${id}`)?.value;
		if (newest && newest.freshUntil <= now) newest = undefined;
		for (const resource of ["upcoming", "recent"]) {
			const snapshot = this.get<MmaEvent[]>(`${resource}:`)?.value;
			if (!snapshot || snapshot.freshUntil <= now || (newest && newest.fetchedAt > snapshot.fetchedAt)) continue;
			const event = snapshot.data.find((candidate) => candidate.id === id);
			if (event?.fights) newest = { ...snapshot, data: event };
		}
		const result = newest ? display(newest, now) : await this.read("event", id);
		if (!result.ok) return result;
		const card = applyCard(result.data, await this.officialCard(result.data));
		return { ...result, data: { ...card, fights: card.fights && this.restorePhotos(card.fights) } };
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
		const cached = <T>(key: string): T | undefined => {
			const value = this.get<T>(key)?.value;
			return value && value.staleUntil > Date.now() ? value.data : undefined;
		};
		for (const id of missing) add(cached<FighterSummary>(`fighter:${id}`));
		for (const event of [...(cached<MmaEvent[]>("upcoming:") ?? []), ...(cached<MmaEvent[]>("recent:") ?? [])]) {
			for (const fight of event.fights ?? []) { add(fight.redFighter); add(fight.blueFighter); }
		}
		for (const board of cached<Resources["rankings"]>("rankings:") ?? []) {
			add(board.champion);
			for (const entry of board.entries) add(entry.fighter);
		}
		for (const fighter of cached<Resources["fighters"]>("fighters:1")?.fighters ?? []) add(fighter);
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

	private async refresh<K extends Resource>(
		resource: K,
		id: string,
		key: string,
		previous: CachedData<Resources[K]> | undefined,
	): Promise<Failure | undefined> {
		let data: Resources[K];
		try {
			this.quota.reserve(resource, Date.now());
			const provider = createCitoProvider(this.env.CITO_API_KEY, (receipt) => {
				this.quota.observe(resource, receipt, Date.now());
				console.info("roundx.cito.request", {
					resource, status: receipt.status, credits: receipt.creditsUsed, freePlan: receipt.freePlan,
				});
			});
			data = await provider[resource](id);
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
		const { fresh, stale } = this.policy(resource, data, now);
		this.save(key, { value: {
			data, fetchedAt: now, freshUntil: now + fresh, staleUntil: now + fresh + stale,
		} }, now);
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
