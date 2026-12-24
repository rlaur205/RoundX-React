import type { RafRankedAthlete, RafRankings } from '@/types/raf-rankings';
import type { RafAthlete, RafBout, RafCard, RafDivision, RafDivisionDetail, RafEvent, RafLive, RafSearch, RafTitle } from '@/types/raf';
import { matchRafProfile } from '../utils/raf-ranking-profiles';
import { HttpCache } from './httpCache';
import type { QueryOptions } from './mmaProvider';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const MAX_RANKINGS_DIRECTORY_PAGES = 4;
type RafDirectory = { athletes: RafAthlete[]; nextPage: number | null };

export class HttpRafProvider {
  constructor(private readonly cache: HttpCache) {}

  private async read<T>(path: string, ttl: number, options: QueryOptions, persist = true): Promise<T> {
    return (await this.cache.read<T>('/raf' + path, ttl, persist, options)).data;
  }

  async events(filter: 'all' | 'upcoming' | 'past', options: QueryOptions) {
    if (filter !== 'all' && !options.force) {
      const catalog = await this.cache.freshData<RafEvent[]>('/raf/events?filter=all', 15 * MINUTE);
      if (catalog) {
        options.onStatus?.({ stale: false });
        return catalog.filter(({ status }) => filter === 'past' ? status === 'completed' : status === 'scheduled' || status === 'live');
      }
    }
    return this.read<RafEvent[]>('/events?filter=' + filter, filter === 'past' ? HOUR : 15 * MINUTE, options);
  }

  card(id: string, options: QueryOptions) {
    return this.read<RafCard>('/events/' + encodeURIComponent(id), 15 * MINUTE, options);
  }

  async bout(id: string, eventId: string | undefined, options: QueryOptions) {
    if (eventId && !options.force) {
      const path = '/raf/events/' + encodeURIComponent(eventId);
      const cached = await this.cache.freshData<RafCard>(path, 15 * MINUTE);
      const bout = cached?.bouts.find((entry) => entry.id === id);
      if (bout && cached?.status === 'completed') return bout;
    }
    return this.read<RafBout>('/bouts/' + encodeURIComponent(id), 15 * MINUTE, options);
  }

  directory(page: number, options: QueryOptions) {
    return this.read<RafDirectory>('/athletes?page=' + page, HOUR, options);
  }

  async rankingsDirectory(entries: readonly RafRankedAthlete[], options: QueryOptions) {
    const cached = await this.cache.cachedEntries('/raf/athletes?page=');
    const athletes = new Map<string, RafAthlete>();
    const add = (directory: RafDirectory) => {
      for (const athlete of directory.athletes) athletes.set(athlete.id, athlete);
    };
    // Newer cached pages take precedence when an athlete moves between pages.
    for (const [, data] of cached.reverse()) add(data as RafDirectory);

    const current = new Map<string, RafAthlete>();
    let page = 1;
    for (let count = 0; count < MAX_RANKINGS_DIRECTORY_PAGES; count++) {
      let directory: RafDirectory;
      try {
        directory = await this.directory(page, { ...options, force: false });
      } catch (error) {
        if (!athletes.size || options.signal?.aborted) throw error;
        options.onStatus?.({ stale: true });
        break;
      }
      add(directory);
      for (const athlete of directory.athletes) current.set(athlete.id, athlete);
      const next = directory.nextPage;
      if (next === null) return { athletes: [...current.values()], complete: true };
      if (!Number.isSafeInteger(next) || next <= page) break;
      if (entries.every((entry) => entry.profileId || matchRafProfile(entry, [...athletes.values()], false))) break;
      page = next;
    }
    return { athletes: [...athletes.values()], complete: false };
  }

  search(term: string, options: QueryOptions) {
    return this.read<RafSearch[]>('/search?q=' + encodeURIComponent(term), 15 * MINUTE, options, false);
  }

  athlete(id: string, options: QueryOptions) {
    return this.read<RafAthlete>('/athletes/' + encodeURIComponent(id), HOUR, options);
  }

  history(id: string, page: number, options: QueryOptions) {
    return this.read<{ bouts: RafBout[]; nextPage: number | null }>(
      '/athletes/' + encodeURIComponent(id) + '/history?page=' + page, HOUR, options,
    );
  }

  divisions(options: QueryOptions) {
    return this.read<RafDivision[]>('/divisions', HOUR, options);
  }

  division(id: string, options: QueryOptions) {
    return this.read<RafDivisionDetail>('/divisions/' + encodeURIComponent(id), HOUR, options);
  }

  rankings(options: QueryOptions) {
    return this.read<RafRankings>('/rankings', HOUR, options);
  }

  champions(options: QueryOptions) {
    return this.read<RafTitle[]>('/champions', HOUR, options);
  }

  live(options: QueryOptions) {
    return this.read<RafLive>('/live', 15 * MINUTE, options, false);
  }
}
