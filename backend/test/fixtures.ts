export const fighter = {
	slug: "luna-reyes", name: "Luna Reyes", firstName: "Luna", lastName: "Reyes",
	division: "Women's Flyweight", heightInches: "65", country: "Peru",
	record: { wins: 12, losses: 2, noContest: 0 },
	stats: {
		strikingAccuracy: 0.52, takedownAvgPer15Min: 1.25,
		winsByMethod: { dec: { count: 6 }, sub: { count: 4 }, "ko-tko": { count: 2 } },
	},
};

const corners = [
	{ fighterSlug: "luna-reyes", fighterName: "Luna Reyes", corner: "red", outcome: "win" },
	{ fighterSlug: "maria-sol", fighterName: "María Sol", corner: "blue", outcome: "loss" },
];

export const pastEvent = {
	slug: "ufc-900", title: "UFC 900", shortTitle: "Reyes vs Sol",
	startsAt: "2026-12-12T22:00:00Z", status: "completed",
	venue: "Arena Norte", city: "Lima", country: "Peru",
};

export const completedFight = {
	id: "13579", liveBoutId: "ufc-13579", eventSlug: "ufc-900", status: "completed",
	cardSection: "Main Card", boutOrder: 1001, weightClass: "Women's Flyweight", scheduledRounds: 3,
	winnerFighterSlug: "luna-reyes", method: "Submission", methodDetails: "Armbar",
	resultRound: 2, resultTime: "1:23", titleBout: false,
	fighters: corners,
	roundStats: [
		{
			round: 2, fighterSlug: "luna-reyes", significantStrikes: "5 of 8", totalStrikes: "14 of 20",
			takedowns: "0 of 0", knockdowns: 0, submissionAttempts: 1, controlTime: "1:02",
			head: "4 of 6", body: "1 of 2",
		},
		{
			round: 2, fighterSlug: "maria-sol", significantStrikes: "0 of 0",
			takedowns: "--", controlTime: "--", head: "0 of 0",
		},
	],
};

export const mediaRankings = [
	{
		division: "Women's Flyweight", rank: null, isChampion: true, fighterSlug: "luna-reyes",
		fighterName: "Luna Reyes",
	},
	{
		division: "Women's Flyweight", rank: 1, rankChange: -1, fighterSlug: "maria-sol",
		fighterName: "María Sol",
	},
	{
		division: "Women's Flyweight", rank: 1, rankChange: 1, fighterSlug: "nora-luz",
		fighterName: "Nora Luz",
	},
];

export function scheduledEvent(startTime: number) {
	return {
		...pastEvent,
		slug: "ufc-901", title: "UFC 901", status: "scheduled",
		startsAt: new Date(startTime).toISOString(), bouts: [],
	};
}

export function upstream(data: unknown, meta: object = {}, headers?: HeadersInit): Response {
	return Response.json({ success: true, data, meta }, { headers });
}
