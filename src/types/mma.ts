export type FightStatus = 'live' | 'upcoming' | 'completed';

export type CardSegment = 'main' | 'prelims' | 'early_prelims';

export type WinMethod =
  | 'KO/TKO'
  | 'SUB'
  | 'U-DEC'
  | 'S-DEC'
  | 'M-DEC'
  | 'DRAW'
  | 'NC';

export type GenderCategory = 'men' | 'women';

export type DivisionId =
  | 'p4p_men'
  | 'p4p_women'
  | 'heavyweight'
  | 'light_heavyweight'
  | 'middleweight'
  | 'welterweight'
  | 'lightweight'
  | 'featherweight'
  | 'bantamweight'
  | 'flyweight'
  | 'women_bantamweight'
  | 'women_flyweight'
  | 'women_strawweight';

export interface FighterRecord {
  wins: number;
  losses: number;
  draws: number;
  noContests?: number;
  koWins: number;
  subWins: number;
  decWins: number;
}

export interface FighterCareerStats {
  sigStrikesLandedPerMin: number;
  strikingAccuracyPct: number;
  sigStrikesAbsorbedPerMin: number;
  strikingDefensePct: number;
  takedownsAvgPer15Min: number;
  takedownAccuracyPct: number;
  takedownDefensePct: number;
  submissionsAvgPer15Min: number;
}

export interface FightHistoryEntry {
  id: string;
  fightId?: string;
  opponentName: string;
  result: 'W' | 'L' | 'D' | 'NC';
  method: WinMethod;
  methodDetail?: string;
  round: number;
  time: string;
  eventName: string;
  dateIso: string;
  isTitleFight?: boolean;
}

export interface Fighter {
  id: string;
  firstName: string;
  lastName: string;
  nickname?: string;
  countryCode: string;
  countryName: {
    es: string;
    en: string;
  };
  division: Exclude<DivisionId, 'p4p_men' | 'p4p_women'>;
  gender: GenderCategory;
  isChampion?: boolean;
  rank?: number;
  p4pRank?: number;
  age: number;
  heightCm: number;
  weightLbs: number;
  reachCm: number;
  stance: 'Orthodox' | 'Southpaw' | 'Switch';
  team?: string;
  photoUrl?: string;
  record: FighterRecord;
  careerStats: FighterCareerStats;
  history: FightHistoryEntry[];
}

export interface StrikeTargets {
  head: number;
  body: number;
  leg: number;
}

export interface FighterRoundStats {
  totalStrikesLanded: number;
  totalStrikesAttempted: number;
  sigStrikesLanded: number;
  sigStrikesAttempted: number;
  takedownsLanded: number;
  takedownsAttempted: number;
  knockdowns: number;
  subAttempts: number;
  controlTimeSeconds: number;
  sigStrikesTarget: StrikeTargets;
}

export interface RoundBreakdown {
  round: number;
  red: FighterRoundStats;
  blue: FighterRoundStats;
}

export interface FightResult {
  winnerCorner: 'red' | 'blue' | 'draw' | 'nc';
  method: WinMethod;
  methodDetail: {
    es: string;
    en: string;
  };
  round: number;
  time: string;
}

export interface Fight {
  id: string;
  eventId: string;
  segment: CardSegment;
  order: number;
  isMainEvent?: boolean;
  isCoMainEvent?: boolean;
  isTitleFight?: boolean;
  division: Exclude<DivisionId, 'p4p_men' | 'p4p_women'>;
  scheduledRounds: 3 | 5;
  status: FightStatus;
  currentRound?: number;
  clockSecondsRemaining?: number;
  redFighterId: string;
  blueFighterId: string;
  roundStats: RoundBreakdown[];
  result?: FightResult;
}

export type EventStatus = 'live' | 'upcoming' | 'completed';

export interface MmaEvent {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  promotion: 'UFC';
  status: EventStatus;
  dateIso: string;
  prelimsDateIso?: string;
  earlyPrelimsDateIso?: string;
  venue: string;
  city: string;
  countryCode: string;
  fights: Fight[];
}

export interface RankingEntry {
  rank: number;
  fighterId: string;
  delta: number;
}

export interface DivisionRankings {
  division: DivisionId;
  gender: GenderCategory;
  championId?: string;
  titleDefenses?: number;
  entries: RankingEntry[];
}

export type ThemePreference = 'system' | 'light' | 'dark';
export type LanguagePreference = 'system' | 'es' | 'en';

export interface NotificationPreferences {
  liveFightStart: boolean;
  mainEventReminder: boolean;
  finalResults: boolean;
}

export interface AppSettings {
  themePreference: ThemePreference;
  languagePreference: LanguagePreference;
  dataSaver: boolean;
  notifications: NotificationPreferences;
}

export interface HomeSnapshot {
  featuredEvent: MmaEvent | null;
  nextCountdownEvent: MmaEvent | null;
  liveFights: Fight[];
  recentResults: Fight[];
}
