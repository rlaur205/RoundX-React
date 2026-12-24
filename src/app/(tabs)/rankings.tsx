import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { OrganizationContent, useOrganizationReady } from '@/components/navigation/OrganizationSelector';
import { RafRankingsScreen } from '@/components/raf/RafRankingsScreen';
import { tabContentInsetAdjustment, useTabContentBottomSpacing } from '@/components/navigation/tab-content';
import { ChampionHeroCard } from '@/components/rankings/ChampionHeroCard';
import { RankingRow } from '@/components/rankings/RankingRow';
import { EditorialTabs, PageHeading, SectionHeading, editorialStyles } from '@/components/ui/Editorial';
import {
  DemoFooter,
  DataNotice,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { useRankingsData } from '@/hooks/useMmaData';
import { useI18n } from '@/i18n/I18nContext';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { useTheme } from '@/theme/ThemeContext';
import type { DivisionId } from '@/types/mma';

const MEN_WEIGHT_DIVISIONS: DivisionId[] = [
  'lightweight',
  'featherweight',
  'welterweight',
  'middleweight',
  'light_heavyweight',
  'heavyweight',
  'bantamweight',
  'flyweight',
];

const WOMEN_WEIGHT_DIVISIONS: DivisionId[] = [
  'women_strawweight',
  'women_flyweight',
  'women_bantamweight',
];

export default function RankingsScreen() {
  return <OrganizationContent scope="rankings" ufc={<UfcRankingsScreen />} raf={<RafRankingsScreen />} />;
}

function UfcRankingsScreen() {
  const bottomSpacing = useTabContentBottomSpacing();
  const { colors } = useTheme();
  const { t } = useI18n();

  const [genderIdx, setGenderIdx] = useState(0);
  const [selectedMenDiv, setSelectedMenDiv] = useState<DivisionId>('p4p_men');
  const [selectedWomenDiv, setSelectedWomenDiv] =
    useState<DivisionId>('p4p_women');
  const [refreshing, setRefreshing] = useState(false);

  const activeDivision: DivisionId =
    genderIdx === 0 ? selectedMenDiv : selectedWomenDiv;

  const isP4p =
    activeDivision === 'p4p_men' || activeDivision === 'p4p_women';

  const { data, fighters, loading, error, status, refresh } =
    useRankingsData(activeDivision);
  useOrganizationReady(!loading);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const divisionOptions = useMemo<{ id: DivisionId; label: string }[]>(() => {
    if (genderIdx === 0) {
      return [
        { id: 'p4p_men', label: t.rankings.p4p },
        ...MEN_WEIGHT_DIVISIONS.map((id) => ({ id, label: t.divisions[id] })),
      ];
    }
    return [
      { id: 'p4p_women', label: t.rankings.p4p },
      ...WOMEN_WEIGHT_DIVISIONS.map((id) => ({ id, label: t.divisions[id] })),
    ];
  }, [genderIdx, t]);

  const activeSubtitle = useMemo(() => {
    if (activeDivision === 'p4p_men') return t.rankings.p4pMen;
    if (activeDivision === 'p4p_women') return t.rankings.p4pWomen;
    return t.divisions[activeDivision];
  }, [activeDivision, t]);

  const rankingBlock = data?.[0];
  const champion =
    !isP4p && rankingBlock?.championId
      ? fighters[rankingBlock.championId]
      : undefined;

  const validRows = useMemo(() => {
    if (!rankingBlock) return [];
    return rankingBlock.entries
      .map((entry) => ({ entry, fighter: fighters[entry.fighterId] }))
      .filter(
        (item): item is { entry: (typeof rankingBlock.entries)[number]; fighter: NonNullable<typeof item.fighter> } =>
          Boolean(item.fighter)
      );
  }, [rankingBlock, fighters]);

  const leader = isP4p && validRows[0]?.entry.rank === 1 ? validRows[0] : undefined;
  const contenders = leader ? validRows.slice(1) : validRows;
  const openFighter = (id: string) => router.push({ pathname: '/fighter/[id]', params: { id } });

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentInsetAdjustmentBehavior={tabContentInsetAdjustment}
      contentContainerStyle={[editorialStyles.page, styles.page, { paddingTop: 16, paddingBottom: bottomSpacing }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh}
        tintColor={colors.accent} colors={[colors.accent]} />}>
      <PageHeading title={t.rankings.title} />
      <View>
        <EditorialTabs label={t.rankings.title} options={[{ id: 0, label: t.rankings.men }, { id: 1, label: t.rankings.women }]}
          selected={genderIdx} onSelect={setGenderIdx} />
        <EditorialTabs key={genderIdx} options={divisionOptions} selected={activeDivision} scroll
          onSelect={(id) => {
            if (genderIdx === 0) setSelectedMenDiv(id);
            else setSelectedWomenDiv(id);
          }} />
      </View>
      <DataNotice status={status} />
      {loading && !data ? (
        <LoadingSkeletonList count={4} />
      ) : error ? (
        <ErrorStateView onRetry={refresh} issue={error} />
      ) : !rankingBlock ? (
        <StateNotice icon="trophy" title={t.common.emptyTitle} />
      ) : (
        <>
          <View style={styles.feature}>
            <SectionHeading title={isP4p ? activeSubtitle : t.rankings.reigningChampion} />
            {champion ? (
              <ChampionHeroCard fighter={champion} divisionLabel={activeSubtitle}
                titleDefenses={rankingBlock.titleDefenses} onPress={() => openFighter(champion.id)} />
            ) : leader ? (
              <ChampionHeroCard fighter={leader.fighter} entry={leader.entry}
                divisionLabel={leader.fighter.division ? t.divisions[leader.fighter.division] : t.rankings.p4p}
                onPress={() => openFighter(leader.fighter.id)} />
            ) : !isP4p ? <StateNotice icon="trophy" title={t.rankings.vacant} /> : null}
          </View>
          <View style={styles.feature}>
            <SectionHeading title={isP4p ? t.rankings.p4pRankingTitle : t.rankings.contenders} />
            {validRows.length === 0 ? <StateNotice icon="trophy" title={t.rankings.noContenders} /> : (
              <GroupedSection>
                {contenders.map(({ entry, fighter }, index) => (
                  <RankingRow key={entry.fighterId} entry={entry} fighter={fighter} isP4p={isP4p}
                    first={index === 0} onPress={() => openFighter(fighter.id)} />
                ))}
              </GroupedSection>
            )}
          </View>
          <DemoFooter />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { gap: 16 },
  feature: { gap: 8 },
});
