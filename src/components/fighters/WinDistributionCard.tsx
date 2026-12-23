import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, spacing, typography } from '@/theme/tokens';
import type { FighterRecord } from '@/types/mma';
import { formatNumber, formatPercent } from '@/utils/formatters';

export const WinDistributionCard = memo(function WinDistributionCard({ record }: { record: FighterRecord }) {
  const { colors } = useTheme();
  const { t, formatLocale } = useI18n();
  const wins = record.wins;
  const segments = [
    { label: t.fighters.koLabel, count: record.koWins, color: colors.redCorner },
    { label: t.fighters.subLabel, count: record.subWins, color: colors.blueCorner },
    { label: t.fighters.decLabel, count: record.decWins, color: colors.textMuted },
  ];
  const countsKnown = segments.every(({ count }) => count !== null) && wins !== null && wins > 0;
  const countTotal = segments.reduce((total, { count }) => total + (count ?? 0), 0);

  return (
    <View style={styles.container}>
      {countsKnown ? (
        <View style={[styles.track, { backgroundColor: colors.surfaceElevated }]} accessible={false}>
          {segments.map(({ label, color, count }) => count ? <View key={label} style={{ flex: count, backgroundColor: color }} /> : null)}
          {wins > countTotal ? <View style={{ flex: wins - countTotal }} /> : null}
        </View>
      ) : null}
      <View style={styles.figures}>
        {segments.map(({ label, color, count }) => (
          <View key={label} style={styles.figure}>
            <View style={styles.labelRow}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Text style={[typography.caption, styles.label, { color: colors.textSecondary }]}>{label}</Text>
            </View>
            <View style={styles.values}>
              <Text style={[editorial.number, { color: colors.textPrimary }]}>{formatNumber(count, formatLocale)}</Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {count !== null && wins !== null && wins > 0 ? formatPercent(Math.round(count / wins * 100), formatLocale) : '—'}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: { gap: 12 },
  track: { height: 6, flexDirection: 'row', gap: 2, borderRadius: 3, overflow: 'hidden' },
  figures: { flexDirection: 'row', gap: 10 },
  figure: { flex: 1, minWidth: 0, gap: 3 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dot: { width: spacing.sm, height: spacing.sm, borderRadius: radii.pill },
  label: { flexShrink: 1 },
  values: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 4 },
});
