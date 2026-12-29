import { DurableObject } from "cloudflare:workers";

import type { ActivityStart, FightSnapshot } from "../../../src/features/live-activities/contract";
import { demoEvent, demoUpcoming, demoUpdate, type DemoAction } from "../../../src/features/live-activities/demo";
import type { ActivityCard, ReadResult } from "../data-store";
import type { LiveBoard } from "../mma";
import { DAY, HOUR, MINUTE } from "../quota";
import { ApnsTransport, apnsConfigured, type ApnsEnv } from "./apns";
import { activityStart, citoSnapshot } from "./cito-source";
import { FcmTransport, fcmConfigured, type FcmEnv } from "./fcm";
import type { ActivityTransport, Platform, PushUpdate } from "./transport";

export const DEMO_EVENT = demoEvent.eventId!;
export const ANDROID_DEMO_EVENT = `${DEMO_EVENT}-android`;
export const subscriptionDuration = 8 * HOUR;
export const subscriptionHistory = DAY;
const batchSize = 24;
const androidPilotLimit = 5;
const demoSteps = ["startBout", "nearBell", "bell", "startRound", "pause", "resync", "resume",
	"submission", "startBout", "resync", "submission", "end"] as const satisfies readonly (DemoAction | "end")[];

export type LiveActivitiesEnv = Omit<Env, "LIVE_ACTIVITIES_MODE" | "LIVE_ACTIVITIES_ANDROID_ENABLED" | "APNS_ENVIRONMENT"> & ApnsEnv & FcmEnv & {
	LIVE_ACTIVITIES_MODE?: string;
	LIVE_ACTIVITIES_ANDROID_ENABLED?: string;
	LIVE_ACTIVITIES_DEMO_TRANSPORT?: string;
	LIVE_ACTIVITIES_DEMO_KEY?: string;
	FCM_PILOT_ALLOWED_IPS?: string;
	CITO_LIVE_CLOCK_MODE?: string;
	CITO_LIVE_BOUT_DETAILS?: string;
};

export function activityEnabled(env: LiveActivitiesEnv, eventId: string, platform: Platform): boolean {
	const configured = platform === "apns" ? apnsConfigured(env) : fcmConfigured(env);
	if (!configured) return false;
	if (eventId !== DEMO_EVENT && eventId !== ANDROID_DEMO_EVENT) {
		return env.LIVE_ACTIVITIES_MODE === "cito" && (platform === "apns" || env.LIVE_ACTIVITIES_ANDROID_ENABLED === "1");
	}
	if (env.LIVE_ACTIVITIES_MODE !== "demo") return false;
	return platform === "fcm"
		? eventId === ANDROID_DEMO_EVENT && env.LIVE_ACTIVITIES_DEMO_TRANSPORT === "fcm"
		: eventId === DEMO_EVENT && env.LIVE_ACTIVITIES_DEMO_TRANSPORT !== "fcm" && env.APNS_ENVIRONMENT === "sandbox";
}

type Subscription = {
	platform: Platform;
	device: string;
	token: string | null;
	version: number;
	expires: number;
	sent: number;
	retry: number;
	verified: number;
};

type ActivityReply = { status: number; body: { [key: string]: string | number | boolean } };
const json = (body: ActivityReply["body"], status = 200): ActivityReply => ({ status, body });
const rejected = (status: number) => json({ error: "live_activity_unavailable" }, status);

export class LiveActivityEvent extends DurableObject<LiveActivitiesEnv> {
	private readonly sql = this.ctx.storage.sql;
	private readonly kv = this.ctx.storage.kv;
	private readonly transports: Record<Platform, ActivityTransport> = {
		apns: new ApnsTransport(this.env),
		fcm: new FcmTransport(this.env),
	};

	constructor(ctx: DurableObjectState, env: LiveActivitiesEnv) {
		super(ctx, env);
		this.sql.exec(`CREATE TABLE IF NOT EXISTS subscriptions (
			device TEXT PRIMARY KEY, token TEXT UNIQUE, version INTEGER NOT NULL, expires INTEGER NOT NULL,
			sent INTEGER NOT NULL DEFAULT 0, retry INTEGER NOT NULL DEFAULT 0, verified INTEGER NOT NULL DEFAULT 0, platform TEXT NOT NULL DEFAULT 'apns'
		)`);
		if (!this.sql.exec("PRAGMA table_info(subscriptions)").toArray().some((column) => column.name === "platform")) {
			this.sql.exec("ALTER TABLE subscriptions ADD COLUMN platform TEXT NOT NULL DEFAULT 'apns'");
		}
	}

	private get publication() { return this.kv.get<PushUpdate>("publication"); }
	private get eventId() { return this.ctx.id.name!; }
	private get demo() { return this.eventId === DEMO_EVENT || this.eventId === ANDROID_DEMO_EVENT; }
	private get data() { return this.env.MMA_DATA.getByName("cito-ufc-v1"); }

	async initial(): Promise<ActivityStart | undefined> {
		return (await this.readStart(false))?.start;
	}

	async androidSnapshot() {
		const current = await this.readStart(true);
		if (!current) return;
		const { start, publication } = current;
		return { ...start, revision: publication?.timestamp ?? this.kv.get<number>("revisionFloor") ?? 0, end: publication?.end ?? false };
	}

	private async readStart(android: boolean) {
		if (this.demo) {
			const publication = this.publication;
			if (publication?.end && !android) return;
			const event = android ? "RoundX FCM · Simulación" : "RoundX APNs · Simulación";
			return {
				start: { attributes: { ...demoEvent, eventId: this.eventId, event }, snapshot: publication?.snapshot ?? demoUpcoming() },
				publication,
			};
		}
		if (!android && this.publication?.end) return;
		const card = await this.data.readActivityCard(this.eventId);
		let publication = this.publication;
		if (!card || (!card.window && !(android && publication)) || (publication?.end && !android)) return;
		const live = publication ? undefined : await this.data.readActivityLive();
		publication = this.publication;
		if (!android && publication?.end) return;
		const snapshot = publication?.snapshot ?? (live && this.project(card, live)?.snapshot);
		const start = snapshot && activityStart(card.event, snapshot);
		if (start) return { start, publication };
	}

	async subscribe(device: string, token: string | null, version: number, platform: Platform = "apns",
		expiresAt?: number): Promise<ActivityReply> {
		const now = Date.now();
		const initial = token && !this.publication ? await this.initial() : undefined;
		if (token && this.publication?.end) return rejected(410);
		if (token && !this.publication && !initial) return rejected(409);
		this.prune(now);
		const previous = this.sql.exec<Subscription>("SELECT * FROM subscriptions WHERE device = ?", device).toArray()[0];
		if (previous && version <= previous.version) {
			const registered = previous.token === token && token !== null;
			if (registered) await this.schedule(now + 1000);
			return json({ registered });
		}
		if (token) {
			const owner = this.sql.exec<{ device: string }>("SELECT device FROM subscriptions WHERE token = ?", token).toArray()[0];
			if (owner && owner.device !== device) return rejected(409);
			if (this.eventId === ANDROID_DEMO_EVENT && this.env.LIVE_ACTIVITIES_DEMO_ACCESS === "ip"
				&& !previous?.token && this.count() >= androidPilotLimit) return rejected(409);
		}
		if (initial && !this.publication && !this.demo) this.publish(initial.snapshot, false);
		const sameToken = token !== null && token === previous?.token;
		this.sql.exec("INSERT OR REPLACE INTO subscriptions VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
			device, token, version, Math.min(sameToken ? previous.expires : now + subscriptionDuration, expiresAt ?? Infinity),
			sameToken && previous.verified ? previous.sent : 0, sameToken ? previous.retry : 0, sameToken ? previous.verified : 0, platform);
		await this.schedule(now + 1000);
		return json({ registered: token !== null });
	}

	async advance(step: number): Promise<ActivityReply> {
		const previousStep = this.kv.get<number>("step") ?? 0;
		if (step === previousStep && step > 0) {
			await this.schedule(Date.now() + 1000);
			return json({ step, duplicate: true });
		}
		if (step !== previousStep + 1 || step > demoSteps.length || this.count() === 0) return rejected(409);
		const now = Date.now();
		const saved = this.publication;
		if (saved && now < saved.timestamp * 1000 + 15_000) return rejected(429);
		const snapshot = saved?.snapshot ?? demoUpcoming(now);
		const action = demoSteps[step - 1];
		const end = action === "end";
		const next = end ? { ...snapshot, nextBout: undefined } : demoUpdate(snapshot, action, now);
		if (!end && action === "startBout" && snapshot.phase === "finished" && snapshot.bout) {
			const { left, right } = snapshot.bout;
			next.lastBout = { leftName: left.name, rightName: right.name, ...snapshot.result };
		}
		this.publish(next, end);
		this.kv.put("step", step);
		await this.schedule(now + 1000);
		return json({ step, phase: next.phase, end, subscribers: this.count() });
	}

	status(): ActivityReply {
		const update = this.publication;
		const results = this.kv.get<Record<string, number>>("results") ?? {};
		return json({ step: this.kv.get<number>("step") ?? 0, subscribers: this.count(),
			phase: update?.snapshot.phase ?? "upcoming", ...results });
	}

	async reset(): Promise<ActivityReply> {
		this.prune(Date.now());
		if (this.count() > 0) return rejected(409);
		const previous = this.publication;
		if (previous && this.eventId === ANDROID_DEMO_EVENT) this.kv.put("revisionFloor", previous.timestamp);
		this.kv.delete("step");
		this.kv.delete("publication");
		this.kv.delete("results");
		this.kv.delete("highAt");
		return json({ step: 0 });
	}

	private count(): number {
		return this.sql.exec<{ total: number }>("SELECT COUNT(token) AS total FROM subscriptions").one().total;
	}

	private canPoll(apns: boolean, fcm: boolean): boolean {
		if (this.demo || this.publication?.end) return false;
		return this.sql.exec("SELECT 1 FROM subscriptions WHERE token IS NOT NULL AND verified = 1 AND platform IN (?, ?) LIMIT 1",
			apns ? "apns" : "", fcm ? "fcm" : "").toArray().length > 0;
	}

	private prune(now: number) {
		this.sql.exec("UPDATE subscriptions SET token = NULL WHERE token IS NOT NULL AND expires <= ?", now);
		this.sql.exec("DELETE FROM subscriptions WHERE token IS NULL AND version < ?", now - subscriptionHistory);
	}

	private nextExpiry(): number | null {
		return this.sql.exec<{ time: number | null }>(
			"SELECT MIN(CASE WHEN token IS NULL THEN version + ? ELSE expires END) AS time FROM subscriptions",
			subscriptionHistory + 1,
		).one().time;
	}

	private async schedule(at: number) {
		const next = await this.ctx.storage.getAlarm();
		if (next === null || next > at) await this.ctx.storage.setAlarm(at);
	}

	private publish(snapshot: FightSnapshot, end: boolean) {
		const previous = this.publication;
		const before = previous?.snapshot;
		if (previous?.end || (!end && before && snapshot.sampledAtMs < before.sampledAtMs)) return;
		// Repeated observations of a stopped/unknown clock or completed bout do not renew freshness.
		const comparable = ({ sampledAtMs: _sample, staleAtMs: _stale, ...state }: FightSnapshot) => JSON.stringify(state);
		if (!end && before && comparable(before) === comparable(snapshot)) return;
		const now = Math.floor(Date.now() / 1000);
		const transition = end || snapshot.phase !== before?.phase || snapshot.round !== before?.round
			|| snapshot.bout?.id !== before?.bout?.id;
		const highAt = this.kv.get<number>("highAt") ?? 0;
		const important = transition && now - highAt >= 120;
		if (important) this.kv.put("highAt", now);
		const timestamp = Math.max(now, (previous?.timestamp ?? this.kv.get<number>("revisionFloor") ?? 0) + 1);
		this.kv.delete("results");
		this.kv.put<PushUpdate>("publication", { snapshot, end, timestamp, important });
	}

	private project(
		card: ActivityCard,
		live: ReadResult<LiveBoard>,
		previous?: FightSnapshot,
	) {
		return citoSnapshot({
			...card,
			...(live.ok && !live.stale && live.fetchedAt !== null ? { live: live.data, liveAt: live.fetchedAt } : {}),
			remainingClock: this.env.CITO_LIVE_CLOCK_MODE === "remaining",
		}, previous);
	}

	private async refresh(now: number) {
		const interval = Math.max(60, Number(this.env.LIVE_REFRESH_SECONDS) || 360) * 1000;
		this.kv.put("pollAt", now + interval);
		const card = await this.data.readEvent(this.eventId);
		if (!card.ok || card.stale || card.fetchedAt === null) return;
		const cached = await this.data.readActivityCard(this.eventId);
		const terminal = card.data.status === "completed" || card.data.status === "cancelled";
		let live: ReadResult<LiveBoard> = !terminal && cached?.window ? await this.data.readLive()
			: { ok: false, failure: { code: "not_found" } };
		if (live.ok && !live.stale && this.env.CITO_LIVE_BOUT_DETAILS === "1") {
			const board = live.data;
			const related = board.liveFights.filter((entry) => entry.status === "live" && !entry.stats
				&& (!entry.eventId || entry.eventId === this.eventId)
				&& card.data.fights?.some((fight) => [fight.id, fight.liveTrackingId, fight.providerBoutId].includes(entry.fightId)));
			if (related.length === 1) {
				const detail = await this.data.readActivityLiveBout(related[0].fightId);
				const match = detail.ok && !detail.stale ? detail.data.liveFights[0] : undefined;
				if (match?.fightId === related[0].fightId && match.status === "live"
					&& match.currentRound === related[0].currentRound && match.stats) {
					live = { ...live, data: { ...board, liveFights: board.liveFights.map((entry) =>
						entry === related[0] ? { ...entry, stats: match.stats } : entry) } };
				}
			}
		}
		const recommendation = live.ok ? live.data.recommendedPollSeconds : null;
		if (recommendation && recommendation * 1000 > interval) this.kv.put("pollAt", now + recommendation * 1000);
		let projection = this.project({ event: card.data, cardAt: card.fetchedAt, window: !!cached?.window },
			live, this.publication?.snapshot);
		if (projection?.end && card.data.status === "completed" && projection.snapshot.bout && projection.snapshot.result
			&& !this.kv.get("finalDetailAttempted")) {
			// Keep the final result available while Cito publishes delayed round totals.
			const closeAfter = this.kv.get<number>("closeAfter") ?? now + 15 * MINUTE;
			this.kv.put("closeAfter", closeAfter);
			if (now < closeAfter) {
				this.publish(projection.snapshot, false);
				return;
			}
			this.kv.put("finalDetailAttempted", true);
			const detail = await this.data.readFight(projection.snapshot.bout.id);
			if (detail.ok && !detail.stale && detail.data.event.id === this.eventId) {
				const event = { ...card.data, fights: card.data.fights?.map((fight) =>
					fight.id === detail.data.fight.id ? { ...fight, roundStats: detail.data.fight.roundStats } : fight) ?? null };
				projection = this.project({ event, cardAt: detail.fetchedAt ?? card.fetchedAt, window: false },
					live, this.publication?.snapshot) ?? projection;
			}
		}
		if (projection) this.publish(projection.snapshot, projection.end);
	}

	async alarm() {
		const now = Date.now();
		this.prune(now);
		const apns = activityEnabled(this.env, this.eventId, "apns");
		const fcm = activityEnabled(this.env, this.eventId, "fcm");
		const platforms = [apns ? "apns" : "", fcm ? "fcm" : ""] as const;
		let update = this.publication;
		if (this.canPoll(apns, fcm) && (this.kv.get<number>("pollAt") ?? 0) <= now) {
			await this.refresh(now);
			update = this.publication;
		}
		if (update) {
			const pending = this.sql.exec<Subscription>(
				"SELECT * FROM subscriptions WHERE token IS NOT NULL AND sent < ? AND retry <= ? AND platform IN (?, ?) LIMIT ?",
				update.timestamp, now, ...platforms, batchSize,
			).toArray();
			for (let i = 0; i < pending.length; i += 4) {
				await Promise.all(pending.slice(i, i + 4).map((row) => this.deliver(row, update)));
			}
		}
		const retry = this.sql.exec<{ time: number | null }>(
			"SELECT MIN(retry) AS time FROM subscriptions WHERE token IS NOT NULL AND sent < ? AND platform IN (?, ?)",
			this.publication?.timestamp ?? 0, ...platforms,
		).one().time;
		const pollAt = this.canPoll(apns, fcm) ? this.kv.get<number>("pollAt") ?? now : Infinity;
		const wake = Math.min(this.nextExpiry() ?? Infinity, retry ?? Infinity, pollAt);
		if (Number.isFinite(wake)) await this.schedule(Math.max(Date.now() + 1000, wake));
	}

	private async deliver(row: Subscription, update: PushUpdate) {
		// Verify a new registration with the cached snapshot before it can trigger Cito polling.
		const bootstrap = !this.demo && !update.end && !row.verified;
		const outbound = bootstrap ? { ...update, important: false,
			timestamp: row.platform === "apns" ? Math.max(update.timestamp, Math.floor(Date.now() / 1000)) : update.timestamp } : update;
		const delivery = await this.transports[row.platform].send(row.token!, outbound, this.eventId, bootstrap);
		const result = typeof delivery === "string" ? delivery : delivery.status;
		if (this.demo && this.publication?.timestamp === update.timestamp) {
			const results = this.kv.get<Record<string, number>>("results") ?? {};
			results[result] = (results[result] ?? 0) + 1;
			this.kv.put("results", results);
		}
		const args = [row.device, row.version, row.token] as const;
		if (result === "invalid" || (update.end && (result === "accepted" || result === "rejected"))) {
			this.sql.exec("UPDATE subscriptions SET token = NULL WHERE device = ? AND version = ? AND token = ?", ...args);
		} else if (result === "accepted" || result === "rejected") {
			this.sql.exec("UPDATE subscriptions SET sent = ?, retry = 0, verified = ? WHERE device = ? AND version = ? AND token = ?",
				update.timestamp, result === "accepted" ? 1 : row.verified, ...args);
		} else {
			const delay = result === "throttled" ? MINUTE : 15 * MINUTE;
			this.sql.exec("UPDATE subscriptions SET retry = ? WHERE device = ? AND version = ? AND token = ?",
				(typeof delivery === "string" ? Date.now() + delay : delivery.retryAt), ...args);
		}
	}
}
