import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarInset } from '@/components/navigation/useTabBarInset';
import { ChampionHeroCard } from '@/components/rankings/ChampionHeroCard';
import {
  DivisionFilterBar,
  type DivisionOption,
} from '@/components/rankings/DivisionFilterBar';
import { RankingRow } from '@/components/rankings/RankingRow';
import { RankingsSegmentControl } from '@/components/rankings/RankingsSegmentControl';
import { Card } from '@/components/ui/Card';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { SectionHeader } from '@/components/ui/ScreenHeader';
import {
  DemoFooter,
  DataNotice,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { useRankingsData } from '@/hooks/useMmaData';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { radii, spacing, typography } from '@/theme/tokens';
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
  const insets = useSafeAreaInsets();
  const tabInset = useTabBarInset();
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

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const hasMountedTransition = useRef(false);
  const contentOpacity = useSharedValue(1);
  const contentTranslateY = useSharedValue(0);

  useEffect(() => {
    if (!hasMountedTransition.current) {
      hasMountedTransition.current = true;
      return;
    }
    contentOpacity.set(
      withSequence(
        withTiming(0.55, { duration: 90, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 200, easing: Easing.out(Easing.cubic) })
      )
    );
    contentTranslateY.set(6);
    contentTranslateY.set(
      withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) })
    );
  }, [activeDivision, contentOpacity, contentTranslateY]);

  const transitionStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.get(),
    transform: [{ translateY: contentTranslateY.get() }],
  }));

  const divisionOptions: DivisionOption[] = useMemo(() => {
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
            {t.rankings.title}
          </Text>
          <Text
            style={[typography.caption, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {activeSubtitle}
          </Text>
        </View>

        <RankingsSegmentControl
          values={[t.rankings.men, t.rankings.women]}
          selectedIndex={genderIdx}
          onChangeIndex={setGenderIdx}
          accessibilityLabel={t.rankings.title}
        />
      </View>

      <View style={styles.divisionBarWrap}>
        <DivisionFilterBar
          options={divisionOptions}
          selected={activeDivision}
          onSelect={(div) => {
            if (genderIdx === 0) setSelectedMenDiv(div);
            else setSelectedWomenDiv(div);
          }}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: tabInset },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.animatedWrap, transitionStyle]}>
          <DataNotice status={status} />
        {loading && !data ? (
            <LoadingSkeletonList count={4} />
          ) : error ? (
            <ErrorStateView onRetry={refresh} issue={error} />
          ) : !rankingBlock ? (
            <StateNotice icon="trophy" title={t.common.emptyTitle} />
          ) : (
            <>
              {!isP4p ? (
                <View style={styles.section}>
                  <SectionHeader title={t.rankings.reigningChampion} />
                  {champion ? (
                    <ChampionHeroCard
                      fighter={champion}
                      divisionLabel={t.divisions[rankingBlock.division]}
                      titleDefenses={rankingBlock.titleDefenses}
                      onPress={() =>
                        router.push({
                          pathname: '/fighter/[id]',
                          params: { id: champion.id },
                        })
                      }
                    />
                  ) : (
                    <Card>
                      <StateNotice icon="trophy" title={t.rankings.vacant} />
                    </Card>
                  )}
                </View>
              ) : null}

              <View style={styles.section}>
                <SectionHeader
                  title={
                    isP4p ? t.rankings.p4pRankingTitle : t.rankings.contenders
                  }
                />
                {validRows.length === 0 ? (
                  <Card>
                    <StateNotice
                      icon="trophy"
                      title={t.rankings.noContenders}
                    />
                  </Card>
                ) : (
                  <GroupedSection style={styles.listSection}>
                    {validRows.map(({ entry, fighter }, idx) => (
                      <RankingRow
                        key={entry.fighterId}
                        entry={entry}
                        fighter={fighter}
                        isP4p={isP4p}
                        showDivider={idx < validRows.length - 1}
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
              </View>

              <DemoFooter />
            </>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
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
  divisionBarWrap: {
    paddingVertical: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  animatedWrap: {
    gap: spacing.xl,
  },
  section: {
    gap: spacing.md,
  },
  listSection: {
    borderRadius: radii.card,
  },
});
