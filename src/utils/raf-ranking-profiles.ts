import type { RafAthlete } from '../types/raf';
import type { RafRankedAthlete, RafRankingBoard } from '../types/raf-rankings';

export function normalizeRafAthleteName(name: string) {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function matchRafProfile(
  entry: RafRankedAthlete, directory: readonly RafAthlete[], complete: boolean,
): RafAthlete | undefined {
  if (entry.profileId) return directory.find(({ id }) => id === entry.profileId);

  const name = normalizeRafAthleteName(entry.name);
  if (!name) return undefined;
  const slugMatch = directory.find(({ id }) => id === entry.officialSlug);
  if (slugMatch) return normalizeRafAthleteName(slugMatch.name) === name ? slugMatch : undefined;

  const names = complete ? directory.filter((athlete) => normalizeRafAthleteName(athlete.name) === name) : [];
  return names.length === 1 ? names[0] : undefined;
}

export function rankedAthleteKey(athlete: RafRankedAthlete) {
  return athlete.officialSlug ?? athlete.profileId ?? athlete.name;
}

export function rankedAthleteOnBoard(board: RafRankingBoard, key: string) {
  if (board.champion && rankedAthleteKey(board.champion) === key) {
    return { athlete: board.champion, rank: null, champion: true };
  }
  const entry = board.entries.find(({ athlete }) => rankedAthleteKey(athlete) === key);
  return entry && { ...entry, champion: false };
}
