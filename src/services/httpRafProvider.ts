import type { RafRankings } from '@/types/raf-rankings';
import type { RafAthlete, RafBout, RafCard, RafDivision, RafDivisionDetail, RafEvent, RafLive, RafSearch, RafTitle } from '@/types/raf';
import { HttpCache } from './httpCache';
import type { QueryOptions } from './mmaProvider';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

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
    return this.read<{ athletes: RafAthlete[]; nextPage: number | null }>('/athletes?page=' + page, HOUR, options);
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
