import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, spacing, typography } from '@/theme/tokens';
import type { FighterCareerStats } from '@/types/mma';
import { formatNumber, formatPercent } from '@/utils/formatters';

export const CareerStatsCard = memo(function CareerStatsCard({ stats }: { stats: FighterCareerStats }) {
  const { colors } = useTheme();
  const { t, formatLocale } = useI18n();

  const paceMetrics = [
    { label: t.fighters.sigStrikesPerMin, value: formatNumber(stats.sigStrikesLandedPerMin, formatLocale, 2) },
    { label: t.fighters.sigStrikesAbsorbedPerMin, value: formatNumber(stats.sigStrikesAbsorbedPerMin, formatLocale, 2) },
    { label: t.fighters.takedownsPer15, value: formatNumber(stats.takedownsAvgPer15Min, formatLocale, 2) },
    { label: t.fighters.submissionsPer15, value: formatNumber(stats.submissionsAvgPer15Min, formatLocale, 1) },
  ];
  const percentages = [
    { label: t.fighters.strikingAccuracy, value: stats.strikingAccuracyPct, color: colors.redCorner },
    { label: t.fighters.strikingDefense, value: stats.strikingDefensePct, color: colors.textPrimary },
    { label: t.fighters.takedownAccuracy, value: stats.takedownAccuracyPct, color: colors.blueCorner },
    { label: t.fighters.takedownDefense, value: stats.takedownDefensePct, color: colors.textPrimary },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <View style={styles.measures}>
        {percentages.map(({ label, value, color }) => (
          <View key={label} style={styles.measure}>
            <View style={styles.measureLabel}>
              <Text style={[typography.body, styles.label, { color: colors.textSecondary }]}>{label}</Text>
              <Text style={[typography.bodyMedium, typography.tabular, { color: colors.textPrimary }]}>{formatPercent(value, formatLocale)}</Text>
            </View>
            <View style={[styles.track, { backgroundColor: colors.surfaceElevated }]} aria-hidden>
              {value !== null ? (
                <View style={[styles.fill, { width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: color }]} />
              ) : null}
            </View>
          </View>
        ))}
      </View>
      <View style={[styles.paceGrid, { borderColor: colors.separator }]}>
        {paceMetrics.map(({ label, value }) => (
          <View key={label} style={styles.paceCell}>
            <Text style={[editorial.number, { color: colors.textPrimary }]}>{value}</Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: { gap: spacing.lg, padding: spacing.md, borderRadius: radii.section },
  measures: { gap: spacing.md },
  paceGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: spacing.md, rowGap: 10, borderTopWidth: StyleSheet.hairlineWidth },
  paceCell: { width: '50%', paddingEnd: 8, gap: 3 },
  measure: { gap: spacing.xs },
  measureLabel: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 5 },
  label: { flexShrink: 1 },
  track: { height: 6, borderRadius: radii.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radii.pill },
});
