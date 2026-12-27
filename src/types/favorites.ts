import type { Fighter } from './mma';
import type { RafHeadshot } from './raf';

export type FighterListData = Pick<Fighter,
  'id' | 'name' | 'firstName' | 'lastName' | 'nickname' | 'photoUrl' |
  'countryCode' | 'countryName' | 'division' | 'isChampion' | 'rank' | 'record'
>;

type RafRankingTarget = { boardId: string; athleteKey: string; officialSlug?: string; basic?: boolean };

export type FavoriteAthlete =
  | { organization: 'ufc'; fighter: FighterListData }
  | ({
    organization: 'raf';
    fighter: FighterListData;
    division?: string | null;
    divisionId?: string;
    headshot?: RafHeadshot | null;
    showRecord?: boolean;
  } & (
    | { profileId: string; ranking?: RafRankingTarget }
    | { profileId?: undefined; ranking: RafRankingTarget }
  ));

export type SavedFavorite = FavoriteAthlete & { addedAt: number };

export function fighterListData({
  id, name, firstName, lastName, nickname, photoUrl, countryCode, countryName, division, isChampion, rank, record,
}: FighterListData): FighterListData {
  return { id, name, firstName, lastName, nickname, photoUrl, countryCode, countryName, division, isChampion, rank, record };
}
