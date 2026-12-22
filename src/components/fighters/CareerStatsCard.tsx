import React, { useEffect, useState } from 'react';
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
import { fontFamilies, radii, spacing } from '@/theme/tokens';
import type { FighterCareerStats } from '@/types/mma';

interface CareerStatsCardProps {
  stats: FighterCareerStats;
}

interface PctBarProps {
  label: string;
  pct: number | null;
  fillColor: string;
}

const PctStatBar = React.memo(function PctStatBar({
  label,
  pct,
  fillColor,
}: PctBarProps) {
  const { colors } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const ratio = Math.min(1, Math.max(0, (pct ?? 0) / 100));
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withTiming(ratio, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [ratio, progress]);

  const fillStyle = useAnimatedStyle(() => {
    const val = progress.get();
    return {
      opacity: pct !== null && pct > 0 ? 1 : 0,
      transform: [{ translateX: -(1 - val) * trackWidth }],
    };
  }, [trackWidth, pct]);

  return (
    <View style={styles.barItem}>
      <View style={styles.barHeader}>
        <Text
          style={[styles.barLabel, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {label}
        </Text>
        <Text style={[styles.barValue, { color: colors.textPrimary }]}>
          {pct === null ? '—' : `${pct}%`}
        </Text>
      </View>

      <View
        style={[styles.barTrack, { backgroundColor: colors.surfaceElevated }]}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      >
        <Animated.View
          style={[
            styles.barFill,
            {
              width: trackWidth,
              backgroundColor: fillColor,
            },
            fillStyle,
          ]}
        />
      </View>
    </View>
  );
});

export const CareerStatsCard = React.memo(function CareerStatsCard({
  stats,
}: CareerStatsCardProps) {
  const { colors } = useTheme();
  const { t } = useI18n();

  const paceMetrics = [
    {
      label: t.fighters.sigStrikesPerMin,
      value: stats.sigStrikesLandedPerMin?.toFixed(2) ?? '—',
    },
    {
      label: t.fighters.sigStrikesAbsorbedPerMin,
      value: stats.sigStrikesAbsorbedPerMin?.toFixed(2) ?? '—',
    },
    {
      label: t.fighters.takedownsPer15,
      value: stats.takedownsAvgPer15Min?.toFixed(2) ?? '—',
    },
    {
      label: t.fighters.submissionsPer15,
      value: stats.submissionsAvgPer15Min?.toFixed(1) ?? '—',
    },
  ];

  return (
    <Card>
      <View style={styles.container}>
        <View style={styles.barsSection}>
          <PctStatBar
            label={t.fighters.strikingAccuracy}
            pct={stats.strikingAccuracyPct}
            fillColor={colors.redCorner}
          />
          <PctStatBar
            label={t.fighters.strikingDefense}
            pct={stats.strikingDefensePct}
            fillColor={colors.textPrimary}
          />
          <PctStatBar
            label={t.fighters.takedownAccuracy}
            pct={stats.takedownAccuracyPct}
            fillColor={colors.blueCorner}
          />
          <PctStatBar
            label={t.fighters.takedownDefense}
            pct={stats.takedownDefensePct}
            fillColor={colors.textPrimary}
          />
        </View>

        <View
          style={[styles.paceGrid, { borderTopColor: colors.separator }]}
        >
          {paceMetrics.map((item) => (
            <View key={item.label} style={styles.paceCell}>
              <Text style={[styles.paceVal, { color: colors.textPrimary }]}>
                {item.value}
              </Text>
              <Text
                style={[styles.paceLabel, { color: colors.textSecondary }]}
                numberOfLines={2}
              >
                {item.label}
              </Text>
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
  barsSection: {
    gap: spacing.md + 2,
  },
  barItem: {
    gap: 6,
  },
  barHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  barLabel: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 13,
    lineHeight: 17,
    flex: 1,
    flexShrink: 1,
  },
  barValue: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 18,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 6,
    borderRadius: radii.pill,
    overflow: 'hidden',
    position: 'relative',
  },
  barFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: radii.pill,
  },
  paceGrid: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.md + 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.md,
  },
  paceCell: {
    width: '50%',
    paddingRight: spacing.sm,
    gap: 2,
  },
  paceVal: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 22,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  paceLabel: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 16,
  },
});
