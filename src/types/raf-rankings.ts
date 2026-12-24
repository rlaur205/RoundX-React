export interface RafRankedAthlete {
  name: string;
  officialSlug?: string;
  profileId: string | null;
  wins: number | null;
  losses: number | null;
}

export interface RafRankingBoard {
  id: string;
  name: string;
  group: 'men' | 'women' | 'crossover';
  kind: 'p4p' | 'division';
  champion: RafRankedAthlete | null;
  vacant: boolean;
  entries: {
    rank: number | null;
    athlete: RafRankedAthlete;
    delta?: number | null;
    previouslyUnranked?: boolean;
  }[];
}

export interface RafRankings {
  publishedAt: string;
  sourceUrl: string;
  boards: RafRankingBoard[];
}
