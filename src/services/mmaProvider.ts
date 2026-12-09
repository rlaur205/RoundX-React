import type {
  DivisionId,
  DivisionRankings,
  Fight,
  Fighter,
  HomeSnapshot,
  MmaEvent,
} from '@/types/mma';

export interface MmaDataProvider {
  getHomeSnapshot(): Promise<HomeSnapshot>;
  getEvents(filter?: 'upcoming' | 'past' | 'all'): Promise<MmaEvent[]>;
  getEventById(eventId: string): Promise<MmaEvent | null>;
  getFightById(fightId: string): Promise<{ fight: Fight; event: MmaEvent } | null>;
  getRankings(division?: DivisionId): Promise<DivisionRankings[]>;
  searchFighters(query: string, division?: DivisionId | 'all'): Promise<Fighter[]>;
  getFighterById(fighterId: string): Promise<Fighter | null>;
  getFightersMap(): Promise<Record<string, Fighter>>;
}
