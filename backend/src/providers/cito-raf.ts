import { ApiError } from "../errors";
import { RAF } from "../organizations";
import type { CitoClient } from "./cito";
import { bool, date, identifier, image, invalidData, list, number, object, optionalObject, text } from "./cito-decode";

function athleteRef(value: unknown) {
	const row = object(value);
	return { ...RAF, id: identifier(row.slug), name: text(row.name) ?? invalidData() };
}

function headshot(value: unknown) {
	const row = optionalObject(value);
	const url = image(row?.url);
	if (!row || !url) return null;
	return {
		url, width: number(row.width), height: number(row.height), kind: text(row.kind),
		credit: text(row.credit), license: text(row.license),
		licenseUrl: text(row.licenseUrl), attributionUrl: text(row.attributionUrl),
	};
}

function athlete(value: unknown) {
	const row = object(value);
	const record = optionalObject(row.record);
	return {
		...athleteRef(row), gender: text(row.gender), country: text(row.country),
		countryName: text(row.countryName), hometown: text(row.hometown), club: text(row.club), division: text(row.division),
		age: number(row.age), birthDate: date(row.birthDate), heightCm: number(row.heightCm),
		record: record && {
			wins: number(record.wins), losses: number(record.losses),
			draws: number(record.draws), bouts: number(record.bouts),
		},
		headshot: headshot(row.headshot),
		titles: row.titles == null ? null : list(row.titles).map((value) => {
			const title = object(value);
			return { id: identifier(title.titleKey), name: text(title.name), type: text(title.type) };
		}),
	};
}

function eventSummary(value: unknown) {
	const row = object(value);
	const counts = optionalObject(row.bouts);
	const location = optionalObject(row.location);
	return {
		...RAF, id: identifier(row.slug), name: text(row.name) ?? invalidData(),
		headline: text(row.headline), status: text(row.status), date: date(row.date),
		startsAt: date(row.startsAt), localTime: text(row.localTime), timeZone: text(row.timezone),
		venue: text(location?.venue), city: text(location?.city), country: text(location?.country),
		boutCount: number(counts?.total ?? row.bouts), completedBoutCount: number(counts?.completed ?? row.completed),
		lastUpdatedAt: date(row.lastUpdatedAt),
	};
}

function bout(value: unknown) {
	const row = object(value);
	const weight = optionalObject(row.weightClass);
	const result = optionalObject(row.result);
	const event = object(row.event);
	return {
		...RAF, id: identifier(row.boutId),
		event: { ...RAF, id: identifier(event.slug), name: text(event.name), date: date(event.date) },
		status: text(row.status), order: number(row.order), slot: text(row.slot), titleFight: text(row.titleFight),
		weightClass: weight && {
			id: text(weight.key), label: text(weight.label), limitLb: number(weight.limitLb),
			gender: text(weight.gender), crossover: bool(weight.crossover),
		},
		athletes: list(row.athletes).map((value) => {
			const entry = object(value);
			return {
				...athleteRef(entry), headshot: headshot(entry.headshot), score: number(entry.score),
				takedowns: number(entry.takedowns), result: text(entry.result),
			};
		}),
		winner: row.winner == null ? null : athleteRef(row.winner),
		result: result && {
			method: text(result.method), methodConfirmed: bool(result.methodConfirmed), score: text(result.score),
			winnerScore: number(result.winnerScore), loserScore: number(result.loserScore),
			endPeriod: number(result.endPeriod), endClock: text(result.endClock), elapsedSeconds: number(result.elapsedSeconds),
		},
		periods: row.periods == null ? null : list(row.periods).map((value) => {
			const period = object(value);
			return {
				period: number(period.period) ?? invalidData(),
				// The scores are in the same order as the athletes in the bout.
				scores: period.scores == null ? null : list(period.scores).map(number),
			};
		}),
		periodScoresReliable: bool(row.periodScoresReliable),
		lastUpdatedAt: date(row.lastUpdatedAt),
	};
}

function title(value: unknown) {
	const row = object(value);
	return {
		...RAF, id: identifier(row.titleKey), name: text(row.name), type: text(row.type),
		division: text(row.division), gender: text(row.gender), vacant: bool(row.vacant),
		champion: row.champion == null ? null : athleteRef(row.champion),
		previousChampion: row.previousChampion == null ? null : athleteRef(row.previousChampion),
		lastUpdatedAt: date(row.lastUpdatedAt),
	};
}

function division(value: unknown) {
	const row = object(value);
	return {
		...RAF, id: identifier(row.key), name: text(row.name), gender: text(row.gender),
		limitLb: number(row.limitLb), vacant: bool(row.vacant),
		champion: row.champion == null ? null : athleteRef(row.champion),
	};
}

export function createRafProvider(get: CitoClient) {
	return {
		upcoming: async () => {
			const { data } = await get("/events", { status: "scheduled,live", limit: "50" });
			return list(data).map(eventSummary)
				.filter(({ status }) => status === "scheduled" || status === "live")
				.sort((a, b) => (a.startsAt ?? a.date ?? "9999").localeCompare(b.startsAt ?? b.date ?? "9999"));
		},
		history: async () => {
			// The events list applies the Free history window. Coverage indexes the older cards too.
			const { data } = await get("/coverage");
			return list(object(data).events).map(eventSummary)
				.filter((entry) => entry.status === "completed")
				.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
		},
		event: async (id: string) => {
			const { data, meta } = await get(`/events/${encodeURIComponent(id)}/bouts`);
			if (meta.event === null) throw new ApiError({ code: "not_found" });
			const event = eventSummary(meta.event);
			return { ...event, bouts: list(data).map(bout) };
		},
		bout: async (id: string) => bout((await get(`/bouts/${encodeURIComponent(id)}`)).data),
		athletes: async (page: string) => {
			const { data, meta } = await get("/athletes", { page, limit: "50" });
			return { ...RAF, athletes: list(data).map(athlete), nextPage: number(meta.nextPage) };
		},
		search: async (term: string) => {
			const { data } = await get("/search", { q: term });
			return list(data).flatMap((value) => {
				const row = object(value);
				if (row.type !== "athlete" && row.type !== "event") return [];
				return [{ ...athleteRef(row), type: row.type }];
			});
		},
		athlete: async (id: string) => athlete((await get(`/athletes/${encodeURIComponent(id)}`)).data),
		athleteHistory: async (key: string) => {
			const [id, page] = key.split(":");
			const { data, meta } = await get(`/athletes/${encodeURIComponent(id)}/bouts`, { page, limit: "50" });
			return { ...RAF, bouts: list(data).map(bout), nextPage: number(meta.nextPage) };
		},
		headToHead: async (pair: string) => {
			const [athlete1, athlete2] = pair.split(":");
			const { data } = await get("/h2h", { athlete1, athlete2 });
			const row = object(data);
			const record = object(row.record);
			return {
				...RAF, athletes: list(row.athletes).map(identifier),
				record: { [athlete1]: number(record[athlete1]), [athlete2]: number(record[athlete2]) },
				meetings: list(row.meetings).map((meeting) => ({ ...object(meeting), ...RAF })),
			};
		},
		divisions: async () => list((await get("/divisions")).data).map(division),
		division: async (id: string) => {
			const row = object((await get(`/divisions/${encodeURIComponent(id)}`)).data);
			return {
				...division(row), title: row.title == null ? null : title(row.title),
				athletes: row.athletes == null ? null : list(row.athletes).map(athleteRef),
				recentBouts: row.recentBouts == null ? null : list(row.recentBouts).map(bout),
			};
		},
		champions: async () => list((await get("/champions")).data).map(title),
		title: async (id: string) => {
			const row = object((await get(`/titles/${encodeURIComponent(id)}`)).data);
			return {
				...title(row), changes: list(row.changes).map(object), bouts: list(row.titleBouts).map(bout),
			};
		},
		live: async (id: string) => {
			const row = object((await get(`/live/events/${encodeURIComponent(id)}`)).data);
			return {
				event: { ...eventSummary(row.event), bouts: list(row.card).map(bout) },
				state: text(row.state), inBoutScoring: bool(row.inBoutScoring),
				lastResult: row.lastResult == null ? null : bout(row.lastResult),
			};
		},
	};
}

export type RafProvider = ReturnType<typeof createRafProvider>;
export type RafResource = keyof RafProvider;
export type RafResources = { [K in RafResource]: Awaited<ReturnType<RafProvider[K]>> };
