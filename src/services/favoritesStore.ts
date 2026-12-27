import { fighterListData, type FavoriteAthlete, type SavedFavorite } from '../types/favorites';
import { normalizeRafAthleteName } from '../utils/raf-ranking-profiles';

const storageKey = '@mma_live/favorite_athletes_v1';

interface FavoritesStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

interface FavoritesState {
  status: 'loading' | 'ready' | 'readError';
  entries: readonly SavedFavorite[];
  writeFailed: boolean;
}

export function favoriteKey(favorite: FavoriteAthlete) {
  if (favorite.organization === 'ufc') return JSON.stringify(['ufc', favorite.fighter.id]);
  return favorite.profileId
    ? JSON.stringify(['raf', 'profile', favorite.profileId])
    : JSON.stringify(['raf', 'ranking', favorite.ranking?.athleteKey]);
}

function sameRafAthlete(
  a: Extract<FavoriteAthlete, { organization: 'raf' }>,
  b: Extract<FavoriteAthlete, { organization: 'raf' }>,
) {
  if (a.profileId && b.profileId) return a.profileId === b.profileId;
  if (a.ranking && a.ranking.athleteKey === b.ranking?.athleteKey) return true;

  // The ranking directory uses a matching official slug and name to identify a profile.
  const profile = a.profileId ? a : b;
  const ranked = a.profileId ? b : a;
  if (!profile.profileId || profile.profileId !== ranked.ranking?.officialSlug) return false;
  const name = normalizeRafAthleteName(profile.fighter.name ?? '');
  return !!name && name === normalizeRafAthleteName(ranked.fighter.name ?? '');
}

export function isSameFavorite(a: FavoriteAthlete, b: FavoriteAthlete) {
  if (a.organization === 'raf' && b.organization === 'raf') return sameRafAthlete(a, b);
  return a.organization === 'ufc' && b.organization === 'ufc' && a.fighter.id === b.fighter.id;
}

function readEntries(raw: string | null): SavedFavorite[] {
  const records: unknown = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(records)) throw new Error('Invalid favorites storage');
  const entries: SavedFavorite[] = [];
  for (const entry of records) {
    if (!entry?.fighter?.id || !entry.fighter.record || !entry.fighter.countryName
      || !Number.isFinite(entry.addedAt)) continue;
    if (entry.organization !== 'ufc'
      && !(entry.organization === 'raf' && (entry.profileId || entry.ranking?.athleteKey))) continue;
    if (!entries.some((saved) => isSameFavorite(saved, entry))) entries.push(entry);
  }
  return entries;
}

export function createFavoritesStore(storage: FavoritesStorage) {
  const initial: FavoritesState = { status: 'loading', entries: [], writeFailed: false };
  let state = initial;
  let loading: Promise<void> | undefined;
  let writes = Promise.resolve();
  const listeners = new Set<() => void>();

  function publish(update: Partial<FavoritesState>) {
    state = { ...state, ...update };
    for (const listener of listeners) listener();
  }

  function load() {
    if (state.status === 'ready') return Promise.resolve();
    if (loading) return loading;
    publish({ status: 'loading' });
    loading = storage.getItem(storageKey)
      .then((raw) => publish({ entries: readEntries(raw), status: 'ready' }))
      .catch(() => publish({ status: 'readError' }))
      .finally(() => { loading = undefined; });
    return loading;
  }

  function save() {
    const entries = state.entries;
    writes = writes.then(async () => {
      try {
        await storage.setItem(storageKey, JSON.stringify(entries));
        if (entries === state.entries && state.writeFailed) publish({ writeFailed: false });
      } catch {
        if (entries === state.entries && !state.writeFailed) publish({ writeFailed: true });
      }
    });
    return writes;
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    getSnapshot: () => state,
    getServerSnapshot: () => initial,
    load,
    save,
    toggle(favorite: FavoriteAthlete) {
      if (state.status !== 'ready') return;
      const previous = state.entries;
      const remaining = previous.filter((saved) => !isSameFavorite(saved, favorite));
      const entries = previous.length !== remaining.length ? remaining : [
        { ...favorite, fighter: fighterListData(favorite.fighter), addedAt: Date.now() },
        ...remaining,
      ];
      publish({ entries });
      void save();
    },
  };
}
