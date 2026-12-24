import { ApiError } from "./errors";
import type { QuotaReceipt } from "./providers/cito";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
const PERIOD = 30 * DAY;
const STORAGE_KEY = "quota";

type Bucket = "catalog" | "detail" | "live";

interface QuotaState {
	end: number;
	aligned: boolean;
	total: number;
	detail: number;
	live: number;
	remaining: number | null;
	pauseUntil: number;
	minute: number;
	minuteRequests: number;
	secondary?: number;
	secondaryLive?: number;
	secondaryMinute?: number;
}

function bucketFor(resource: string): Bucket {
	if (resource === "live") return "live";
	if (resource === "upcoming" || resource === "recent" || resource === "rankings") return "catalog";
	return "detail";
}

export class Quota {
	constructor(
		private readonly kv: DurableObjectStorage["kv"],
		private readonly monthlyLimit: number,
	) {}

	reserve(resource: string, now: number, secondary = false): void {
		const stored = this.kv.get<QuotaState>(STORAGE_KEY);
		const minute = Math.floor(now / MINUTE);
		const state: QuotaState = stored && stored.end > now ? stored : {
			end: now + PERIOD, aligned: false, total: 0, detail: 0, live: 0, remaining: null,
			pauseUntil: stored?.pauseUntil ?? 0,
			minute: stored?.minute ?? minute, minuteRequests: stored?.minuteRequests ?? 0,
			secondaryMinute: stored?.secondaryMinute,
		};
		const bucket = bucketFor(resource);
		const secondaryLimit = Math.floor(this.monthlyLimit * 0.2);
		// Secondary organizations share a cap and leave the last fifth of the account balance for UFC.
		const otherCredits = state.secondary ?? 0;
		if (state.pauseUntil > now) throw new ApiError({ code: "quota_limited", retryAt: state.pauseUntil });
		if (
			state.total >= this.monthlyLimit || state.remaining === 0
			|| (secondary && (
				otherCredits >= secondaryLimit
				|| Math.min(this.monthlyLimit - state.total, state.remaining ?? Infinity) <= secondaryLimit
				|| (bucket === "live" && (state.secondaryLive ?? 0) >= Math.ceil(secondaryLimit * 0.4))
			))
			|| (!secondary && bucket === "detail" && state.detail >= Math.max(1, Math.floor(this.monthlyLimit * 0.25)))
			|| (!secondary && bucket === "live" && state.live >= Math.max(1, Math.floor(this.monthlyLimit * 0.6)))
		) {
			throw new ApiError({ code: "quota_limited", retryAt: state.end });
		}
		if (state.minute !== minute) {
			state.minute = minute;
			state.minuteRequests = 0;
			state.secondaryMinute = 0;
		}
		const secondaryMinute = state.secondaryMinute ?? 0;
		if (state.minuteRequests >= 10 || (secondary && secondaryMinute >= 4)) {
			throw new ApiError({ code: "quota_limited", retryAt: (minute + 1) * MINUTE });
		}
		state.minuteRequests++;
		state.total++;
		if (secondary) {
			state.secondary = otherCredits + 1;
			state.secondaryMinute = secondaryMinute + 1;
			if (bucket === "live") state.secondaryLive = (state.secondaryLive ?? 0) + 1;
		} else if (bucket !== "catalog") state[bucket]++;
		if (state.remaining !== null) state.remaining--;
		this.kv.put(STORAGE_KEY, state);
	}

	observe(resource: string, receipt: QuotaReceipt, now: number, secondary = false): void {
		const state = this.kv.get<QuotaState>(STORAGE_KEY);
		if (!state) return;
		const bucket = bucketFor(resource);
		if (receipt.periodEnd !== null && receipt.periodEnd > now) {
			// Keep the crossing request charged when Cito starts a new usage period during it.
			if (state.aligned && state.end <= now) {
				state.total = 1;
				state.detail = Number(!secondary && bucket === "detail");
				state.live = Number(!secondary && bucket === "live");
				state.secondary = Number(secondary);
				state.secondaryLive = Number(secondary && bucket === "live");
				state.remaining = null;
			}
			state.end = receipt.periodEnd;
			state.aligned = true;
		}

		const additionalCredits = Math.max(0, (receipt.creditsUsed ?? 1) - 1);
		state.total += additionalCredits;
		if (secondary) {
			state.secondary = (state.secondary ?? 0) + additionalCredits;
			if (bucket === "live") state.secondaryLive = (state.secondaryLive ?? 0) + additionalCredits;
		} else if (bucket !== "catalog") state[bucket] += additionalCredits;
		if (state.remaining !== null) state.remaining = Math.max(0, state.remaining - additionalCredits);
		if (receipt.creditsRemaining !== null) {
			state.remaining = Math.min(state.remaining ?? Infinity, receipt.creditsRemaining);
		}
		state.pauseUntil = Math.max(state.pauseUntil, receipt.pauseUntil ?? 0);
		this.kv.put(STORAGE_KEY, state);
	}
}
