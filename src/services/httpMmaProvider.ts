import type {
  EventSummary, Fight as FightDto, FightHistory, FighterComparisonProfile, FighterProfile, FighterSummary, LiveBoard,
  MmaEvent as EventDto, Resources,
} from '../../backend/src/mma';
import { standingPortraitUrl } from '../components/fighters/portrait-source';
import type {
  DivisionId, DivisionRankings, Fight, Fighter, HomeSnapshot, LiveSnapshot, MmaEvent,
} from '../types/mma';
import { HttpCache, RequestError, checkCancelled, type ResponseMeta } from './httpCache';
import type { FighterComparison, MmaDataProvider, QueryOptions } from './mmaProvider';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

type HomeDto = {
  featuredEvent: EventDto | null;
  nextCountdownEvent: EventDto | null;
  recentResults: FightDto[];
  live: LiveBoard | null;
};

type ComparisonSource = Omit<FighterComparison, 'record'> & {
  record: Pick<FighterComparison['record'], 'wins' | 'losses' | 'draws'>;
};

const emptyRecord = {
  wins: null, losses: null, draws: null, koWins: null, subWins: null, decWins: null,
};
const unknownFighter: Fighter = {
  id: '', firstName: '', lastName: '—', countryName: { es: null, en: null },
  division: null, gender: null, age: null, heightCm: null, weightLbs: null,
  reachCm: null, stance: null, record: emptyRecord, careerStats: null, history: [],
};

function summary(dto: FighterSummary): Fighter {
  return {
    ...unknownFighter,
    id: dto.id,
    name: dto.name,
    lastName: dto.name,
    photoUrl: dto.photoUrl ?? undefined,
    standingPhotoUrl: standingPortraitUrl(dto.photoUrl),
    countryName: { es: dto.countryName, en: dto.countryName },
  };
}

function profile(dto: FighterProfile): Fighter {
  return {
    ...summary(dto),
    firstName: dto.firstName ?? '',
    lastName: dto.lastName ?? (dto.firstName ? '' : dto.name),
    nickname: dto.nickname ?? undefined,
    division: dto.division, gender: dto.gender, age: dto.age,
    heightCm: dto.heightCm, weightLbs: dto.weightLbs, reachCm: dto.reachCm,
    stance: dto.stance, team: dto.team ?? undefined,
    record: {
      ...emptyRecord, ...dto.record,
      noContests: dto.record.noContests ?? undefined,
      ...dto.winDistribution,
    },
    careerStats: dto.careerStats,
  };
}

export function normalizeMmaQuery(query: string): string {
  return query.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function isSearchable(query: string): boolean {
  return /^[\p{L}\p{M}\p{N} .’'-]{2,60}$/u.test(query) && /[\p{L}\p{N}]/u.test(query);
}

async function optional<T>(loader: () => Promise<T>): Promise<T | null> {
  try {
    return await loader();
  } catch (error) {
    if (error instanceof RequestError && error.issue === 'not_found') return null;
    throw error;
  }
}

export class HttpMmaProvider implements MmaDataProvider {
  private readonly fighters = new Map<string, Fighter>([['', unknownFighter]]);

  constructor(private readonly cache: HttpCache) {}

  async getHomeSnapshot(options?: QueryOptions): Promise<HomeSnapshot> {
    const { data, meta } = await this.cache.read<HomeDto>('/home', 2 * MINUTE, true, options);
    const sources = meta as ResponseMeta & { upcoming?: ResponseMeta; recent?: ResponseMeta; live?: ResponseMeta };
    const stale = Boolean(meta.stale || sources.upcoming?.stale || sources.recent?.stale);
    if (stale && !meta.stale) options?.onStatus?.({ stale: true });
    return {
      featuredEvent: data.featuredEvent ? this.event(data.featuredEvent) : null,
      nextCountdownEvent: data.nextCountdownEvent ? this.event(data.nextCountdownEvent) : null,
      recentResults: data.recentResults.map((fight) => this.fight(fight)),
      liveFights: [],
      live: data.live && !meta.stale && sources.live && !sources.live.stale
        ? { ...data.live, fetchedAt: sources.live.fetchedAt ?? null } : null,
    };
  }

  async getEvents(filter: 'upcoming' | 'past' | 'all' = 'all', options?: QueryOptions) {
    const { data } = await this.cache.read<EventDto[]>('/events?filter=' + filter, 5 * MINUTE, true, options);
    return data.map((event) => this.event(event));
  }

  async searchEvents(rawQuery: string, options?: QueryOptions) {
    const query = normalizeMmaQuery(rawQuery);
    if (!isSearchable(query)) return [];
    const { data } = await this.cache.read<EventDto[]>(
      '/events/search?q=' + encodeURIComponent(query), 6 * HOUR, true, options,
    );
    return data.map((event) => this.event(event));
  }

  getEventById(id: string, options?: QueryOptions) {
    if (!id) return Promise.resolve(null);
    return optional(async () => this.event((await this.cache.read<EventDto>('/events/' + encodeURIComponent(id), 5 * MINUTE, true, options)).data));
  }

  getFightById(id: string, options?: QueryOptions) {
    if (!id) return Promise.resolve(null);
    return optional(async () => {
      const { data } = await this.cache.read<Resources['fight']>('/fights/' + encodeURIComponent(id), 5 * MINUTE, true, options);
      const fight = this.fight(data.fight);
      return { fight, event: this.event(data.event, [fight]), comparisonProfiles: data.comparisonProfiles };
    });
  }

  async getRankings(division?: DivisionId, options?: QueryOptions): Promise<DivisionRankings[]> {
    const { data } = await this.cache.read<Resources['rankings']>('/rankings', 6 * HOUR, true, options);
    return data.filter((board) => !division || board.division === division).map((board) => {
      const weightClass = board.division === 'p4p_men' || board.division === 'p4p_women' ? null : board.division;
      const add = (dto: FighterSummary) => this.addSummary(dto, weightClass, board.gender);
      if (board.champion) add(board.champion);
      return {
        division: board.division, gender: board.gender, championId: board.champion?.id,
        entries: board.entries.map(({ fighter, rank, delta }) => {
          add(fighter);
          return { fighterId: fighter.id, rank, delta };
        }),
      };
    });
  }

  async getFightersPage(page: number, options?: QueryOptions) {
    const { data } = await this.cache.read<Resources['fighters']>('/fighters?page=' + page, 6 * HOUR, true, options);
    return {
      fighters: data.fighters.map((dto) => this.addProfile(dto)),
      nextPage: data.nextPage && data.nextPage > page && data.nextPage <= 50 ? data.nextPage : null,
    };
  }

  async searchFighters(rawQuery: string, division?: DivisionId | 'all', options?: QueryOptions) {
    const query = normalizeMmaQuery(rawQuery);
    let fighters: Fighter[];
    if (!query) fighters = (await this.getFightersPage(1, options)).fighters;
    else if (!isSearchable(query)) return [];
    else {
      const { data } = await this.cache.read<FighterProfile[]>('/fighters/search?q=' + encodeURIComponent(query), HOUR, false, options);
      fighters = data.map((dto) => this.addProfile(dto));
    }
    return division && division !== 'all' ? fighters.filter((fighter) => fighter.division === division) : fighters;
  }

  getFighterById(id: string, options?: QueryOptions) {
    if (!id) return Promise.resolve(null);
    return optional(async () => {
      const path = '/fighters/' + encodeURIComponent(id);
      const { data } = await this.cache.read<FighterProfile>(path, 6 * HOUR, true, options);
      const fighter = profile(data);
      try {
        // Fetch history only once the profile exists.
        const { data: career } = await this.cache.read<FightHistory>(path + '/history', 6 * HOUR, true, options);
        fighter.historyWindowDays = career.historyWindowDays;
        fighter.historyHasMore = career.hasMore;
        fighter.history = career.fights.map((item, index) => ({
          ...item,
          id: item.fightId ?? 'history-' + index,
          fightId: item.fightId ?? undefined,
          method: null,
          methodDetail: item.method ?? undefined,
          isTitleFight: item.isTitleFight ?? undefined,
        }));
      } catch {
        checkCancelled(options?.signal);
        fighter.historyUnavailable = true;
      }
      const previous = this.fighters.get(fighter.id);
      fighter.photoUrl ??= previous?.photoUrl;
      fighter.standingPhotoUrl ??= previous?.standingPhotoUrl;
      this.fighters.set(fighter.id, fighter);
      return fighter;
    });
  }

  async getLive(options?: QueryOptions): Promise<LiveSnapshot | null> {
    const { data, meta } = await this.cache.read<Resources['live']>('/live', 6 * MINUTE, false, options);
    return meta.stale ? null : { ...data, fetchedAt: meta.fetchedAt ?? null };
  }

  async getFightersMap(): Promise<Record<string, Fighter>> {
    return Object.fromEntries(this.fighters);
  }

  async getCachedFightComparison(
    ids: readonly string[], sharedProfiles: readonly FighterComparisonProfile[] = [],
  ): Promise<Partial<Record<string, FighterComparison>>> {
    const requested = new Set(ids.filter(Boolean));
    if (!requested.size) return {};
    const stats = new Map<string, FighterComparison>();
    const add = (id: string, candidate: ComparisonSource) => {
      if (!requested.has(id)) return;
      const current = stats.get(id);
      stats.set(id, {
        record: {
          ...emptyRecord,
          wins: current?.record.wins ?? candidate.record?.wins ?? null,
          losses: current?.record.losses ?? candidate.record?.losses ?? null,
          draws: current?.record.draws ?? candidate.record?.draws ?? null,
        },
        age: current?.age ?? candidate.age ?? null,
        heightCm: current?.heightCm ?? candidate.heightCm ?? null,
        reachCm: current?.reachCm ?? candidate.reachCm ?? null,
        stance: current?.stance || candidate.stance?.trim() || null,
      });
    };
    for (const id of requested) {
      const fighter = this.fighters.get(id);
      if (fighter) add(id, fighter);
    }
    // Prefer already downloaded profiles for each known field.
    const cached = await this.cache.cachedEntries('/fighters');
    const profilePaths = new Map([...requested].map((id) => ['/fighters/' + encodeURIComponent(id), id]));
    for (const [path, value] of cached) {
      const id = profilePaths.get(path);
      if (id) {
        const dto = value as FighterProfile;
        if (dto.id === id) add(id, dto);
      }
    }
    for (const [path, value] of cached) {
      const fighters = path.startsWith('/fighters?page=') ? (value as Resources['fighters']).fighters
        : path.startsWith('/fighters/search?') ? value as FighterProfile[] : [];
      if (!Array.isArray(fighters)) continue;
      for (const dto of fighters) {
        if (dto && requested.has(dto.id)) add(dto.id, dto);
      }
    }
    for (const dto of sharedProfiles) add(dto.id, dto);
    return Object.fromEntries(stats);
  }

  private addProfile(dto: FighterProfile) {
    const previous = this.fighters.get(dto.id);
    const hasHistory = previous?.historyWindowDays !== undefined || previous?.history.length;
    const fighter = hasHistory ? { ...previous, photoUrl: previous.photoUrl ?? dto.photoUrl ?? undefined } : profile(dto);
    fighter.photoUrl ??= previous?.photoUrl;
    fighter.standingPhotoUrl ??= previous?.standingPhotoUrl ?? standingPortraitUrl(dto.photoUrl);
    this.fighters.set(fighter.id, fighter);
    return fighter;
  }

  private addSummary(dto: FighterSummary, division: Fighter['division'], gender?: Fighter['gender']) {
    const previous = this.fighters.get(dto.id);
    if (!previous) this.fighters.set(dto.id, { ...summary(dto), division, gender: gender ?? null });
    else {
      const photoUrl = !previous.photoUrl && dto.photoUrl ? dto.photoUrl : previous.photoUrl;
      const standingPhotoUrl = previous.standingPhotoUrl ?? standingPortraitUrl(dto.photoUrl);
      if (photoUrl !== previous.photoUrl || standingPhotoUrl !== previous.standingPhotoUrl) {
        this.fighters.set(dto.id, { ...previous, photoUrl, standingPhotoUrl });
      }
    }
    return dto.id;
  }

  private fight(dto: FightDto): Fight {
    const { redFighter, blueFighter, result, providerBoutId: _providerBoutId, ...fields } = dto;
    return {
      ...fields,
      status: dto.status === 'live' ? 'unknown' : dto.status,
      isTitleFight: dto.isTitleFight ?? undefined,
      redFighterId: redFighter ? this.addSummary(redFighter, dto.division) : '',
      blueFighterId: blueFighter ? this.addSummary(blueFighter, dto.division) : '',
      result: result ? {
        ...result,
        methodDetail: { es: result.methodDetail ?? '', en: result.methodDetail ?? '' },
      } : undefined,
    };
  }

  private event(dto: EventDto | EventSummary, fights?: Fight[]): MmaEvent {
    const card = 'fights' in dto ? dto.fights : null;
    const bouts = fights ?? card?.map((fight) => this.fight(fight)) ?? [];
    return {
      ...dto,
      status: dto.status === 'live' ? 'unknown' : dto.status,
      shortName: dto.shortName ?? dto.name,
      subtitle: '',
      venue: dto.venue ?? '',
      city: dto.city ?? '',
      cardAvailable: card !== null,
      fights: bouts,
    };
  }
}
