import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Card } from '@/components/ui/Card';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import type { FighterRecord } from '@/types/mma';

interface WinDistributionCardProps {
  record: FighterRecord;
}

export const WinDistributionCard = React.memo(function WinDistributionCard({
  record,
}: WinDistributionCardProps) {
  const { colors } = useTheme();
  const { t } = useI18n();

  const percentage = (count: number | null) =>
    count !== null && record.wins !== null && record.wins > 0
      ? Math.round((count / record.wins) * 100) : null;

  const barOpacity = useSharedValue(0.3);

  useEffect(() => {
    barOpacity.set(
      withTiming(1, { duration: 340, easing: Easing.out(Easing.cubic) })
    );
  }, [barOpacity, record.wins, record.koWins, record.subWins, record.decWins]);

  const barAnimStyle = useAnimatedStyle(() => ({
    opacity: barOpacity.get(),
  }));

  const segments = [
    {
      key: 'ko',
      label: t.fighters.koLabel,
      count: record.koWins,
      pct: percentage(record.koWins),
      color: colors.redCorner,
    },
    {
      key: 'sub',
      label: t.fighters.subLabel,
      count: record.subWins,
      pct: percentage(record.subWins),
      color: colors.blueCorner,
    },
    {
      key: 'dec',
      label: t.fighters.decLabel,
      count: record.decWins,
      pct: percentage(record.decWins),
      color: colors.textSecondary,
    },
  ];

  const nonZeroSegments = segments.flatMap((s) => s.count !== null && s.count > 0 ? [{ ...s, count: s.count }] : []);

  return (
    <Card>
      <View style={styles.container}>
        <Animated.View
          style={[
            styles.track,
            { backgroundColor: colors.surfaceElevated },
            barAnimStyle,
          ]}
        >
          {segments.every((item) => item.count !== null) && nonZeroSegments.map((seg) => (
            <View
              key={seg.key}
              style={{
                flex: seg.count,
                height: '100%',
                backgroundColor: seg.color,
              }}
            />
          ))}
        </Animated.View>

        <View style={styles.columnsRow}>
          {segments.map((seg) => (
            <View key={seg.key} style={styles.colItem}>
              <View style={styles.labelRow}>
                <View
                  style={[styles.dot, { backgroundColor: seg.color }]}
                />
                <Text
                  style={[
                    typography.caption,
                    { color: colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {seg.label}
                </Text>
              </View>

              <View style={styles.valueRow}>
                <Text style={[styles.countNum, { color: colors.textPrimary }]}>
                  {seg.count ?? '—'}
                </Text>
                <Text
                  style={[
                    typography.caption,
                    typography.tabular,
                    { color: colors.textSecondary },
                  ]}
                >
                  {seg.pct === null ? '—' : `${seg.pct}%`}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  track: {
    height: 10,
    borderRadius: radii.pill,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
  columnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  colItem: {
    flex: 1,
    gap: 4,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs + 2,
  },
  countNum: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 22,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
});
