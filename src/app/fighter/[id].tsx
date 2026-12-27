import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ToggleFavoriteButton } from '@/components/favorites/FavoriteHeart';
import { CareerStatsCard } from '@/components/fighters/CareerStatsCard';
import { FighterProfileHero } from '@/components/fighters/FighterProfileHero';
import { WinDistributionCard } from '@/components/fighters/WinDistributionCard';
import { WinnerBadge } from '@/components/fights/FightMarks';
import { AppIcon } from '@/components/ui/AppIcon';
import { editorialStyles, SectionHeading } from '@/components/ui/Editorial';
import {
  DemoFooter,
  DataNotice,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { useFighterProfile } from '@/hooks/useMmaData';
import { translateApiLabel } from '@/i18n/api-labels';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, spacing, typography } from '@/theme/tokens';
import {
  formatCmToFeetInches,
  formatDigits,
  formatHistoryDate,
  formatValue,
} from '@/utils/formatters';

export default function FighterProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { formatLocale, t } = useI18n();
  const { data: fighter, loading, error, status, refresh } = useFighterProfile(id ?? '');
  const completedHistory = fighter?.history ?? [];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t.fighters.title }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[
          editorialStyles.page, styles.content,
          { paddingBottom: (process.env.EXPO_OS === 'ios' ? 0 : insets.bottom) + spacing.xl },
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
            <View style={styles.intro}>
              <FighterProfileHero fighter={fighter}
                action={<ToggleFavoriteButton athlete={{ organization: 'ufc', fighter }} />} />
              <View style={styles.section}>
                <SectionHeading title={t.fighters.winDistribution} />
                <WinDistributionCard record={fighter.record} />
              </View>
            </View>

            <View style={styles.section}>
              <SectionHeading title={t.fighters.physicalAttributes} />
              <View>
                <View style={styles.attrStrip}>
                  {[
                    {
                      label: t.fighters.age,
                      value: formatValue(fighter.age, '', formatLocale),
                      sub: fighter.age === null ? undefined : t.fighters.years,
                    },
                    {
                      label: t.fighters.height,
                      value: formatValue(fighter.heightCm, ' cm', formatLocale),
                      sub: formatCmToFeetInches(fighter.heightCm, formatLocale),
                    },
                    {
                      label: t.fighters.weight,
                      value: formatValue(fighter.weightLbs, ' lb', formatLocale),
                      sub: undefined,
                    },
                    {
                      label: t.fighters.reach,
                      value: formatValue(fighter.reachCm, ' cm', formatLocale),
                      sub: fighter.reachCm === null ? undefined : formatValue(Math.round(fighter.reachCm / 2.54), '"', formatLocale),
                    },
                  ].map((attr) => (
                      <View key={attr.label} style={styles.attrCell}>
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
                        styles.metaLabel,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {t.fighters.stance}
                    </Text>
                    <Text
                      style={[
                        typography.bodyMedium,
                        styles.metaRightValue,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {translateApiLabel(fighter.stance, t) ?? '—'}
                    </Text>
                  </View>
                  {fighter.team ? (
                    <View style={styles.metaLine}>
                      <Text
                        style={[
                          typography.body,
                          styles.metaLabel,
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
                      >
                        {fighter.team}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <SectionHeading title={t.fighters.careerStats} />
              {fighter.careerStats ? <CareerStatsCard stats={fighter.careerStats} />
                : <StateNotice icon="fighters" title={t.common.unavailable} />}
            </View>

            <View style={styles.section}>
              <SectionHeading title={t.fighters.fightHistory} />
              {fighter.historyWindowDays != null ? (
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {t.common.historyWindow.replace('{days}', formatValue(fighter.historyWindowDays, '', formatLocale))}
                </Text>
              ) : null}
              {fighter.historyHasMore ? (
                <Text style={[typography.caption, { color: colors.textSecondary }]}>{t.common.historyPartial}</Text>
              ) : null}
              {fighter.historyUnavailable ? (
                <ErrorStateView onRetry={refresh} />
              ) : completedHistory.length === 0 ? (
                <StateNotice icon="fighters" title={t.fighters.noHistory} />
              ) : completedHistory.map((item) => {
                const result = {
                  W: { label: t.common.win, color: colors.success },
                  L: { label: t.common.loss, color: colors.danger },
                  D: { label: t.common.draw, color: colors.gold },
                  NC: { label: t.common.noContest, color: colors.textSecondary },
                }[item.result];
                const fightId = item.fightId;
                const method = item.method ? t.methods[item.method] : translateApiLabel(item.methodDetail, t);
                const time = formatDigits([item.round == null ? null : `R${item.round}`, item.time].filter(Boolean).join(' · '), formatLocale);
                const row = (
                  <>
                    <View style={[styles.historyResult, { width: Math.max(26, Math.ceil(18 * fontScale + 8)) }]}>
                      {item.result === 'W' ? <WinnerBadge /> : (
                        <Text style={[editorial.label, { color: result.color }]}>{result.label}</Text>
                      )}
                    </View>
                    <View style={styles.historyInfo}>
                      <Text style={[typography.fighterName, { color: colors.textPrimary }]}>{item.opponentName}</Text>
                      <Text style={[typography.caption, { color: colors.textSecondary }]}>
                        {[item.eventName, formatHistoryDate(item.dateIso, formatLocale), item.method && translateApiLabel(item.methodDetail, t)].filter(Boolean).join(' · ')}
                      </Text>
                      <Text style={[typography.micro, { color: colors.textMuted }]}>
                        {[item.isTitleFight ? t.common.titleFight : null, method, time].filter(Boolean).join(' · ') || '—'}
                      </Text>
                    </View>
                    <View style={styles.historyArrow}>
                      {fightId ? <AppIcon name="arrowUpRight" size={15} color={colors.accent} /> : null}
                    </View>
                  </>
                );
                const style = [styles.historyRow, { borderColor: colors.separator }];
                return fightId ? (
                  <Pressable key={item.id} accessibilityRole="button" style={style}
                    onPress={() => router.push({ pathname: '/fight/[id]', params: { id: fightId } })}>{row}</Pressable>
                ) : <View key={item.id} style={style}>{row}</View>;
              })}
            </View>

            <DemoFooter />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingTop: 8, gap: 21 },
  intro: { gap: spacing.md },
  section: { gap: 9 },
  attrStrip: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 7, rowGap: 9 },
  attrCell: { width: '50%', paddingEnd: 8, gap: 2 },
  attrVal: { ...editorial.number },
  metaRows: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 9, gap: 7 },
  metaLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 9 },
  metaLabel: { flexShrink: 1 },
  metaRightValue: { flexShrink: 1, textAlign: 'right' },
  historyRow: { minHeight: 65, flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth },
  historyResult: { alignItems: 'flex-start' },
  historyArrow: { width: 15 },
  historyInfo: { flex: 1, minWidth: 0, gap: 4 },
});
