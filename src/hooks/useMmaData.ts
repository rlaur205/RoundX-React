import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { API_CONFIG, useMockMmaData } from '@/services/apiConfig';
import { RequestError } from '@/services/httpCache';
import { isSearchable, normalizeMmaQuery } from '@/services/httpMmaProvider';
import { applyLiveEvent, applyLiveFight, isEventWindow, LIVE_SAMPLE_MS, selectLive } from '@/services/liveMma';
import { getMmaProvider } from '@/services/mmaData';
import type { DataIssue, DataStatus, FightDetail, FighterPage, MmaDataProvider, QueryOptions } from '@/services/mmaProvider';
import type { DivisionId, DivisionRankings, Fighter, HomeSnapshot, LiveSnapshot, MmaEvent } from '@/types/mma';
import { useSettings } from './useSettings';

type Loader<T, P = MmaDataProvider> = (provider: P, options: QueryOptions) => Promise<T>;
interface QueryState<T> {
  data: T | null;
  fighters: Record<string, Fighter>;
  loading: boolean;
  error: DataIssue | null;
  status: DataStatus;
}

function initial<T>(loading = true): QueryState<T> {
  return { data: null, fighters: {}, loading, error: null, status: { stale: false } };
}

function subscribeForeground(callback: () => void) {
  const listener = AppState.addEventListener('change', callback);
  return () => listener.remove();
}

function foregroundSnapshot() {
  return AppState.currentState === 'active';
}

function serverForeground() {
  return false;
}

function useForeground() {
  return useSyncExternalStore(subscribeForeground, foregroundSnapshot, serverForeground);
}

export function useProviderQuery<T, P>(
  getProvider: () => Promise<P>, loader: Loader<T, P>, enabled = true, debounceMs = 0,
  getFighters?: (provider: P) => Promise<Record<string, Fighter>>,
) {
  const focused = useIsFocused();
  const foreground = useForeground();
  const visible = enabled && focused && foreground;
  const [result, setResult] = useState<{ loader: Loader<T, P>; state: QueryState<T> }>();
  const pending = useRef<AbortController | null>(null);

  const execute = useCallback(async (force: boolean) => {
    if (!visible) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    let status: DataStatus = { stale: false };
    setResult((current) => ({
      loader,
      state: { ...(current?.loader === loader ? current.state : initial<T>()), loading: true, error: null },
    }));
    try {
      const provider = await getProvider();
      if (signal.aborted) return;
      const data = await loader(provider, {
        signal, force,
        onStatus: (next) => {
          status = { stale: status.stale || next.stale, issue: next.issue ?? status.issue };
        },
      });
      if (signal.aborted) return;
      const fighters = getFighters ? await getFighters(provider) : {};
      if (!signal.aborted) setResult({ loader, state: { data, fighters, loading: false, error: null, status } });
    } catch (error) {
      if (signal.aborted) return;
      const issue = error instanceof RequestError ? error.issue : 'server';
      setResult((current) => {
        const previous = current?.loader === loader ? current.state : initial<T>();
        return { loader, state: {
          ...previous, loading: false,
          error: previous.data === null ? issue : null,
          status: { stale: previous.data !== null, issue },
        } };
      });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }, [getProvider, loader, getFighters, visible]);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => { void execute(false); }, debounceMs);
    return () => {
      clearTimeout(timer);
      pending.current?.abort();
    };
  }, [execute, debounceMs, visible]);

  const refresh = useCallback(() => execute(true), [execute]);
  const state = result?.loader === loader ? result.state : initial<T>(enabled);
  return { ...state, refresh, visible };
}

const loadFightersMap = (provider: MmaDataProvider) => provider.getFightersMap();

function useQuery<T>(loader: Loader<T>, enabled = true, debounceMs = 0, needsFighters = true) {
  return useProviderQuery(getMmaProvider, loader, enabled, debounceMs, needsFighters ? loadFightersMap : undefined);
}

function useWindow(dates: readonly (string | null | undefined)[], visible: boolean) {
  const key = dates.filter(Boolean).join('|');
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!visible || !key) return;
    const starts = key.split('|').map(Date.parse).filter(Number.isFinite);
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      const boundaries = starts.flatMap((start) => [start - 30 * 60_000, start + 8 * 60 * 60_000 + 1]);
      const next = Math.min(current + 24 * 60 * 60_000, ...boundaries.filter((time) => time > current));
      timer = setTimeout(tick, next - current);
    };
    tick();
    return () => clearTimeout(timer);
  }, [key, visible]);
  return visible && !useMockMmaData && dates.some((date) => isEventWindow(date, now));
}

function usePoll(enabled: boolean, refresh: () => Promise<void>) {
  const { settings } = useSettings();
  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => { void refresh(); }, API_CONFIG.liveRefreshMs * (settings.dataSaver ? 2 : 1));
    return () => clearInterval(timer);
  }, [enabled, refresh, settings.dataSaver]);
}

function noLiveSnapshot() {
  return null;
}

function useFreshLive(snapshot: LiveSnapshot | null | undefined, enabled: boolean) {
  const fetchedAt = snapshot?.fetchedAt;
  const subscribe = useCallback((invalidate: () => void) => {
    if (!enabled || !fetchedAt) return () => {};
    const remaining = Date.parse(fetchedAt) + LIVE_SAMPLE_MS - Date.now();
    if (remaining <= 0 || !Number.isFinite(remaining)) return () => {};
    const timer = setTimeout(invalidate, remaining);
    return () => clearTimeout(timer);
  }, [fetchedAt, enabled]);
  const getSnapshot = useCallback(() => enabled ? selectLive(snapshot, Date.now()) : null, [snapshot, enabled]);
  return useSyncExternalStore(subscribe, getSnapshot, noLiveSnapshot);
}

const loadLive: Loader<LiveSnapshot | null> = (provider, options) =>
  provider.getLive?.(options) ?? Promise.resolve(null);

function useEventLive(dates: readonly (string | null | undefined)[], visible: boolean) {
  const inWindow = useWindow(dates, visible);
  const query = useQuery(loadLive, inWindow, 0, false);
  usePoll(inWindow && query.visible, query.refresh);
  return { live: useFreshLive(query.data, inWindow && !query.status.stale), issue: query.error };
}

function pollingDates(event: MmaEvent | null | undefined) {
  if (!event || event.status === 'completed' || event.status === 'cancelled') return [];
  return [event.earlyPrelimsDateIso ?? event.prelimsDateIso, event.dateIso];
}

const loadHome: Loader<HomeSnapshot> = (provider, options) => provider.getHomeSnapshot(options);

export function useHomeSnapshot() {
  const query = useQuery(loadHome);
  const home = query.data;
  const inWindow = useWindow([
    ...pollingDates(home?.featuredEvent),
    ...pollingDates(home?.nextCountdownEvent),
  ], query.visible);
  usePoll(inWindow, query.refresh);
  const live = useFreshLive(home?.live, query.visible && !query.status.issue);
  const data = useMemo(() => {
    if (!home || useMockMmaData) return home;
    const featuredEvent = home.featuredEvent ? applyLiveEvent(home.featuredEvent, live) : null;
    const nextCountdownEvent = home.nextCountdownEvent ? applyLiveEvent(home.nextCountdownEvent, live) : null;
    const tracked = [...(featuredEvent?.fights ?? []), ...(nextCountdownEvent?.fights ?? [])];
    const liveFights = [...new Map(tracked.filter((fight) => fight.status === 'live').map((fight) => [fight.id, fight])).values()];
    return { ...home, featuredEvent, nextCountdownEvent, liveFights };
  }, [home, live]);
  return { ...query, data, liveUnavailable: inWindow && (!home?.live || query.status.stale) };
}

export function useEventsList(filter: 'upcoming' | 'past', trackLive = true) {
  const loader = useCallback<Loader<MmaEvent[]>>((provider, options) => provider.getEvents(filter, options), [filter]);
  const query = useQuery(loader);
  const { live } = useEventLive(trackLive && filter === 'upcoming' ? (query.data ?? []).flatMap(pollingDates) : [], query.visible);
  const data = useMemo(() => live ? query.data?.map((event) => applyLiveEvent(event, live)) ?? null : query.data, [query.data, live]);
  return { ...query, data };
}

export function useHistoricalEventSearch(rawQuery: string) {
  const term = normalizeMmaQuery(rawQuery);
  const enabled = isSearchable(term);
  const loader = useCallback<Loader<MmaEvent[]>>((provider, options) =>
    provider.searchEvents?.(term, options) ?? Promise.resolve([]), [term]);
  return { ...useQuery(loader, enabled, 450), enabled, hasQuery: term !== '' };
}

export function useEventDetail(id: string) {
  const loader = useCallback<Loader<MmaEvent | null>>((provider, options) => provider.getEventById(id, options), [id]);
  const query = useQuery(loader);
  const event = query.data;
  const { live } = useEventLive(pollingDates(event), query.visible);
  const data = useMemo(() => event ? applyLiveEvent(event, live) : null, [event, live]);
  return { ...query, data };
}

export function useFightDetail(id: string, eventId?: string) {
  const loader = useCallback(async (provider: MmaDataProvider, options: QueryOptions) => {
    let detail: FightDetail | null | undefined;
    try {
      detail = await provider.getFightById(id, options);
    } catch (error) {
      if (!eventId || !(error instanceof RequestError) || error.issue !== 'coverage') throw error;
    }
    if (!detail && eventId) {
      const event = await provider.getEventById(eventId, { ...options, force: false });
      const fight = event?.fights.find((item) => item.id === id);
      if (event && fight) detail = { event, fight };
    }
    if (!detail) return null;
    const { redFighterId, blueFighterId } = detail.fight;
    const comparison = await provider.getCachedFightComparison?.([redFighterId, blueFighterId], detail.comparisonProfiles);
    return { fight: detail.fight, event: detail.event, comparison };
  }, [id, eventId]);
  const query = useQuery(loader);
  const fightStatus = query.data?.fight.status;
  const { live } = useEventLive(fightStatus === 'completed' || fightStatus === 'cancelled' ? [] : pollingDates(query.data?.event), query.visible);
  const data = useMemo(() => query.data ? { ...query.data, fight: applyLiveFight(query.data.fight, live) } : null, [query.data, live]);
  return { ...query, data };
}

export function useRankingsData(division?: DivisionId) {
  const loader = useCallback<Loader<DivisionRankings[]>>((provider, options) => provider.getRankings(division, options), [division]);
  return useQuery(loader);
}

export function useFighterSearch(rawQuery: string, division: DivisionId | 'all') {
  const query = normalizeMmaQuery(rawQuery);
  const [page, setPage] = useState(1);
  const loader = useCallback<Loader<FighterPage>>(async (provider, options) => {
    if (!query && provider.getFightersPage) return provider.getFightersPage(page, options);
    return { fighters: await provider.searchFighters(query, 'all', options), nextPage: null };
  }, [query, page]);
  const state = useQuery(loader, true, query ? 450 : 0, false);
  const all = state.data?.fighters;
  const data = useMemo(() => all && division !== 'all'
    ? all.filter((fighter) => fighter.division === division) : all ?? null, [all, division]);
  return { ...state, data, page, nextPage: state.data?.nextPage ?? null, browsing: !query && !useMockMmaData, setPage };
}

export function useFighterProfile(id: string) {
  const loader = useCallback<Loader<Fighter | null>>((provider, options) => provider.getFighterById(id, options), [id]);
  return useQuery(loader, true, 0, false);
}
