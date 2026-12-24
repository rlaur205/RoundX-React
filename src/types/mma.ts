import type { OrganizationId } from './organization';

import type { LanguagePreference } from '../i18n/languages';

export type FightStatus = 'live' | 'upcoming' | 'completed' | 'cancelled' | 'unknown';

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
  wins: number | null;
  losses: number | null;
  draws: number | null;
  noContests?: number | null;
  koWins: number | null;
  subWins: number | null;
  decWins: number | null;
}

export interface FighterCareerStats {
  sigStrikesLandedPerMin: number | null;
  strikingAccuracyPct: number | null;
  sigStrikesAbsorbedPerMin: number | null;
  strikingDefensePct: number | null;
  takedownsAvgPer15Min: number | null;
  takedownAccuracyPct: number | null;
  takedownDefensePct: number | null;
  submissionsAvgPer15Min: number | null;
}

export interface FightHistoryEntry {
  id: string;
  fightId?: string;
  opponentName: string;
  result: 'W' | 'L' | 'D' | 'NC';
  method: WinMethod | null;
  methodDetail?: string;
  round: number | null;
  time: string | null;
  eventName: string | null;
  dateIso: string | null;
  isTitleFight?: boolean;
}

export interface Fighter {
  id: string;
  name?: string;
  firstName: string;
  lastName: string;
  nickname?: string;
  countryCode?: string;
  countryName: {
    es: string | null;
    en: string | null;
  };
  division: Exclude<DivisionId, 'p4p_men' | 'p4p_women'> | null;
  gender: GenderCategory | null;
  isChampion?: boolean;
  rank?: number;
  p4pRank?: number;
  age: number | null;
  heightCm: number | null;
  weightLbs: number | null;
  reachCm: number | null;
  stance: string | null;
  team?: string;
  photoUrl?: string;
  standingPhotoUrl?: string;
  record: FighterRecord;
  careerStats: FighterCareerStats | null;
  history: FightHistoryEntry[];
  historyWindowDays?: number | null;
  historyHasMore?: boolean | null;
  historyUnavailable?: boolean;
}

export interface StrikeTargets {
  head: number | null;
  body: number | null;
  leg: number | null;
}

export interface FighterRoundStats {
  totalStrikesLanded: number | null;
  totalStrikesAttempted: number | null;
  sigStrikesLanded: number | null;
  sigStrikesAttempted: number | null;
  takedownsLanded: number | null;
  takedownsAttempted: number | null;
  knockdowns: number | null;
  subAttempts: number | null;
  controlTimeSeconds: number | null;
  sigStrikesTarget: StrikeTargets;
}

export interface RoundBreakdown {
  round: number;
  red: FighterRoundStats | null;
  blue: FighterRoundStats | null;
}

export interface FightResult {
  winnerCorner: 'red' | 'blue' | 'draw' | 'nc' | null;
  method: WinMethod | null;
  methodLabel?: string | null;
  methodDetail: {
    es: string;
    en: string;
  };
  round: number | null;
  time: string | null;
}

export interface Fight {
  id: string;
  eventId: string;
  segment: CardSegment | null;
  order: number | null;
  isMainEvent?: boolean;
  isCoMainEvent?: boolean;
  isTitleFight?: boolean;
  division: Exclude<DivisionId, 'p4p_men' | 'p4p_women'> | null;
  weightClass?: string | null;
  scheduledRounds: number | null;
  liveTrackingId?: string | null;
  status: FightStatus;
  currentRound?: number;
  clockSecondsRemaining?: number;
  redFighterId: string;
  blueFighterId: string;
  roundStats: RoundBreakdown[];
  result?: FightResult;
}

export type EventStatus = FightStatus;

export interface MmaEvent {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  promotion: 'UFC';
  status: EventStatus;
  dateIso: string | null;
  eventTimeZone?: string;
  prelimsDateIso?: string;
  earlyPrelimsDateIso?: string;
  venue: string;
  city: string;
  countryCode?: string;
  countryName?: string | null;
  cardAvailable?: boolean;
  fights: Fight[];
}

export interface RankingEntry {
  rank: number;
  fighterId: string;
  delta: number | null;
}

export interface DivisionRankings {
  division: DivisionId;
  gender: GenderCategory;
  championId?: string;
  titleDefenses?: number;
  entries: RankingEntry[];
}

export type ThemePreference = 'system' | 'light' | 'dark';
export type { LanguagePreference };

export interface NotificationPreferences {
  liveFightStart: boolean;
  mainEventReminder: boolean;
  finalResults: boolean;
}

export interface AppSettings {
  organization: OrganizationId;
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
  live?: LiveSnapshot | null;
}

export interface LiveSnapshot {
  state: 'outside_event_window' | 'tracking' | 'idle';
  fetchedAt: string | null;
  providerLagSeconds: number | null;
  events: { eventId: string }[];
  liveFights: {
    fightId: string;
    eventId: string | null;
    status: string;
    currentRound: number | null;
    clock: string | null;
  }[];
}
