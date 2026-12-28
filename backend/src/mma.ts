import type { Stats } from "../../src/features/live-activities/contract";
import type {
	CardSegment, DivisionId, FighterCareerStats, FighterRoundStats, FightStatus,
	GenderCategory, WinMethod,
} from "../../src/types/mma";

export const divisions = [
	"p4p_men", "p4p_women", "heavyweight", "light_heavyweight", "middleweight",
	"welterweight", "lightweight", "featherweight", "bantamweight", "flyweight",
	"women_bantamweight", "women_flyweight", "women_strawweight",
] as const satisfies readonly DivisionId[];

type WeightDivision = Exclude<DivisionId, "p4p_men" | "p4p_women">;
type NullableFields<T> = { [K in keyof T]: T[K] | null };

export interface FighterSummary {
	id: string;
	name: string;
	photoUrl: string | null;
	countryName: string | null;
}

export interface FighterProfile extends FighterSummary {
	firstName: string | null;
	lastName: string | null;
	nickname: string | null;
	division: WeightDivision | null;
	gender: GenderCategory | null;
	isActive: boolean | null;
	age: number | null;
	heightCm: number | null;
	weightLbs: number | null;
	reachCm: number | null;
	stance: string | null;
	team: string | null;
	record: NullableFields<{ wins: number; losses: number; draws: number; noContests: number }>;
	winDistribution: NullableFields<{ koWins: number; subWins: number; decWins: number }> | null;
	careerStats: NullableFields<FighterCareerStats> | null;
}

export type FighterComparisonProfile = Pick<FighterProfile, "id" | "age" | "heightCm" | "reachCm" | "stance"> & {
	record: Pick<FighterProfile["record"], "wins" | "losses" | "draws">;
};

export interface FightHistory {
	fights: {
		fightId: string | null;
		opponentName: string;
		result: "W" | "L" | "D" | "NC";
		method: string | null;
		round: number | null;
		time: string | null;
		eventName: string | null;
		dateIso: string | null;
		isTitleFight: boolean | null;
	}[];
	historyWindowDays: number | null;
	hasMore: boolean | null;
}

export interface FightResult {
	winnerCorner: "red" | "blue" | "draw" | "nc" | null;
	method: WinMethod | null;
	methodLabel: string | null;
	methodDetail: string | null;
	round: number | null;
	time: string | null;
}

type RoundStats = Omit<NullableFields<FighterRoundStats>, "sigStrikesTarget"> & {
	sigStrikesTarget: NullableFields<FighterRoundStats["sigStrikesTarget"]>;
};

export interface RoundBreakdown {
	round: number;
	red: RoundStats | null;
	blue: RoundStats | null;
}

export interface Fight {
	id: string;
	eventId: string;
	liveTrackingId: string | null;
	status: FightStatus | "cancelled" | "unknown";
	segment: CardSegment | null;
	order: number | null;
	providerBoutId?: string;
	isMainEvent?: boolean;
	isCoMainEvent?: boolean;
	isTitleFight: boolean | null;
	weightClass: string | null;
	division: WeightDivision | null;
	scheduledRounds: number | null;
	redFighter: FighterSummary | null;
	blueFighter: FighterSummary | null;
	result: FightResult | null;
	roundStats: RoundBreakdown[];
}

export interface EventSummary {
	id: string;
	name: string;
	shortName: string | null;
	promotion: "UFC";
	status: FightStatus | "cancelled" | "unknown";
	dateIso: string | null;
	eventTimeZone?: string;
	prelimsDateIso?: string;
	earlyPrelimsDateIso?: string;
	venue: string | null;
	city: string | null;
	countryName: string | null;
	posterUrl: string | null;
}

export interface MmaEvent extends EventSummary {
	fights: Fight[] | null;
}

export interface RankingBoard {
	division: DivisionId;
	gender: GenderCategory;
	champion: FighterSummary | null;
	entries: { rank: number; fighter: FighterSummary; delta: number | null }[];
}

export type LiveFight = {
	fightId: string;
	eventId: string | null;
	status: string;
	currentRound: number | null;
	clock: string | null;
	redName: string | null;
	blueName: string | null;
	stats?: { red?: Stats; blue?: Stats };
};

export interface LiveBoard {
	state: "outside_event_window" | "tracking" | "idle";
	providerLagSeconds: number | null;
	recommendedPollSeconds: number | null;
	events: { eventId: string }[];
	liveFights: LiveFight[];
}

export interface Resources {
	upcoming: MmaEvent[];
	recent: MmaEvent[];
	eventSearch: MmaEvent[];
	event: MmaEvent;
	fight: { fight: Fight; event: EventSummary; comparisonProfiles?: FighterComparisonProfile[] };
	rankings: RankingBoard[];
	fighters: { fighters: FighterProfile[]; nextPage: number | null };
	search: FighterProfile[];
	fighter: FighterProfile;
	history: FightHistory;
	live: LiveBoard;
}

export type Resource = keyof Resources;
export type MmaProvider = { [K in Resource]: (id: string) => Promise<Resources[K]> };
