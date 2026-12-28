import type { DivisionId, WinMethod } from "../../../src/types/mma";
import { ApiError } from "../errors";
import {
	divisions, type EventSummary, type FighterProfile, type FighterSummary, type Fight,
	type FightHistory, type LiveBoard, type MmaEvent, type RankingBoard, type RoundBreakdown,
} from "../mma";

type Row = Record<string, unknown>;

export function invalidData(): never {
	throw new ApiError({ code: "invalid_upstream_data" });
}

export function object(value: unknown): Row {
	return optionalObject(value) ?? invalidData();
}

export function optionalObject(value: unknown): Row | null {
	if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
	return value as Row;
}

export function list(value: unknown): unknown[] {
	return Array.isArray(value) ? value : invalidData();
}

export function text(value: unknown): string | null {
	return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function number(value: unknown): number | null {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value !== "string" || !/^-?\d+(?:\.\d+)?$/.test(value)) return null;
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : null;
}

export function bool(value: unknown): boolean | null {
	return typeof value === "boolean" ? value : null;
}

export function identifier(value: unknown): string {
	const id = text(value);
	return id && /^[a-z0-9][a-z0-9-]{0,127}$/.test(id) ? id : invalidData();
}

export function date(value: unknown): string | null {
	const iso = text(value);
	return iso && /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(iso) && Number.isFinite(Date.parse(iso)) ? iso : null;
}

function timeZone(value: unknown): string | undefined {
	const name = text(value);
	if (!name) return;
	try {
		return new Intl.DateTimeFormat("en", { timeZone: name }).resolvedOptions().timeZone;
	} catch {
		return undefined;
	}
}

export function image(value: unknown): string | null {
	const source = text(value);
	const url = source?.startsWith("https://") ? URL.parse(source) : null;
	return url && !url.username && !url.password ? source : null;
}

function profilePhoto(row: Row | null): string | null {
	return image(row?.headshotUrl) ?? image(row?.imageUrl) ?? image(row?.proxiedImageUrl);
}

function division(value: unknown): DivisionId | null {
	const name = text(value)?.toLowerCase().replace(/[’']/g, "");
	if (name?.startsWith("mens pound-for-pound")) return "p4p_men";
	if (name?.startsWith("womens pound-for-pound")) return "p4p_women";
	const normalized = name?.replace(/^womens /, "women ").replace(/[ -]/g, "_");
	return divisions.find((candidate) => candidate === normalized) ?? null;
}

function weightDivision(value: unknown): FighterProfile["division"] {
	const id = division(value);
	return id === "p4p_men" || id === "p4p_women" ? null : id;
}

export function gender(divisionId: DivisionId): "men" | "women" {
	return divisionId === "p4p_women" || divisionId.startsWith("women_") ? "women" : "men";
}

function status(value: unknown): Fight["status"] {
	switch (value) {
		case "live": return "live";
		case "completed": case "final": return "completed";
		case "scheduled": case "confirmed": case "upcoming": return "upcoming";
		case "cancelled": return "cancelled";
		default: return "unknown";
	}
}

function method(label: string | null): WinMethod | null {
	switch (label?.toLowerCase()) {
		case "ko/tko": return "KO/TKO";
		case "submission": return "SUB";
		case "decision - unanimous": return "U-DEC";
		case "decision - split": return "S-DEC";
		case "decision - majority": return "M-DEC";
		case "draw": case "decision - draw": return "DRAW";
		case "no contest": return "NC";
		default: return null;
	}
}

function landedAttempted(value: unknown): [number | null, number | null] {
	const match = text(value)?.match(/^(\d+) of (\d+)$/);
	return match ? [number(match[1]), number(match[2])] : [null, null];
}

function roundStats(row: Row): NonNullable<RoundBreakdown["red"]> {
	const [totalStrikesLanded, totalStrikesAttempted] = landedAttempted(row.totalStrikes);
	const [sigStrikesLanded, sigStrikesAttempted] = landedAttempted(row.significantStrikes);
	const [takedownsLanded, takedownsAttempted] = landedAttempted(row.takedowns);
	const time = text(row.controlTime)?.match(/^(\d+):([0-5]\d)$/);
	return {
		totalStrikesLanded, totalStrikesAttempted, sigStrikesLanded, sigStrikesAttempted,
		takedownsLanded, takedownsAttempted,
		knockdowns: number(row.knockdowns),
		subAttempts: number(row.submissionAttempts),
		controlTimeSeconds: time ? Number(time[1]) * 60 + Number(time[2]) : null,
		sigStrikesTarget: {
			head: landedAttempted(row.head)[0],
			body: landedAttempted(row.body)[0],
			leg: landedAttempted(row.leg)[0],
		},
	};
}

function rounds(value: unknown, redId: string | undefined, blueId: string | undefined): RoundBreakdown[] {
	const byRound = new Map<number, RoundBreakdown>();
	for (const valueRow of value == null ? [] : list(value)) {
		const row = object(valueRow);
		const round = number(row.round);
		if (!round || !Number.isInteger(round) || round < 1) invalidData();
		const slug = text(row.fighterSlug);
		const corner = slug && slug === redId ? "red" : slug && slug === blueId ? "blue" : null;
		if (!corner) continue;
		const entry = byRound.get(round) ?? { round, red: null, blue: null };
		entry[corner] = roundStats(row);
		byRound.set(round, entry);
	}
	return [...byRound.values()].sort((a, b) => a.round - b.round);
}

function fighterSummary(id: unknown, name: unknown, photoUrl: string | null, country: unknown): FighterSummary {
	return { id: identifier(id), name: text(name) ?? invalidData(), photoUrl, countryName: text(country) };
}

function cornerSummary(row: Row | undefined): FighterSummary | null {
	// Pending bouts can still have an unlinked or unknown opponent.
	if (!row || !text(row.fighterSlug) || !text(row.fighterName)) return null;
	const photo = image(row.imageUrl) ?? profilePhoto(optionalObject(row.profile));
	return fighterSummary(row.fighterSlug, row.fighterName, photo, row.country);
}

export function fight(value: unknown, eventId: string): Fight {
	const row = object(value);
	const fighters = list(row.fighters).map(object);
	const red = fighters.find((fighter) => fighter.corner === "red")
		?? (fighters[0]?.corner == null ? fighters[0] : undefined);
	const blue = fighters.find((fighter) => fighter.corner === "blue")
		?? (fighters[1]?.corner == null ? fighters[1] : undefined);
	const redFighter = cornerSummary(red);
	const blueFighter = cornerSummary(blue);
	const labeledSegment = row.cardSection === "Main Card" ? "main"
		: row.cardSection === "Prelims" ? "prelims"
			: row.cardSection === "Early Prelims" ? "early_prelims" : null;
	// Historical imports may populate Main Card as a placeholder for every bout.
	const rawOrder = number(row.boutOrder);
	const sectionOrder = number(row.cardSectionOrder);
	const position = text(row.cardPosition);
	const numbered = position?.match(/^(Main Card|Prelims|Early Prelims) ([1-9]\d?)$/);
	const sectionIndex = labeledSegment === "main" ? 1 : labeledSegment === "prelims" ? 2
		: labeledSegment === "early_prelims" ? 3 : null;
	const encoded = sectionIndex !== null && rawOrder !== null && Number.isInteger(rawOrder)
		&& rawOrder > sectionIndex * 1000 && rawOrder < (sectionIndex + 1) * 1000;
	const order = encoded ? rawOrder : numbered?.[1] === row.cardSection && sectionIndex !== null
		? sectionIndex * 1000 + Number(numbered?.[2]) : null;
	const segment = order !== null || (sectionIndex !== null && sectionOrder === sectionIndex)
		|| labeledSegment === "prelims" || labeledSegment === "early_prelims" ? labeledSegment : null;
	const sourceResult = optionalObject(row.result);
	const fightStatus = row.isCancelled === true ? "cancelled"
		: row.status == null && sourceResult ? "completed" : status(row.status);
	const methodLabel = text(row.method ?? sourceResult?.method);
	const winMethod = method(methodLabel);
	const winner = text(row.winnerFighterSlug);
	const winnerCorner = sourceResult?.winner === "red" || red?.outcome === "win" || (winner && winner === redFighter?.id) ? "red"
		: sourceResult?.winner === "blue" || blue?.outcome === "win" || (winner && winner === blueFighter?.id) ? "blue"
			: red?.outcome === "draw" || winMethod === "DRAW" ? "draw"
				: red?.outcome === "no_contest" || winMethod === "NC" ? "nc" : null;

	return {
		id: identifier(row.id),
		eventId,
		providerBoutId: text(row.dataId) ?? undefined,
		liveTrackingId: text(row.liveBoutId),
		status: fightStatus,
		segment,
		order,
		isMainEvent: segment === "main" && order === 1001 && fightStatus !== "cancelled",
		isCoMainEvent: segment === "main" && order === 1002 && fightStatus !== "cancelled",
		isTitleFight: row.titleBout === true ? true : segment === null ? null : bool(row.titleBout),
		weightClass: text(row.weightClass),
		division: weightDivision(row.weightClass),
		scheduledRounds: number(row.scheduledRounds),
		redFighter,
		blueFighter,
		result: fightStatus === "completed" && (methodLabel || winnerCorner) ? {
			winnerCorner, method: winMethod, methodLabel, methodDetail: text(row.methodDetails),
			round: number(row.resultRound ?? sourceResult?.round), time: text(row.resultTime ?? sourceResult?.time),
		} : null,
		roundStats: rounds(row.roundStats, text(red?.fighterSlug) ?? undefined, text(blue?.fighterSlug) ?? undefined),
	};
}

export function eventSummary(row: Row): EventSummary {
	return {
		id: identifier(row.slug),
		name: text(row.title ?? row.name) ?? invalidData(),
		shortName: text(row.shortTitle),
		promotion: "UFC",
		status: row.isLive === true ? "live" : status(row.status),
		dateIso: date(row.startsAt),
		eventTimeZone: timeZone(row.eventTimeZone) ?? timeZone(row.venueTimeZone),
		venue: text(row.venue),
		city: text(row.city),
		countryName: text(row.country),
		posterUrl: image(row.imageUrl),
	};
}

export function event(value: unknown): MmaEvent {
	const row = object(value);
	const summary = eventSummary(row);
	const fights = row.bouts == null ? null : list(row.bouts).map((bout) => fight(bout, summary.id));
	fights?.sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER));
	return { ...summary, fights };
}

function centimeters(value: unknown): number | null {
	const inches = number(value);
	return inches === null ? null : Math.round(inches * 254) / 100;
}

function percent(value: unknown): number | null {
	const ratio = number(value);
	return ratio === null || ratio < 0 || ratio > 1 ? null : Math.round(ratio * 10000) / 100;
}

export function fighter(value: unknown): FighterProfile {
	const row = object(value);
	const summary = fighterSummary(row.slug, row.name, profilePhoto(row), row.country);
	const divisionId = weightDivision(row.division);
	const record = optionalObject(row.record);
	const stats = optionalObject(row.stats);
	const wins = optionalObject(stats?.winsByMethod);
	return {
		...summary,
		firstName: text(row.firstName), lastName: text(row.lastName), nickname: text(row.nickname),
		division: divisionId, gender: divisionId ? gender(divisionId) : null,
		isActive: bool(row.isActive), age: number(row.age), heightCm: centimeters(row.heightInches),
		weightLbs: number(row.weightLbs), reachCm: centimeters(row.reachInches),
		stance: text(row.stance), team: text(row.trainsAt),
		record: {
			wins: number(record?.wins ?? row.recordWins),
			losses: number(record?.losses ?? row.recordLosses),
			draws: number(record?.draws ?? row.recordDraws),
			noContests: number(record?.noContest ?? row.recordNoContest),
		},
		winDistribution: wins && {
			koWins: number(optionalObject(wins["ko-tko"])?.count),
			subWins: number(optionalObject(wins.sub)?.count),
			decWins: number(optionalObject(wins.dec)?.count),
		},
		careerStats: stats && {
			sigStrikesLandedPerMin: number(stats.sigStrikesLandedPerMin),
			strikingAccuracyPct: percent(stats.strikingAccuracy),
			sigStrikesAbsorbedPerMin: number(stats.sigStrikesAbsorbedPerMin),
			strikingDefensePct: percent(stats.sigStrikeDefense),
			takedownsAvgPer15Min: number(stats.takedownAvgPer15Min),
			takedownAccuracyPct: percent(stats.takedownAccuracy),
			takedownDefensePct: percent(stats.takedownDefense),
			submissionsAvgPer15Min: number(stats.submissionAvgPer15Min),
		},
	};
}

export function history(value: unknown, meta: Row): FightHistory {
	const rows = list(object(value).fights);
	const fights: FightHistory["fights"] = [];
	for (const item of rows) {
		const row = object(item);
		const result = row.result;
		if (row.isUpcoming === true || row.isExhibition === true) continue;
		if (result !== "W" && result !== "L" && result !== "D" && result !== "NC") continue;
		const opponentName = text(optionalObject(row.opponent)?.name);
		if (!opponentName) continue;
		fights.push({
			fightId: text(row.boutId), opponentName, result, method: text(row.method),
			round: number(row.round), time: text(row.time), eventName: text(optionalObject(row.event)?.name),
			dateIso: date(row.date), isTitleFight: bool(row.titleFight),
		});
	}
	return {
		fights,
		historyWindowDays: number(optionalObject(meta.historyWindow)?.days),
		hasMore: bool(meta.hasMore),
	};
}

export function rankings(value: unknown): RankingBoard[] {
	const boards = new Map<DivisionId, RankingBoard>();
	for (const item of list(value)) {
		const row = object(item);
		const id = division(row.division);
		if (!id || !text(row.fighterSlug)) continue;
		const profile = optionalObject(row.fighter);
		const photo = image(row.imageUrl) ?? profilePhoto(profile);
		const fighter = fighterSummary(row.fighterSlug, row.fighterName, photo, row.country);
		const board = boards.get(id) ?? { division: id, gender: gender(id), champion: null, entries: [] };
		const rank = number(row.rank);
		if (row.isChampion === true) board.champion = fighter;
		if (rank !== null && rank > 0) board.entries.push({ rank, fighter, delta: number(row.rankChange) });
		boards.set(id, board);
	}
	return [...boards.values()].map((board) => ({
		...board, entries: board.entries.sort((a, b) => a.rank - b.rank),
	}));
}

function liveCornerStats(value: unknown) {
	const row = optionalObject(value);
	if (!row) return;
	const count = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0
		? value : undefined;
	const stats = {
		significant: count(row.sigStrikes), takedowns: count(row.takedowns),
		total: count(row.totalStrikes), knockdowns: count(row.knockdowns),
	};
	return Object.values(stats).some((value) => value !== undefined) ? stats : undefined;
}

export function live(value: unknown, meta: Row): LiveBoard {
	const data = object(value);
	const liveFights = list(data.liveBouts).map((item) => {
		const row = object(item);
		const stats = optionalObject(row.liveStats);
		const red = liveCornerStats(stats?.red);
		const blue = liveCornerStats(stats?.blue);
		return {
			...(red || blue ? { stats: { red, blue } } : {}),
			fightId: identifier(row.boutId), eventId: text(row.eventSlug),
			status: text(row.status) ?? invalidData(), currentRound: number(row.currentRound),
			clock: text(row.currentTime),
			redName: text(optionalObject(row.red)?.fighterName),
			blueName: text(optionalObject(row.blue)?.fighterName),
		};
	});
	const events = (data.events == null ? [] : list(data.events)).map(object)
		.filter((row) => row.status === "live" || row.eventStatus === "live")
		.map((row) => ({ eventId: identifier(row.eventSlug) }));
	return {
		state: liveFights.length || events.length ? "tracking" : "idle",
		providerLagSeconds: number(meta.lagSeconds), recommendedPollSeconds: number(meta.recommendedPollSeconds),
		events, liveFights,
	};
}
