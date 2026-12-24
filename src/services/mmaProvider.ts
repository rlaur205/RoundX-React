import type {
  DivisionId, DivisionRankings, Fight, Fighter, HomeSnapshot, LiveSnapshot, MmaEvent,
} from '@/types/mma';
import type { FighterComparisonProfile } from '../../backend/src/mma';

export type DataIssue = 'network' | 'timeout' | 'server' | 'not_found' | 'coverage' | 'configuration';
export interface DataStatus {
  stale: boolean;
  issue?: DataIssue;
}
export interface QueryOptions {
  signal?: AbortSignal;
  force?: boolean;
  onStatus?: (status: DataStatus) => void;
}
export interface FighterPage {
  fighters: Fighter[];
  nextPage: number | null;
}

export type FighterComparison = Pick<Fighter, 'record' | 'age' | 'heightCm' | 'reachCm' | 'stance'>;

export interface FightDetail {
  fight: Fight;
  event: MmaEvent;
  comparisonProfiles?: readonly FighterComparisonProfile[];
}

export interface MmaDataProvider {
  getHomeSnapshot(options?: QueryOptions): Promise<HomeSnapshot>;
  getEvents(filter?: 'upcoming' | 'past' | 'all', options?: QueryOptions): Promise<MmaEvent[]>;
  searchEvents?(query: string, options?: QueryOptions): Promise<MmaEvent[]>;
  getEventById(eventId: string, options?: QueryOptions): Promise<MmaEvent | null>;
  getFightById(fightId: string, options?: QueryOptions): Promise<FightDetail | null>;
  getRankings(division?: DivisionId, options?: QueryOptions): Promise<DivisionRankings[]>;
  searchFighters(query: string, division?: DivisionId | 'all', options?: QueryOptions): Promise<Fighter[]>;
  getFighterById(fighterId: string, options?: QueryOptions): Promise<Fighter | null>;
  getFightersMap(): Promise<Record<string, Fighter>>;
  getCachedFightComparison?(
    ids: readonly string[], sharedProfiles?: readonly FighterComparisonProfile[],
  ): Promise<Partial<Record<string, FighterComparison>>>;
  getFightersPage?(page: number, options?: QueryOptions): Promise<FighterPage>;
  getLive?(options?: QueryOptions): Promise<LiveSnapshot | null>;
}
