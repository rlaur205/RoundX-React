import type { RafRankings, RafRankedAthlete, RafRankingBoard } from "../../../src/types/raf-rankings";
import { date, identifier, invalidData, list, object, text } from "./cito-decode";

export const rafRankingsSourceUrl = "https://www.realamericanfreestyle.com/rankings";

function nonnegativeInteger(value: unknown): number {
	if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) invalidData();
	return value;
}

function athlete(value: unknown): RafRankedAthlete {
	const row = object(value);
	return {
		name: text(row.name) ?? invalidData(),
		...(row.officialSlug == null ? {} : { officialSlug: identifier(row.officialSlug) }),
		profileId: row.profileId == null ? null : identifier(row.profileId),
		wins: row.wins == null ? null : nonnegativeInteger(row.wins),
		losses: row.losses == null ? null : nonnegativeInteger(row.losses),
	};
}

export function decodeRafRankings(value: unknown, now: number): RafRankings {
	const row = object(value);
	const publishedAt = date(row.publishedAt);
	if (!publishedAt || Date.parse(publishedAt) > now || row.sourceUrl !== rafRankingsSourceUrl) invalidData();
	const boards = list(row.boards).map((item): RafRankingBoard => {
		const board = object(item);
		const { group, kind, vacant } = board;
		if ((group !== "men" && group !== "women" && group !== "crossover")
			|| (kind !== "p4p" && kind !== "division") || typeof vacant !== "boolean") invalidData();
		const champion = board.champion == null ? null : athlete(board.champion);
		if ((kind === "p4p" && (vacant || champion)) || (vacant && champion)) invalidData();

		const entries = list(board.entries).map((item) => {
			const entry = object(item);
			const rank = entry.rank === null ? null : nonnegativeInteger(entry.rank);
			if (rank === 0) invalidData();
			const delta = entry.delta;
			if (delta != null && (typeof delta !== "number" || !Number.isSafeInteger(delta))) invalidData();
			return {
				rank, athlete: athlete(entry.athlete),
				...(delta === undefined ? {} : { delta }),
				...(entry.previouslyUnranked === true ? { previouslyUnranked: true } : {}),
			};
		}).sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
		if (!champion && !vacant && !entries.length) invalidData();
		return { id: identifier(board.id), name: text(board.name) ?? invalidData(), group, kind, vacant, champion, entries };
	});

	if (new Set(boards.map(({ id }) => id)).size !== boards.length) invalidData();
	for (const group of ["men", "women", "crossover"]) {
		if (boards.filter((board) => board.group === group && board.kind === "p4p").length !== 1
			|| !boards.some((board) => board.group === group && board.kind === "division")) invalidData();
	}
	return { publishedAt, sourceUrl: rafRankingsSourceUrl, boards };
}

export async function loadRafRankings(feed: string, request: typeof fetch = fetch) {
	const url = new URL(feed);
	if (url.protocol !== "https:" || url.username || url.password) invalidData();
	const response = await request(url, {
		headers: { accept: "application/json" }, redirect: "manual", signal: AbortSignal.timeout(5_000),
	});
	if (!response.ok) invalidData();
	return decodeRafRankings(await response.json(), Date.now());
}
