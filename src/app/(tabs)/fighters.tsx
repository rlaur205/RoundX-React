import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { OrganizationContent, useOrganizationReady } from '@/components/navigation/OrganizationSelector';
import { OpenFavoritesButton } from '@/components/favorites/FavoriteHeart';
import { RafDirectoryScreen } from '@/components/raf/RafTabs';
import { FighterRow } from '@/components/fighters/FighterRow';
import { tabContentInsetAdjustment, tabContentTopSpacing, useTabContentBottomSpacing } from '@/components/navigation/tab-content';
import { EditorialAction, EditorialSearch, EditorialTabs, PageHeading, editorialStyles } from '@/components/ui/Editorial';
import { DataNotice, DemoFooter, ErrorStateView, LoadingSkeletonList, StateNotice } from '@/components/ui/StateView';
import { useFighterSearch } from '@/hooks/useMmaData';
import { formatCount } from '@/i18n/counts';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import type { DivisionId } from '@/types/mma';

const MEN_DIVISIONS: DivisionId[] = [
  'lightweight',
  'featherweight',
  'welterweight',
  'middleweight',
  'light_heavyweight',
  'heavyweight',
  'bantamweight',
  'flyweight',
];

const WOMEN_DIVISIONS: DivisionId[] = [
  'women_strawweight',
  'women_flyweight',
  'women_bantamweight',
];

export default function FightersScreen() {
  return <OrganizationContent scope="fighters" ufc={<UfcFightersScreen />} raf={<RafDirectoryScreen />} />;
}

function UfcFightersScreen() {
  const bottomSpacing = useTabContentBottomSpacing();
  const { colors } = useTheme();
  const { t, locale, formatLocale } = useI18n();

  const [query, setQuery] = useState('');
  const [genderIdx, setGenderIdx] = useState(0);
  const [selectedDivision, setSelectedDivision] = useState<DivisionId | 'all'>(
    'all'
  );
  const [refreshing, setRefreshing] = useState(false);

  const allowedDivisions = useMemo<(DivisionId | 'all')[]>(() => {
    if (genderIdx === 1) return ['all', ...MEN_DIVISIONS];
    if (genderIdx === 2) return ['all', ...WOMEN_DIVISIONS];
    return ['all', ...MEN_DIVISIONS, ...WOMEN_DIVISIONS];
  }, [genderIdx]);

  const effectiveDivision: DivisionId | 'all' = allowedDivisions.includes(
    selectedDivision
  )
    ? selectedDivision
    : 'all';

  const { data, loading, error, status, refresh, page, browsing, nextPage, setPage } = useFighterSearch(
    query,
    effectiveDivision
  );

  useOrganizationReady(!loading);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const divisionOptions = useMemo(
    () =>
      allowedDivisions.map((id) => ({
        id,
        label: id === 'all' ? t.fighters.allDivisions : t.divisions[id],
      })),
    [allowedDivisions, t]
  );

  const filteredFighters = useMemo(() => {
    if (!data) return [];
    const byGender =
      genderIdx === 1
        ? data.filter((f) => f.gender === 'men')
        : genderIdx === 2
          ? data.filter((f) => f.gender === 'women')
          : data;

    if (query.trim()) return byGender;
    const { compare } = new Intl.Collator(formatLocale);
    return [...byGender].sort((a, b) => {
      if (a.isChampion && !b.isChampion) return -1;
      if (!a.isChampion && b.isChampion) return 1;
      const rankA = a.rank ?? 999;
      const rankB = b.rank ?? 999;
      if (rankA !== rankB) return rankA - rankB;
      return compare(a.lastName, b.lastName);
    });
  }, [data, formatLocale, genderIdx, query]);

  const countLabel = formatCount(filteredFighters.length, 'fighters', locale, formatLocale, t);

  const header = (
    <View style={styles.header}>
      <PageHeading title={t.fighters.title} meta={data ? countLabel : undefined} action={<OpenFavoritesButton />} />
      <EditorialSearch placeholder={t.fighters.searchPlaceholder} clearLabel={t.events.clearSearch}
        value={query} onChangeText={setQuery} autoCorrect={false} autoCapitalize="words" maxLength={60} />
      <View>
        <EditorialTabs label={t.fighters.title} selected={genderIdx} onSelect={setGenderIdx}
          options={[{ id: 0, label: t.fighters.allGenders }, { id: 1, label: t.rankings.men }, { id: 2, label: t.rankings.women }]} />
        <EditorialTabs key={genderIdx} options={divisionOptions} selected={effectiveDivision}
          onSelect={setSelectedDivision} scroll />
      </View>
      <DataNotice status={status} />
    </View>
  );

  return (
    <FlatList style={{ backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior={tabContentInsetAdjustment} keyboardShouldPersistTaps="handled"
      contentContainerStyle={[editorialStyles.page, { paddingTop: tabContentTopSpacing, paddingBottom: bottomSpacing }]}
      data={error ? [] : filteredFighters}
      keyExtractor={(fighter) => fighter.id}
      initialNumToRender={8}
      windowSize={5}
      ListHeaderComponent={header}
      ListEmptyComponent={loading && !data ? <LoadingSkeletonList count={4} />
        : error ? <ErrorStateView onRetry={refresh} issue={error} />
        : <StateNotice icon="fighters" title={t.fighters.noFighters} description={t.fighters.noFightersDesc} />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh}
        tintColor={colors.accent} colors={[colors.accent]} />}
      renderItem={({ item, index }) => (
        <FighterRow fighter={item} first={index === 0} last={index === filteredFighters.length - 1}
          onPress={() => router.push({ pathname: '/fighter/[id]', params: { id: item.id } })} />
      )}
      ListFooterComponent={
        <>
          {browsing && data && (page > 1 || nextPage !== null) ? (
            <View style={styles.pageActions}>
              {page > 1 ? <EditorialAction back label={t.common.loadPrevious} onPress={() => setPage(page - 1)} /> : null}
              {nextPage !== null ? <EditorialAction label={t.common.loadNext} onPress={() => setPage(nextPage)} /> : null}
            </View>
          ) : null}
          <DemoFooter />
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  header: { gap: 12, paddingBottom: 12 },
  pageActions: { paddingTop: 6, flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
});
