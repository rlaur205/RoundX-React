// Trimmed Cito playground responses. Tests supply synthetic schedules for fight night.
export const rafPast = {
	slug: "raf13", name: "RAF 13", headline: "Covington vs Muhammad", status: "completed",
	date: "2026-09-18", startsAt: "2026-09-19T00:00:00.000Z", timezone: "America/New_York",
	location: { city: "Miami", venue: "Watsco Center", country: null }, bouts: { total: 13, completed: 13 },
};

export const rafScheduled = {
	slug: "raf17", name: "RAF 17", headline: "Tsarukyan vs Cejudo", status: "scheduled",
	date: "2027-01-23", startsAt: "2027-01-24T01:00:00.000Z", timezone: "America/New_York",
	location: { city: "Charlotte", venue: "Bojangles Coliseum", country: null }, bouts: { total: 12, completed: 0 },
};

export const rafAthlete = {
	slug: "colby-covington", name: "Colby Covington", gender: "male", club: "MMA Masters",
	country: "USA", heightCm: 180, record: { wins: 5, losses: 0, draws: 0, bouts: 5 },
	headshot: {
		url: "https://api.citoapi.com/api/v1/public/images/raf/athletes/colby-covington?v=ef94527018",
		kind: "official", width: 600, height: 750, credit: "© Real American Freestyle",
		license: "All rights reserved by the rights holder. Official promotional image: credit the rights holder, do not alter or use it to imply endorsement.",
		licenseUrl: null, attributionUrl: null,
	},
};

export const rafBout = {
	boutId: "raf13--belal-muhammad--colby-covington",
	event: { slug: rafPast.slug, name: rafPast.name, date: rafPast.date },
	weightClass: { key: "crossover-cruiserweight", label: "Cruiserweight Crossover", crossover: true },
	status: "completed", order: 1, slot: "MAIN EVENT", titleFight: "championship",
	athletes: [
		{ ...rafAthlete, score: 10, takedowns: 2, result: "win" },
		{ slug: "belal-muhammad", name: "Belal Muhammad", score: 0, takedowns: 0, result: "loss" },
	],
	winner: { slug: rafAthlete.slug, name: rafAthlete.name },
	result: {
		method: "tech_fall", methodConfirmed: true, score: "10-0", winnerScore: 10, loserScore: 0,
		margin: 10, endPeriod: 2, endClock: "1:23", elapsedSeconds: 203,
	},
	periods: [{ period: 1, scores: [6, 0] }, { period: 2, scores: [4, 0] }],
	periodScoresReliable: true,
};

export const rafTitle = {
	titleKey: "men-heavyweight", name: "Heavyweight", type: "undisputed", gender: "male",
	division: "Heavyweight", vacant: false, previousChampion: null,
	champion: { slug: "wyatt-hendrickson", name: "Wyatt Hendrickson" },
};
