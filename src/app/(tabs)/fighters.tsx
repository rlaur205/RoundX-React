import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  FighterDivisionFilter,
  type FighterDivisionOption,
} from '@/components/fighters/FighterDivisionFilter';
import { FighterRow } from '@/components/fighters/FighterRow';
import { GenderSegmentControl } from '@/components/fighters/GenderSegmentControl';
import { useTabBarInset } from '@/components/navigation/useTabBarInset';
import { AppIcon } from '@/components/ui/AppIcon';
import { Card } from '@/components/ui/Card';
import { GroupedSection } from '@/components/ui/GroupedSection';
import {
  DemoFooter,
  DataNotice,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { useFighterSearch } from '@/hooks/useMmaData';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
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
  const insets = useSafeAreaInsets();
  const tabInset = useTabBarInset();
  const { colors, isDark } = useTheme();
  const { t } = useI18n();

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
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

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const hasMountedFilter = useRef(false);
  const listOpacity = useSharedValue(1);
  const listTranslateY = useSharedValue(0);

  useEffect(() => {
    if (!hasMountedFilter.current) {
      hasMountedFilter.current = true;
      return;
    }
    listOpacity.set(
      withSequence(
        withTiming(0.58, { duration: 85, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 190, easing: Easing.out(Easing.cubic) })
      )
    );
    listTranslateY.set(6);
    listTranslateY.set(
      withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) })
    );
  }, [genderIdx, effectiveDivision, listOpacity, listTranslateY]);

  const listAnimatedStyle = useAnimatedStyle(() => ({
    opacity: listOpacity.get(),
    transform: [{ translateY: listTranslateY.get() }],
  }));

  const divisionOptions: FighterDivisionOption[] = useMemo(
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
    return [...byGender].sort((a, b) => {
      if (a.isChampion && !b.isChampion) return -1;
      if (!a.isChampion && b.isChampion) return 1;
      const rankA = a.rank ?? 999;
      const rankB = b.rank ?? 999;
      if (rankA !== rankB) return rankA - rankB;
      return a.lastName.localeCompare(b.lastName);
    });
  }, [data, genderIdx, query]);

  const countLabel =
    filteredFighters.length === 1
      ? `1 ${t.fighters.fighterSingular}`
      : `${filteredFighters.length} ${t.fighters.fighterPlural}`;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.headerArea,
          { paddingTop: Math.max(insets.top, 16) + spacing.md },
        ]}
      >
        <View style={styles.titleBlock}>
          <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
            {t.fighters.title}
          </Text>
          {data ? (
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {countLabel}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: isDark
                ? colors.surface
                : colors.surfaceElevated,
              borderColor: searchFocused
                ? colors.borderStrong
                : colors.border,
            },
          ]}
        >
          <AppIcon
            name="search"
            size={16}
            color={searchFocused ? colors.textPrimary : colors.textMuted}
          />
          <TextInput
            value={query}
            maxLength={60}
            onChangeText={setQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder={t.fighters.searchPlaceholder}
            placeholderTextColor={colors.textMuted}
            autoCorrect={false}
            autoCapitalize="words"
            returnKeyType="search"
            style={[
              styles.input,
              {
                color: colors.textPrimary,
                fontFamily: fontFamilies.sansMedium,
              },
            ]}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery('')}
              hitSlop={8}
              accessibilityRole="button"
              style={[
                styles.clearBtn,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <AppIcon name="close" size={12} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <GenderSegmentControl
          values={[
            t.fighters.allGenders,
            t.rankings.men,
            t.rankings.women,
          ]}
          selectedIndex={genderIdx}
          onChangeIndex={setGenderIdx}
          accessibilityLabel={t.fighters.title}
        />
      </View>

      <View style={styles.chipsWrap}>
        <FighterDivisionFilter
          options={divisionOptions}
          selected={effectiveDivision}
          onSelect={setSelectedDivision}
          resetKey={String(genderIdx)}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: tabInset },
        ]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.animatedWrap, listAnimatedStyle]}>
          <DataNotice status={status} />
        {loading && !data ? (
            <LoadingSkeletonList count={5} />
          ) : error ? (
            <ErrorStateView onRetry={refresh} issue={error} />
          ) : filteredFighters.length === 0 ? (
            <Card>
              <StateNotice
                icon="fighters"
                title={t.fighters.noFighters}
                description={t.fighters.noFightersDesc}
              />
            </Card>
          ) : (
            <GroupedSection style={styles.listSection}>
              {filteredFighters.map((fighter, idx) => (
                <FighterRow
                  key={fighter.id}
                  fighter={fighter}
                  showDivider={idx < filteredFighters.length - 1}
                  onPress={() =>
                    router.push({
                      pathname: '/fighter/[id]',
                      params: { id: fighter.id },
                    })
                  }
                />
              ))}
            </GroupedSection>
          )}

          {browsing && data && (page > 1 || nextPage !== null) ? (
            <View style={styles.pageActions}>
              {page > 1 ? (
                <Card onPress={() => setPage(page - 1)}>
                  <Text style={[typography.caption, { color: colors.accent }]}>{t.common.loadPrevious}</Text>
                </Card>
              ) : null}
              {nextPage !== null ? (
                <Card onPress={() => setPage(nextPage)}>
                  <Text style={[typography.caption, { color: colors.accent }]}>{t.common.loadNext}</Text>
                </Card>
              ) : null}
            </View>
          ) : null}
          <DemoFooter />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pageActions: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },

  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  headerArea: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  titleBlock: {
    gap: 2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md + 4,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  clearBtn: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsWrap: {
    paddingVertical: spacing.md,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  animatedWrap: {
    gap: spacing.xl,
  },
  listSection: {
    borderRadius: radii.card,
  },
});
