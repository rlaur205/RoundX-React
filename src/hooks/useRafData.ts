import { useCallback, useEffect, useState } from 'react';

import { getRafProvider } from '@/services/mmaData';
import type { HttpRafProvider } from '@/services/httpRafProvider';
import type { QueryOptions } from '@/services/mmaProvider';
import type { RafEvent } from '@/types/raf';
import { useProviderQuery } from './useMmaData';
import { useSettings } from './useSettings';

export function useRafQuery<T>(loader: (provider: HttpRafProvider, options: QueryOptions) => Promise<T>,
  enabled = true, debounce = 0) {
  return useProviderQuery(getRafProvider, loader, enabled, debounce);
}

const minute = 60_000;
const loadLive = (provider: HttpRafProvider, options: QueryOptions) => provider.live(options);

export function useRafLive(event: RafEvent | undefined, visible: boolean) {
  const { settings } = useSettings();
  const [now, setNow] = useState(Date.now);
  const startsAt = event?.startsAt ? Date.parse(event.startsAt) : NaN;
  const windowStart = startsAt - 30 * minute;
  const windowEnd = startsAt + 6 * 60 * minute;
  const active = !!event && (event.status === 'live' && (!Number.isFinite(windowEnd) || now <= windowEnd)
    || event.status === 'scheduled' && windowStart <= now && now <= windowEnd);
  const query = useRafQuery(loadLive, active && visible);
  const refresh = query.refresh;
  const poll = query.data?.recommendedPollSeconds;

  useEffect(() => {
    if (!visible || !event) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      const next = [windowStart, windowEnd + 1].find((boundary) => boundary > current);
      if (next) timer = setTimeout(tick, Math.min(next - current, 24 * 60 * minute));
    };
    tick();
    return () => clearTimeout(timer);
  }, [event, visible, windowStart, windowEnd]);

  useEffect(() => {
    if (!query.visible) return;
    const timer = setInterval(() => { void refresh(); }, Math.max(900, poll ?? 900) * 1000 * (settings.dataSaver ? 2 : 1));
    return () => clearInterval(timer);
  }, [poll, query.visible, refresh, settings.dataSaver]);
  return active && !query.status.stale ? query.data?.events.find(({ event: current }) => current.id === event?.id) : undefined;
}

export function useRafCard(id: string) {
  const loader = useCallback((provider: HttpRafProvider, options: QueryOptions) => provider.card(id, options), [id]);
  return useRafQuery(loader, !!id);
}
