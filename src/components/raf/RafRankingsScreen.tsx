import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useOrganizationReady } from '@/components/navigation/OrganizationSelector';
import { ChampionHeroCard } from '@/components/rankings/ChampionHeroCard';
import { RankingRow } from '@/components/rankings/RankingRow';
import { EditorialTabs, SectionHeading } from '@/components/ui/Editorial';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { DemoFooter, StateNotice } from '@/components/ui/StateView';
import { rafRankingLabels } from '@/i18n/raf';
import { useRafQuery } from '@/hooks/useRafData';
import type { HttpRafProvider } from '@/services/httpRafProvider';
import type { QueryOptions } from '@/services/mmaProvider';
import { useTheme } from '@/theme/ThemeContext';
import { typography } from '@/theme/tokens';
import type { RafRankedAthlete, RafRankingBoard } from '@/types/raf-rankings';

import { RafCredits, RafHeading, RafPage, RafState, useRafFormatter } from './RafUI';
import { athletePortrait, openRafAthlete } from './raf-presentation';

const rankings = (provider: HttpRafProvider, options: QueryOptions) => provider.rankings(options);
const directory = (provider: HttpRafProvider, options: QueryOptions) => provider.directory(1, options);
const normalizedName = (name: string) => name.normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const groups = ['men', 'women', 'crossover'] as const;

export function RafRankingsScreen() {
  const { colors } = useTheme();
  const fmt = useRafFormatter();
  const labels = rafRankingLabels[fmt.locale];
  const [group, setGroup] = useState<RafRankingBoard['group']>('men');
  const [selection, setSelection] = useState<Record<RafRankingBoard['group'], string | undefined>>({
    men: undefined, women: undefined, crossover: undefined,
  });
  const query = useRafQuery(rankings);
  const boards = query.data?.boards.filter((board) => board.group === group) ?? [];
  const board = boards.find(({ id }) => id === selection[group]) ?? boards.find(({ kind }) => kind === 'p4p') ?? boards[0];
  const entries = board?.entries ?? [];
  const leader = board?.kind === 'p4p' && entries[0]?.rank === 1 ? entries[0] : undefined;
  const featured = board?.champion ?? leader?.athlete;
  const contenders = leader ? entries.slice(1) : entries;
  const roster = useRafQuery(directory, !!(featured?.profileId || featured?.officialSlug || entries.some(({ athlete }) => athlete.profileId || athlete.officialSlug)));
  useOrganizationReady(!query.loading);

  const labelFor = (item: RafRankingBoard) => {
    if (item.kind === 'p4p') return fmt.t.rankings.p4p;
    const key = item.id.replace(/^(crossover|men|women)-/, '');
    return key === 'cruiserweight' ? labels.cruiserweight
      : key === 'strawweight' ? fmt.t.divisions.women_strawweight
      : fmt.weight('men-' + key, item.name) ?? item.name;
  };
  const groupLabel = (item: RafRankingBoard['group']) => item === 'crossover' ? 'Crossover' : fmt.t.rankings[item];
  const presentation = (entry: RafRankedAthlete) => {
    const profile = roster.data?.athletes.find(({ id, name }) => id === entry.profileId
      || (id === entry.officialSlug && normalizedName(name) === normalizedName(entry.name)));
    const profileId = entry.profileId ?? profile?.id;
    const fighter = athletePortrait({ ...profile, id: entry.profileId ?? entry.name, name: entry.name });
    return {
      fighter: { ...fighter, isChampion: false, record: { ...fighter.record, wins: entry.wins, losses: entry.losses, draws: null } },
      recordText: entry.wins === null || entry.losses === null ? '' : `${fmt.n(entry.wins)}-${fmt.n(entry.losses)}`,
      credit: <RafCredits photos={[profile?.headshot]} />,
      onPress: profileId ? () => openRafAthlete(profileId) : undefined,
    };
  };

  return (
    <RafPage tab refresh={query.refresh}>
      <RafHeading title={labels.title} scope="rankings" />
      <View>
        <EditorialTabs rounded options={groups.map((id) => ({ id, label: groupLabel(id) }))} selected={group} onSelect={setGroup} />
        {board ? <EditorialTabs rounded key={group} options={boards.map((item) => ({ id: item.id, label: labelFor(item) }))}
          selected={board.id} onSelect={(id) => setSelection((previous) => ({ ...previous, [group]: id }))} scroll /> : null}
      </View>
      <RafState state={query} empty={query.data && !board ? fmt.t.common.emptyTitle : undefined} emptyIcon="trophy" />
      {query.data && board ? (
        <>
          <Link href="https://www.realamericanfreestyle.com/rankings" style={[typography.caption, { color: colors.textSecondary }]}>
            RAF · {new Intl.DateTimeFormat(fmt.formatLocale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(query.data.publishedAt))}
          </Link>
          {featured ? (
            <View style={{ gap: 8 }}>
              <SectionHeading title={leader ? `${groupLabel(group)} · ${fmt.t.rankings.p4p}` : fmt.t.rankings.reigningChampion} />
              <ChampionHeroCard {...presentation(featured)} divisionLabel={labelFor(board)} compact={!leader}
                entry={leader ? { fighterId: leader.athlete.profileId ?? leader.athlete.name, rank: 1, delta: leader.delta ?? null } : undefined} />
            </View>
          ) : board.vacant ? <StateNotice icon="trophy" title={fmt.t.rankings.vacant} /> : null}
          {contenders.length ? (
            <View style={{ gap: 8 }}>
              <SectionHeading title={board.kind === 'p4p' ? fmt.t.rankings.p4pRankingTitle : fmt.t.rankings.contenders} />
              <GroupedSection>
                {contenders.map(({ rank, athlete, delta, previouslyUnranked }, index) => (
                  <RankingRow key={`${rank}:${athlete.profileId ?? athlete.name}`} {...presentation(athlete)}
                    entry={{ rank, fighterId: athlete.profileId ?? athlete.name, delta: null }} isP4p={board.kind === 'p4p'} first={index === 0} />
                ))}
              </GroupedSection>
            </View>
          ) : null}
        </>
      ) : null}
      <DemoFooter />
    </RafPage>
  );
}
