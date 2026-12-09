import { MOCK_EVENTS, MOCK_FIGHTERS, MOCK_RANKINGS } from '@/data/mockData';
import type { MmaDataProvider } from '@/services/mmaProvider';
import type {
  DivisionId,
  DivisionRankings,
  Fight,
  Fighter,
  HomeSnapshot,
  MmaEvent,
} from '@/types/mma';

const fightersById: Record<string, Fighter> = Object.fromEntries(
  MOCK_FIGHTERS.map((fighter) => [fighter.id, fighter])
);

class MockMmaProvider implements MmaDataProvider {
  async getHomeSnapshot(): Promise<HomeSnapshot> {
    const liveEvent = MOCK_EVENTS.find((e) => e.status === 'live') ?? null;
    const upcomingEvents = MOCK_EVENTS.filter((e) => e.status === 'upcoming').sort(
      (a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime()
    );
    const featuredEvent = liveEvent ?? upcomingEvents[0] ?? MOCK_EVENTS[0] ?? null;
    const nextCountdownEvent = upcomingEvents[0] ?? null;

    const allFights = MOCK_EVENTS.flatMap((e) => e.fights);
    const liveFights = allFights.filter((f) => f.status === 'live');
    const recentResults = allFights.filter((f) => f.status === 'completed').slice(0, 5);

    return {
      featuredEvent,
      nextCountdownEvent,
      liveFights,
      recentResults,
    };
  }

  async getEvents(filter: 'upcoming' | 'past' | 'all' = 'all'): Promise<MmaEvent[]> {
    const sorted = [...MOCK_EVENTS].sort((a, b) => {
      if (a.status === 'live' && b.status !== 'live') return -1;
      if (b.status === 'live' && a.status !== 'live') return 1;
      const timeA = new Date(a.dateIso).getTime();
      const timeB = new Date(b.dateIso).getTime();
      return filter === 'past' ? timeB - timeA : timeA - timeB;
    });

    if (filter === 'upcoming') {
      return sorted.filter((e) => e.status === 'live' || e.status === 'upcoming');
    }
    if (filter === 'past') {
      return sorted.filter((e) => e.status === 'completed');
    }
    return sorted;
  }

  async getEventById(eventId: string): Promise<MmaEvent | null> {
    return MOCK_EVENTS.find((e) => e.id === eventId) ?? null;
  }

  async getFightById(
    fightId: string
  ): Promise<{ fight: Fight; event: MmaEvent } | null> {
    for (const event of MOCK_EVENTS) {
      const fight = event.fights.find((f) => f.id === fightId);
      if (fight) {
        return { fight, event };
      }
    }
    return null;
  }

  async getRankings(division?: DivisionId): Promise<DivisionRankings[]> {
    if (!division) return MOCK_RANKINGS;
    return MOCK_RANKINGS.filter((r) => r.division === division);
  }

  async searchFighters(
    query: string,
    division: DivisionId | 'all' = 'all'
  ): Promise<Fighter[]> {
    const normalized = query.trim().toLowerCase();
    return MOCK_FIGHTERS.filter((fighter) => {
      if (division !== 'all' && fighter.division !== division) {
        return false;
      }
      if (!normalized) return true;
      const fullName = `${fighter.firstName} ${fighter.lastName}`.toLowerCase();
      const nickname = fighter.nickname?.toLowerCase() ?? '';
      return fullName.includes(normalized) || nickname.includes(normalized);
    });
  }

  async getFighterById(fighterId: string): Promise<Fighter | null> {
    return fightersById[fighterId] ?? null;
  }

  async getFightersMap(): Promise<Record<string, Fighter>> {
    return fightersById;
  }
}

export const mmaProvider: MmaDataProvider = new MockMmaProvider();
