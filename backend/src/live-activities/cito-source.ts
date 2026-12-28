import type { ActivityStart, EventBout, FightSnapshot, Stats } from "../../../src/features/live-activities/contract";
import type { Fight, FighterSummary, LiveBoard, LiveFight, MmaEvent, RoundBreakdown } from "../mma";

type Input = {
	event: MmaEvent;
	cardAt: number;
	live?: LiveBoard;
	liveAt?: number;
	remainingClock: boolean;
};

function fighter(row: FighterSummary) {
	const name = [...row.name].slice(0, 72).join("");
	const shortName = name.split(/\s+/).at(-1) ?? name;
	return { name, shortName, code: [...shortName].slice(0, 3).join("").toUpperCase(), record: "", fullPortrait: false };
}

function matchup(bout: EventBout) {
	return { leftName: bout.left.name, rightName: bout.right.name };
}

function bouts(event: MmaEvent) {
	return (event.fights ?? []).filter((fight) => fight.status !== "cancelled")
		.sort((a, b) => (b.order ?? -1) - (a.order ?? -1));
}

function boutFor(fight: Fight, order: number): EventBout | undefined {
	if (!fight.redFighter || !fight.blueFighter || !fight.scheduledRounds
		|| !Number.isInteger(fight.scheduledRounds) || fight.scheduledRounds < 1 || fight.scheduledRounds > 5) return;
	return {
		id: fight.id, order, totalRounds: fight.scheduledRounds, roundDurationSeconds: 300,
		left: fighter(fight.redFighter), right: fighter(fight.blueFighter),
	};
}

function result(fight: Fight): FightSnapshot["result"] {
	const value = fight.result;
	if (fight.status !== "completed" || !value) return;
	return {
		winner: value.winnerCorner === "red" ? "left" : value.winnerCorner === "blue" ? "right" : undefined,
		outcome: value.winnerCorner === "draw" ? "draw" : value.winnerCorner === "nc" ? "noContest" : undefined,
		method: value.method ?? value.methodLabel?.slice(0, 64) ?? undefined,
		round: value.round && Number.isInteger(value.round) && value.round <= (fight.scheduledRounds ?? 0) ? value.round : undefined,
	};
}

function totals(fight: Fight, side: "red" | "blue", rounds?: number): Stats | undefined {
	if (!rounds) return;
	const rows = Array.from({ length: rounds }, (_, i) => fight.roundStats.find(({ round }) => round === i + 1)?.[side]);
	const sum = (key: keyof NonNullable<RoundBreakdown["red"]>) => {
		const values = rows.map((row) => row?.[key]);
		return values.every((value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0)
			? (values as number[]).reduce((total, value) => total + value, 0) : undefined;
	};
	return { significant: sum("sigStrikesLanded"), total: sum("totalStrikesLanded"),
		takedowns: sum("takedownsLanded"), knockdowns: sum("knockdowns") };
}

function mergeStats(previous?: Stats, current?: Stats): Stats | undefined {
	if (!current) return previous;
	return {
		significant: current.significant ?? previous?.significant, total: current.total ?? previous?.total,
		takedowns: current.takedowns ?? previous?.takedowns, knockdowns: current.knockdowns ?? previous?.knockdowns,
	};
}

function match(row: LiveFight, fight: Fight) {
	return row.eventId === null || row.eventId === fight.eventId
		? [fight.id, fight.liveTrackingId, fight.providerBoutId].includes(row.fightId)
		: false;
}

function explicitActive(row: LiveFight): boolean {
	return row.status === "live" || row.status === "paused" || row.status === "intermission";
}

function seconds(value: string | null): number | undefined {
	const match = value?.match(/^(\d{1,2}):([0-5]\d)$/);
	if (match) return Number(match[1]) * 60 + Number(match[2]);
}

function nextMatchup(fights: Fight[], current: Fight) {
	if (current.order === null) return;
	const next = fights.find((fight) => fight.order !== null && fight.order < current.order!
		&& fight.status === "upcoming");
	const bout = next && boutFor(next, 1);
	return bout && matchup(bout);
}

export function citoSnapshot(input: Input, previous?: FightSnapshot): { snapshot: FightSnapshot; end: boolean } | undefined {
	const { event, cardAt, live, liveAt } = input;
	if (event.status === "cancelled") return previous ? { snapshot: previous, end: true } : undefined;
	const fights = bouts(event);
	const prior = fights.find((fight) => fight.id === previous?.bout?.id);
	const active = fights.flatMap((fight) => {
		const rows = live?.liveFights.filter((row) => match(row, fight) && explicitActive(row)) ?? [];
		return rows.length === 1 && fight.status !== "completed" ? [{ fight, row: rows[0] }] : [];
	});
	const observed = active.length === 1 ? active[0] : undefined;
	const completedEvent = event.status === "completed";
	const final = completedEvent && fights.length > 0 && fights.every((fight) => fight.order !== null)
		? fights.at(-1) : undefined;
	const fight = final ?? (observed && (!prior || prior === observed.fight || prior.status === "completed"
		|| previous?.phase === "upcoming") ? observed.fight : prior);
	const selected = fight ?? (!previous
		? [...fights].reverse().find((fight) => fight.order !== null && fight.status === "completed" && result(fight))
			?? (event.status === "upcoming" ? fights.find((fight) => fight.order !== null && fight.status === "upcoming") : undefined)
		: undefined);
	if (!selected) return;
	if (previous && !prior && !completedEvent) return;

	const same = selected.id === previous?.bout?.id;
	const bout = same && previous?.bout ? previous.bout : boutFor(selected, (previous?.bout?.order ?? 0) + 1);
	if (!bout) return;
	const official = result(selected);
	const previousResult = prior && !same ? result(prior) ?? previous?.result : undefined;
	const lastBout = previousResult && previous?.bout ? { ...matchup(previous.bout), ...previousResult } : previous?.lastBout;
	const nextBout = completedEvent ? undefined : nextMatchup(fights, selected);
	const base = { bout, lastBout, nextBout };
	if (official) {
		const snapshot: FightSnapshot = {
			...base, phase: "finished", sampledAtMs: Math.max(cardAt, previous?.sampledAtMs ?? 0), result: official,
			left: mergeStats(same ? previous?.left : undefined, totals(selected, "red", official.round)),
			right: mergeStats(same ? previous?.right : undefined, totals(selected, "blue", official.round)),
		};
		return { snapshot, end: completedEvent };
	}
	if (completedEvent && previous) return { snapshot: { ...previous, nextBout: undefined }, end: true };
	if (observed?.fight === selected && liveAt !== undefined && (!same || previous?.phase !== "finished")) {
		const { row } = observed;
		const round = row.currentRound;
		if (round !== null && (!Number.isInteger(round) || round < 1 || round > bout.totalRounds)) return;
		if (same && previous?.round && (!round || round < previous.round)) return;
		const remaining = input.remainingClock ? seconds(row.clock) : undefined;
		const phase = row.status === "paused" ? "paused" : row.status === "intermission" ? "intermission" : "live";
		const repeatsClock = same && previous?.phase === phase && previous.round === (round ?? undefined)
			&& previous.clock?.remainingSeconds === remaining && previous.clock?.running;
		const anchor = repeatsClock ? previous?.clock?.sampledAtMs ?? previous?.sampledAtMs ?? liveAt : liveAt;
		const clock = remaining !== undefined && remaining <= bout.roundDurationSeconds
			? { remainingSeconds: remaining, running: phase === "live", ...(phase === "live" ? { sampledAtMs: anchor } : {}) } : undefined;
		const staleAtMs = clock?.running ? anchor + (clock.remainingSeconds + 45) * 1000 : liveAt + 90_000;
		return { snapshot: {
			...base, phase, round: round ?? undefined, clock, sampledAtMs: liveAt,
			staleAtMs,
			left: mergeStats(same ? previous?.left : undefined, row.stats?.red),
			right: mergeStats(same ? previous?.right : undefined, row.stats?.blue),
		}, end: false };
	}
	if (selected.status === "upcoming" && (!previous || previous.phase === "upcoming")) {
		return { snapshot: { ...base, phase: "upcoming", sampledAtMs: cardAt }, end: false };
	}
}

export function activityStart(event: MmaEvent, snapshot: FightSnapshot): ActivityStart | undefined {
	const bout = snapshot.bout;
	if (!bout) return;
	return { attributes: {
		fightId: bout.id, eventId: event.id, event: [...event.name].slice(0, 96).join(""),
		left: bout.left, right: bout.right, totalRounds: bout.totalRounds, isDemo: false,
	}, snapshot };
}
