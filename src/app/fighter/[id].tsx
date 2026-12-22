import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CareerStatsCard } from '@/components/fighters/CareerStatsCard';
import { FighterProfileHero } from '@/components/fighters/FighterProfileHero';
import { WinDistributionCard } from '@/components/fighters/WinDistributionCard';
import { AppIcon } from '@/components/ui/AppIcon';
import { StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { GroupedRow, GroupedSection } from '@/components/ui/GroupedSection';
import { SectionHeader } from '@/components/ui/ScreenHeader';
import {
  DemoFooter,
  DataNotice,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { useFighterProfile } from '@/hooks/useMmaData';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import {
  formatCmToFeetInches,
  formatFighterFullName,
  formatHistoryDate,
  formatValue,
} from '@/utils/formatters';

export default function FighterProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { locale, t } = useI18n();
  const { data: fighter, loading, error, status, refresh } = useFighterProfile(id ?? '');
  const [showHeaderTitle, setShowHeaderTitle] = useState(false);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = event.nativeEvent.contentOffset.y;
      setShowHeaderTitle((prev) => {
        const next = offsetY > 110;
        return prev === next ? prev : next;
      });
    },
    []
  );

  const completedHistory = fighter?.history ?? [];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title:
            showHeaderTitle && fighter ? formatFighterFullName(fighter) : '',
        }}
      />

      <ScrollView
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <DataNotice status={status} />
        {loading && !fighter ? (
          <LoadingSkeletonList count={5} />
        ) : error ? (
          <ErrorStateView onRetry={refresh} issue={error} />
        ) : !fighter ? (
          <StateNotice icon="fighters" title={t.common.emptyTitle} />
        ) : (
          <>
            <FighterProfileHero fighter={fighter} />

            <View style={styles.section}>
              <SectionHeader title={t.fighters.winDistribution} />
              <WinDistributionCard record={fighter.record} />
            </View>

            <View style={styles.section}>
              <SectionHeader title={t.fighters.physicalAttributes} />
              <GroupedSection style={styles.cardSection}>
                <View style={styles.attrStrip}>
                  {[
                    {
                      label: t.fighters.age,
                      value: formatValue(fighter.age),
                      sub: fighter.age === null ? undefined : t.fighters.years,
                    },
                    {
                      label: t.fighters.height,
                      value: formatValue(fighter.heightCm, ' cm'),
                      sub: formatCmToFeetInches(fighter.heightCm),
                    },
                    {
                      label: t.fighters.weight,
                      value: formatValue(fighter.weightLbs, ' lb'),
                      sub: undefined,
                    },
                    {
                      label: t.fighters.reach,
                      value: formatValue(fighter.reachCm, ' cm'),
                      sub: fighter.reachCm === null ? undefined : `${Math.round(fighter.reachCm / 2.54)}` + '"',
                    },
                  ].map((attr, idx) => (
                    <React.Fragment key={attr.label}>
                      {idx > 0 ? (
                        <View
                          style={[
                            styles.attrDivider,
                            { backgroundColor: colors.separator },
                          ]}
                        />
                      ) : null}
                      <View style={styles.attrCell}>
                        <Text
                          style={[styles.attrVal, { color: colors.textPrimary }]}
                        >
                          {attr.value}
                        </Text>
                        <Text
                          style={[
                            typography.caption,
                            { color: colors.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {attr.label}
                        </Text>
                        {attr.sub ? (
                          <Text
                            style={[
                              typography.micro,
                              typography.tabular,
                              { color: colors.textMuted },
                            ]}
                          >
                            {attr.sub}
                          </Text>
                        ) : null}
                      </View>
                    </React.Fragment>
                  ))}
                </View>

                <View
                  style={[
                    styles.metaRows,
                    { borderTopColor: colors.separator },
                  ]}
                >
                  <View style={styles.metaLine}>
                    <Text
                      style={[
                        typography.body,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {t.fighters.stance}
                    </Text>
                    <Text
                      style={[
                        typography.bodyMedium,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {fighter.stance ?? '—'}
                    </Text>
                  </View>
                  {fighter.team ? (
                    <View style={styles.metaLine}>
                      <Text
                        style={[
                          typography.body,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {t.fighters.team}
                      </Text>
                      <Text
                        style={[
                          typography.bodyMedium,
                          styles.metaRightValue,
                          { color: colors.textPrimary },
                        ]}
                        numberOfLines={2}
                      >
                        {fighter.team}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </GroupedSection>
            </View>

            <View style={styles.section}>
              <SectionHeader title={t.fighters.careerStats} />
              {fighter.careerStats ? <CareerStatsCard stats={fighter.careerStats} />
                : <StateNotice icon="fighters" title={t.common.unavailable} />}
            </View>

            <View style={styles.section}>
              <SectionHeader title={t.fighters.fightHistory} />
              {fighter.historyWindowDays != null ? (
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {t.common.historyWindow.replace('{days}', String(fighter.historyWindowDays))}
                </Text>
              ) : null}
              {fighter.historyHasMore ? (
                <Text style={[typography.caption, { color: colors.textSecondary }]}>{t.common.historyPartial}</Text>
              ) : null}
              {fighter.historyUnavailable ? (
                <ErrorStateView onRetry={refresh} />
              ) : completedHistory.length === 0 ? (
                <Card>
                  <StateNotice
                    icon="fighters"
                    title={t.fighters.noHistory}
                  />
                </Card>
              ) : (
                <GroupedSection style={styles.cardSection}>
                  {completedHistory.map((item, idx) => {
                    const isWin = item.result === 'W';
                    const isLoss = item.result === 'L';
                    const isDraw = item.result === 'D';
                    const fightId = item.fightId;
                    const canOpenFight = Boolean(fightId);

                    const pillBg = isWin
                      ? colors.successSubtle
                      : isLoss
                        ? colors.dangerSubtle
                        : isDraw
                          ? colors.warningSubtle
                          : colors.surfaceElevated;
                    const pillColor = isWin
                      ? colors.success
                      : isLoss
                        ? colors.danger
                        : isDraw
                          ? colors.warning
                          : colors.textSecondary;
                    const resultLabel = isWin
                      ? t.common.win
                      : isLoss
                        ? t.common.loss
                        : isDraw
                          ? t.common.draw
                          : t.common.noContest;

                    return (
                      <GroupedRow
                        key={item.id}
                        showDivider={idx < completedHistory.length - 1}
                        dividerInset={spacing.lg + 34 + spacing.md}
                        onPress={
                          fightId
                            ? () =>
                                router.push({
                                  pathname: '/fight/[id]',
                                  params: { id: fightId },
                                })
                            : undefined
                        }
                      >
                        <View style={styles.historyRow}>
                          <View
                            style={[
                              styles.resultPill,
                              { backgroundColor: pillBg },
                            ]}
                          >
                            <Text
                              style={[
                                styles.resultCode,
                                { color: pillColor },
                              ]}
                            >
                              {resultLabel}
                            </Text>
                          </View>

                          <View style={styles.historyInfo}>
                            <Text
                              style={[
                                typography.fighterName,
                                { color: colors.textPrimary },
                              ]}
                              numberOfLines={2}
                            >
                              {item.opponentName}
                            </Text>

                            <View style={styles.historyMetaRow}>
                              {item.isTitleFight ? (
                                <StatusBadge
                                  label={t.rankings.championShort}
                                  variant="gold"
                                />
                              ) : null}
                              <Text
                                style={[
                                  typography.caption,
                                  styles.historyMetaText,
                                  { color: colors.textSecondary },
                                ]}
                                numberOfLines={2}
                              >
                                {item.eventName ? `${item.eventName} · ` : ''}
                                {formatHistoryDate(item.dateIso, locale)}
                                {item.method && item.methodDetail
                                  ? ` · ${item.methodDetail}`
                                  : ''}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.historyRight}>
                            <Text
                              style={[
                                styles.methodText,
                                { color: colors.textPrimary },
                              ]}
                            >
                              {item.method ? t.methods[item.method] : item.methodDetail ?? '—'}
                            </Text>
                            <Text
                              style={[
                                typography.caption,
                                typography.tabular,
                                { color: colors.textSecondary },
                              ]}
                            >
                              {[item.round == null ? null : `R${item.round}`, item.time].filter(Boolean).join(' · ') || '—'}
                            </Text>
                          </View>

                          {canOpenFight ? (
                            <AppIcon
                              name="chevronRight"
                              size={14}
                              color={colors.accent}
                            />
                          ) : null}
                        </View>
                      </GroupedRow>
                    );
                  })}
                </GroupedSection>
              )}
            </View>

            <DemoFooter />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.md,
  },
  cardSection: {
    borderRadius: radii.card,
  },
  attrStrip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.lg,
  },
  attrCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 2,
  },
  attrDivider: {
    width: StyleSheet.hairlineWidth,
    height: 36,
    marginTop: 2,
  },
  attrVal: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 20,
    lineHeight: 22,
    fontVariant: ['tabular-nums'],
  },
  metaRows: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  metaRightValue: {
    flexShrink: 1,
    textAlign: 'right',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  resultPill: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultCode: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 15,
    lineHeight: 17,
  },
  historyInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  historyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  historyMetaText: {
    flex: 1,
    minWidth: 0,
  },
  historyRight: {
    alignItems: 'flex-end',
    flexShrink: 0,
    gap: 2,
  },
  methodText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
    lineHeight: 16,
  },
});
