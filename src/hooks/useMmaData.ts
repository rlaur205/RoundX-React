import { useCallback, useEffect, useState } from 'react';

import { mmaProvider } from '@/services/mockMmaProvider';
import type { DivisionId, Fighter } from '@/types/mma';

interface AsyncState<T> {
  data: T | null;
  fighters: Record<string, Fighter>;
  loading: boolean;
  error: boolean;
  refresh: () => Promise<void>;
}

export function useAsyncQuery<T>(loader: () => Promise<T>): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [fighters, setFighters] = useState<Record<string, Fighter>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const execute = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [result, fighterMap] = await Promise.all([
        loader(),
        mmaProvider.getFightersMap(),
      ]);
      setData(result);
      setFighters(fighterMap);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [loader]);

  useEffect(() => {
    let active = true;
    Promise.all([loader(), mmaProvider.getFightersMap()])
      .then(([result, fighterMap]) => {
        if (!active) return;
        setData(result);
        setFighters(fighterMap);
        setError(false);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loader]);

  return { data, fighters, loading, error, refresh: execute };
}

export function useHomeSnapshot() {
  const loader = useCallback(() => mmaProvider.getHomeSnapshot(), []);
  return useAsyncQuery(loader);
}

export function useEventsList(filter: 'upcoming' | 'past') {
  const loader = useCallback(() => mmaProvider.getEvents(filter), [filter]);
  return useAsyncQuery(loader);
}

export function useEventDetail(eventId: string) {
  const loader = useCallback(() => mmaProvider.getEventById(eventId), [eventId]);
  return useAsyncQuery(loader);
}

export function useFightDetail(fightId: string) {
  const loader = useCallback(() => mmaProvider.getFightById(fightId), [fightId]);
  return useAsyncQuery(loader);
}

export function useRankingsData(division?: DivisionId) {
  const loader = useCallback(() => mmaProvider.getRankings(division), [division]);
  return useAsyncQuery(loader);
}

export function useFighterSearch(query: string, division: DivisionId | 'all') {
  const loader = useCallback(
    () => mmaProvider.searchFighters(query, division),
    [query, division]
  );
  return useAsyncQuery(loader);
}

export function useFighterProfile(fighterId: string) {
  const loader = useCallback(() => mmaProvider.getFighterById(fighterId), [fighterId]);
  return useAsyncQuery(loader);
}

export function useFightLookup(): {
  availableIds: Set<string>;
  liveIds: Set<string>;
} {
  const [lookup, setLookup] = useState<{
    availableIds: Set<string>;
    liveIds: Set<string>;
  }>(() => ({ availableIds: new Set(), liveIds: new Set() }));

  useEffect(() => {
    let active = true;
    mmaProvider.getEvents('all').then((events) => {
      if (!active) return;
      const availableIds = new Set<string>();
      const liveIds = new Set<string>();
      for (const event of events) {
        for (const fight of event.fights) {
          availableIds.add(fight.id);
          if (fight.status === 'live') {
            liveIds.add(fight.id);
          }
        }
      }
      setLookup({ availableIds, liveIds });
    });
    return () => {
      active = false;
    };
  }, []);

  return lookup;
}
