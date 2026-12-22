import { ApiError } from "./errors";
import type { Resource } from "./mma";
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
}

function bucketFor(resource: Resource): Bucket {
	if (resource === "live") return "live";
	if (resource === "upcoming" || resource === "recent" || resource === "rankings") return "catalog";
	return "detail";
}

export class Quota {
	constructor(
		private readonly kv: DurableObjectStorage["kv"],
		private readonly monthlyLimit: number,
	) {}

	reserve(resource: Resource, now: number): void {
		const stored = this.kv.get<QuotaState>(STORAGE_KEY);
		const minute = Math.floor(now / MINUTE);
		const state: QuotaState = stored && stored.end > now ? stored : {
			end: now + PERIOD, aligned: false, total: 0, detail: 0, live: 0, remaining: null,
			pauseUntil: stored?.pauseUntil ?? 0,
			minute: stored?.minute ?? minute, minuteRequests: stored?.minuteRequests ?? 0,
		};
		const bucket = bucketFor(resource);
		if (state.pauseUntil > now) throw new ApiError({ code: "quota_limited", retryAt: state.pauseUntil });
		if (
			state.total >= this.monthlyLimit || state.remaining === 0
			|| (bucket === "detail" && state.detail >= Math.max(1, Math.floor(this.monthlyLimit * 0.25)))
			|| (bucket === "live" && state.live >= Math.max(1, Math.floor(this.monthlyLimit * 0.6)))
		) {
			throw new ApiError({ code: "quota_limited", retryAt: state.end });
		}
		if (state.minute !== minute) {
			state.minute = minute;
			state.minuteRequests = 0;
		}
		if (state.minuteRequests >= 10) {
			throw new ApiError({ code: "quota_limited", retryAt: (minute + 1) * MINUTE });
		}
		state.minuteRequests++;
		state.total++;
		if (bucket !== "catalog") state[bucket]++;
		if (state.remaining !== null) state.remaining--;
		this.kv.put(STORAGE_KEY, state);
	}

	observe(resource: Resource, receipt: QuotaReceipt, now: number): void {
		const state = this.kv.get<QuotaState>(STORAGE_KEY);
		if (!state) return;
		const bucket = bucketFor(resource);
		if (receipt.periodEnd !== null && receipt.periodEnd > now) {
			// Keep the crossing request charged when Cito starts a new usage period during it.
			if (state.aligned && state.end <= now) {
				state.total = 1;
				state.detail = Number(bucket === "detail");
				state.live = Number(bucket === "live");
				state.remaining = null;
			}
			state.end = receipt.periodEnd;
			state.aligned = true;
		}

		const additionalCredits = Math.max(0, (receipt.creditsUsed ?? 1) - 1);
		state.total += additionalCredits;
		if (bucket !== "catalog") state[bucket] += additionalCredits;
		if (receipt.creditsRemaining !== null) {
			state.remaining = Math.min(state.remaining ?? Infinity, receipt.creditsRemaining);
		}
		state.pauseUntil = Math.max(state.pauseUntil, receipt.pauseUntil ?? 0);
		this.kv.put(STORAGE_KEY, state);
	}
}
