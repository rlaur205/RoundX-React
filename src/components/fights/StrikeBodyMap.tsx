import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import type { StrikeTargets } from '@/types/mma';
import { formatPct, formatValue, sumKnown } from '@/utils/formatters';

interface StrikeBodyMapProps {
  redTargets: StrikeTargets;
  blueTargets: StrikeTargets;
  redName: string;
  blueName: string;
}

type ZoneKey = keyof StrikeTargets;
type IntensityRamp = readonly [string, string, string];

function getCornerRamp(
  corner: 'red' | 'blue',
  isDark: boolean,
  peakColor: string
): IntensityRamp {
  if (corner === 'red') {
    return isDark
      ? ['#5A2025', '#A32830', peakColor]
      : ['#F0B6BC', '#DD646E', peakColor];
  }
  return isDark
    ? ['#1B325C', '#2A5BB0', peakColor]
    : ['#C0D6FD', '#6B9AF2', peakColor];
}

function getZoneFill(
  count: number | null,
  maxCount: number,
  ramp: IntensityRamp,
  emptyFill: string
): string {
  if (count === null || count <= 0 || maxCount <= 0) return emptyFill;
  const ratio = count / maxCount;
  if (ratio <= 0.34) return ramp[0];
  if (ratio <= 0.68) return ramp[1];
  return ramp[2];
}

interface SilhouetteProps {
  targets: StrikeTargets;
  maxCount: number;
  ramp: IntensityRamp;
  emptyFill: string;
  armFill: string;
  strokeColor: string;
  accessibilityLabel: string;
}

function FighterSilhouette({
  targets,
  maxCount,
  ramp,
  emptyFill,
  armFill,
  strokeColor,
  accessibilityLabel,
}: SilhouetteProps) {
  const headFill = getZoneFill(targets.head, maxCount, ramp, emptyFill);
  const bodyFill = getZoneFill(targets.body, maxCount, ramp, emptyFill);
  const legFill = getZoneFill(targets.leg, maxCount, ramp, emptyFill);

  return (
    <View accessible accessibilityLabel={accessibilityLabel}>
      <Svg width={68} height={144} viewBox="0 0 88 184">
        {/* Arms (neutral frame so only Head, Body, Leg carry strike intensity) */}
        <G fill={armFill} stroke={strokeColor} strokeWidth={1.1}>
          <Path d="M 22 45 C 16 47, 13 54, 12 67 L 11 91 C 11 94, 14 96, 17 96 C 20 96, 21 93, 21 90 L 23 64 Z" />
          <Path d="M 66 45 C 72 47, 75 54, 76 67 L 77 91 C 77 94, 74 96, 71 96 C 68 96, 67 93, 67 90 L 65 64 Z" />
        </G>

        {/* Head zone */}
        <G fill={headFill} stroke={strokeColor} strokeWidth={1.2}>
          <Rect x={38} y={33} width={12} height={7} rx={3} />
          <Circle cx={44} cy={20} r={13} />
        </G>

        {/* Body / torso zone */}
        <Path
          d="M 25 44 C 25 41, 31 39, 44 39 C 57 39, 63 41, 63 44 L 59 88 C 58 93, 54 96, 44 96 C 34 96, 30 93, 29 88 Z"
          fill={bodyFill}
          stroke={strokeColor}
          strokeWidth={1.2}
        />

        {/* Legs zone */}
        <G fill={legFill} stroke={strokeColor} strokeWidth={1.2}>
          <Path d="M 28 100 L 42 100 L 40 142 L 38 174 C 38 177, 35 179, 32 179 C 29 179, 27 177, 27 173 L 26 140 Z" />
          <Path d="M 46 100 L 60 100 L 62 140 L 61 173 C 61 177, 59 179, 56 179 C 53 179, 50 177, 50 174 L 48 142 Z" />
        </G>
      </Svg>
    </View>
  );
}

export const StrikeBodyMap = React.memo(function StrikeBodyMap({
  redTargets,
  blueTargets,
  redName,
  blueName,
}: StrikeBodyMapProps) {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();

  const maxCount = useMemo(
    () =>
      Math.max(
        1,
        redTargets.head ?? 0,
        redTargets.body ?? 0,
        redTargets.leg ?? 0,
        blueTargets.head ?? 0,
        blueTargets.body ?? 0,
        blueTargets.leg ?? 0
      ),
    [redTargets, blueTargets]
  );

  const redTotal = sumKnown(Object.values(redTargets));
  const blueTotal = sumKnown(Object.values(blueTargets));

  const emptyFill = isDark ? '#242424' : '#E5E5E5';
  const armFill = isDark ? '#1D1D1D' : '#ECECEC';
  const strokeColor = isDark ? '#3A3A3A' : '#BFBFBF';

  const redRamp = useMemo(
    () => getCornerRamp('red', isDark, colors.redCorner),
    [isDark, colors.redCorner]
  );
  const blueRamp = useMemo(
    () => getCornerRamp('blue', isDark, colors.blueCorner),
    [isDark, colors.blueCorner]
  );

  const zones: { key: ZoneKey; label: string }[] = [
    { key: 'head', label: t.fight.head },
    { key: 'body', label: t.fight.body },
    { key: 'leg', label: t.fight.leg },
  ];

  const redA11y = `${redName}: ${t.fight.head} ${formatValue(redTargets.head)}, ${t.fight.body} ${formatValue(redTargets.body)}, ${t.fight.leg} ${formatValue(redTargets.leg)}`;
  const blueA11y = `${blueName}: ${t.fight.head} ${formatValue(blueTargets.head)}, ${t.fight.body} ${formatValue(blueTargets.body)}, ${t.fight.leg} ${formatValue(blueTargets.leg)}`;

  return (
    <View style={styles.container}>
      <View style={styles.stageRow}>
        <View style={styles.figureCol}>
          <FighterSilhouette
            targets={redTargets}
            maxCount={maxCount}
            ramp={redRamp}
            emptyFill={emptyFill}
            armFill={armFill}
            strokeColor={strokeColor}
            accessibilityLabel={redA11y}
          />
          <Text
            style={[styles.cornerTag, { color: colors.redCorner }]}
            numberOfLines={1}
          >
            {redName}
          </Text>
        </View>

        <View style={styles.centerTable}>
          {zones.map((zone, idx) => {
            const redVal = redTargets[zone.key];
            const blueVal = blueTargets[zone.key];
            const redPct = formatPct(redVal, redTotal);
            const bluePct = formatPct(blueVal, blueTotal);
            const redLead = redVal !== null && blueVal !== null && redVal > blueVal;
            const blueLead = redVal !== null && blueVal !== null && blueVal > redVal;

            return (
              <View
                key={zone.key}
                style={[
                  styles.zoneRow,
                  idx < zones.length - 1 && {
                    borderBottomColor: colors.separator,
                    borderBottomWidth: StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <View style={styles.zoneValLeft}>
                  <Text
                    style={[
                      styles.zoneCount,
                      { color: redLead ? colors.redCorner : colors.textPrimary },
                    ]}
                  >
                    {formatValue(redVal)}
                  </Text>
                  <Text
                    style={[
                      styles.zonePct,
                      typography.tabular,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {formatValue(redPct, '%')}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.zoneLabel,
                    { color: colors.textPrimary },
                  ]}
                  numberOfLines={1}
                >
                  {zone.label}
                </Text>

                <View style={styles.zoneValRight}>
                  <Text
                    style={[
                      styles.zoneCount,
                      { color: blueLead ? colors.blueCorner : colors.textPrimary },
                    ]}
                  >
                    {formatValue(blueVal)}
                  </Text>
                  <Text
                    style={[
                      styles.zonePct,
                      typography.tabular,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {formatValue(bluePct, '%')}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.figureCol}>
          <FighterSilhouette
            targets={blueTargets}
            maxCount={maxCount}
            ramp={blueRamp}
            emptyFill={emptyFill}
            armFill={armFill}
            strokeColor={strokeColor}
            accessibilityLabel={blueA11y}
          />
          <Text
            style={[styles.cornerTag, { color: colors.blueCorner }]}
            numberOfLines={1}
          >
            {blueName}
          </Text>
        </View>
      </View>

      <View style={[styles.legendRow, { borderTopColor: colors.separator }]}>
        <View style={styles.legendSideLeft}>
          <View
            style={[
              styles.legendEmptyChip,
              { backgroundColor: emptyFill, borderColor: strokeColor },
            ]}
          />
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>
            {t.fight.intensityLow}
          </Text>
        </View>

        <View style={styles.legendScale} accessibilityElementsHidden>
          {[0, 1, 2].map((step) => (
            <View key={step} style={styles.legendDualCol}>
              <View
                style={[styles.legendStepBar, { backgroundColor: redRamp[step] }]}
              />
              <View
                style={[styles.legendStepBar, { backgroundColor: blueRamp[step] }]}
              />
            </View>
          ))}
        </View>

        <Text style={[styles.legendText, { color: colors.textSecondary }]}>
          {t.fight.intensityHigh}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  figureCol: {
    alignItems: 'center',
    gap: spacing.xs + 2,
    width: 72,
  },
  cornerTag: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  centerTable: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm + 2,
    gap: spacing.xs,
  },
  zoneValLeft: {
    alignItems: 'flex-start',
    minWidth: 38,
  },
  zoneValRight: {
    alignItems: 'flex-end',
    minWidth: 38,
  },
  zoneCount: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 19,
    lineHeight: 22,
    fontVariant: ['tabular-nums'],
  },
  zonePct: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
    lineHeight: 15,
  },
  zoneLabel: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 13,
    lineHeight: 17,
    textAlign: 'center',
    flex: 1,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingTop: spacing.sm + 3,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  legendSideLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  legendEmptyChip: {
    width: 10,
    height: 12,
    borderRadius: radii.xs,
    borderWidth: StyleSheet.hairlineWidth,
  },
  legendScale: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDualCol: {
    gap: 2,
  },
  legendStepBar: {
    width: 14,
    height: 5,
    borderRadius: 2,
  },
  legendText: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 16,
  },
});
