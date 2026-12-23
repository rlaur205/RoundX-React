import { memo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';
import Svg, { Path } from 'react-native-svg';

import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { homeColors, homeType } from '@/theme/home';
import { typography } from '@/theme/tokens';
import type { StrikeTargets } from '@/types/mma';
import { formatNumber, formatPct, formatPercent, sumKnown } from '@/utils/formatters';

interface Props {
  redTargets: StrikeTargets;
  blueTargets: StrikeTargets;
  redName: string;
  blueName: string;
}

type Ramp = readonly [string, string, string];

const anatomy = {
  arms: 'M28 35 Q20 34 16 40 Q12 46 11 54 L7 66 Q6 71 7 76 L8 94 Q8 98 12 98 L15 97 Q17 96 17 92 L16 75 L21 62 Q24 54 27 49 Z M52 35 Q60 34 64 40 Q68 46 69 54 L73 66 Q74 71 73 76 L72 94 Q72 98 68 98 L65 97 Q63 96 63 92 L64 75 L59 62 Q56 54 53 49 Z',
  head: 'M32 17 C31 11 34 6 40 6 C46 6 49 11 48 17 L48 21 L45 27 Q43 30 40 30 Q37 30 35 27 L32 21 Z',
  body: 'M36 29 Q40 32 44 29 L46 34 L53 36 Q59 38 58 45 Q56 54 52 62 L49 72 Q48 77 51 84 Q48 89 40 90 Q32 89 29 84 Q32 77 31 72 L28 62 Q24 54 22 45 Q21 38 27 36 L34 34 Z',
  legs: 'M29 86 Q33 91 40 92 Q47 91 51 86 Q55 94 54 107 L53 118 Q56 125 54 135 L52 149 L54 154 Q55 158 50 158 L46 157 Q44 156 45 152 L46 142 Q43 134 44 126 L42 111 L40 102 L38 111 L36 126 Q37 134 34 142 L35 152 Q36 156 34 157 L30 158 Q25 158 26 154 L28 149 L26 135 Q24 125 27 118 L26 107 Q25 94 29 86 Z',
  contour: 'M32 41 Q37 40 40 44 Q43 40 48 41 M40 49 L40 68 M32 55 Q35 57 37 56 M43 56 Q45 57 48 55 M32 103 Q30 109 31 117 M48 103 Q50 109 49 117',
};

function zoneFill(count: number | null, max: number, ramp: Ramp, empty: string) {
  if (count === null || count <= 0) return empty;
  const share = count / max;
  return ramp[share <= 0.34 ? 0 : share <= 0.68 ? 1 : 2];
}

const FighterSilhouette = memo(function FighterSilhouette({ targets, max, ramp, empty, line, contour, label, name }: {
  targets: StrikeTargets; max: number; ramp: Ramp; empty: string; line: string; contour: string; label: string; name: string;
}) {
  return (
    <View accessible accessibilityLabel={label} style={styles.figure}>
      <Svg width={59} height={120} viewBox="0 0 80 164">
        <Path d={anatomy.arms} fill={empty} stroke={line} strokeWidth={1.2} />
        <Path d={anatomy.legs} fill={zoneFill(targets.leg, max, ramp, empty)} stroke={line} strokeWidth={1.2} />
        <Path d={anatomy.body} fill={zoneFill(targets.body, max, ramp, empty)} stroke={line} strokeWidth={1.2} />
        <Path d={anatomy.head} fill={zoneFill(targets.head, max, ramp, empty)} stroke={line} strokeWidth={1.2} />
        <Path d={anatomy.contour} fill="none" stroke={contour} strokeWidth={1} strokeLinecap="round" />
      </Svg>
      <Text style={[homeType.small, styles.name, { color: ramp[2] }]}>{name}</Text>
    </View>
  );
});

export const StrikeBodyMap = memo(function StrikeBodyMap({ redTargets, blueTargets, redName, blueName }: Props) {
  const { scheme, isDark } = useTheme();
  const ink = homeColors[scheme];
  const { t, formatLocale } = useI18n();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 308;
  const zones = [
    { key: 'head', label: t.fight.head },
    { key: 'body', label: t.fight.body },
    { key: 'leg', label: t.fight.leg },
  ] as const;
  const maximum = Math.max(1, ...Object.values(redTargets).map((n) => n ?? 0), ...Object.values(blueTargets).map((n) => n ?? 0));
  const redRamp: Ramp = isDark ? ['#53282c', '#a54349', ink.red] : ['#efd0d1', '#d77e83', ink.red];
  const blueRamp: Ramp = isDark ? ['#233955', '#3f6a9c', ink.blue] : ['#d1def1', '#7da2da', ink.blue];

  const figures = [
    { corner: 'red', name: redName, targets: redTargets, ramp: redRamp },
    { corner: 'blue', name: blueName, targets: blueTargets, ramp: blueRamp },
  ].map(({ corner, name, targets, ramp }) => (
    <FighterSilhouette key={corner} name={name} targets={targets} ramp={ramp} max={maximum}
      empty={ink.plate} line={ink.muted} contour={isDark ? '#ffffff40' : '#16161a40'}
      label={`${name}. ${zones.map(({ key, label }) => `${label} ${formatNumber(targets[key], formatLocale)}`).join('. ')}`} />
  ));

  const redTotal = sumKnown(Object.values(redTargets));
  const blueTotal = sumKnown(Object.values(blueTargets));
  const table = (
    <View style={styles.table}>
      {zones.map(({ key, label }, idx) => (
        <View key={key} style={[styles.zone, idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: ink.line }]}>
          <ZoneValue value={redTargets[key]} total={redTotal} color={ink.red} secondary={ink.secondary} />
          <Text style={[homeType.meta, styles.zoneLabel, { color: ink.text }]}>{label}</Text>
          <ZoneValue value={blueTargets[key]} total={blueTotal} color={ink.blue} secondary={ink.secondary} />
        </View>
      ))}
    </View>
  );

  return (
    <View style={styles.content}>
      {stacked ? <><View style={[styles.stage, styles.stacked]}>{figures}</View>{table}</>
        : <View style={styles.stage}>{figures[0]}{table}{figures[1]}</View>}
      <View style={[styles.legend, { borderColor: ink.line }]}>
        <Text style={[homeType.small, styles.legendText, { color: ink.secondary }]}>{t.fight.intensityLow}</Text>
        <View style={styles.legendScale} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {redRamp.map((color, index) => (
            <View key={color} style={styles.legendPair}>
              <View style={[styles.legendChip, { backgroundColor: color }]} />
              <View style={[styles.legendChip, { backgroundColor: blueRamp[index] }]} />
            </View>
          ))}
        </View>
        <Text style={[homeType.small, styles.legendText, { color: ink.secondary }]}>{t.fight.intensityHigh}</Text>
      </View>
    </View>
  );
});

function ZoneValue({ value, total, color, secondary }: { value: number | null; total: number | null; color: string; secondary: string }) {
  const { formatLocale } = useI18n();
  return (
    <View style={styles.value}>
      <Text style={[homeType.control, typography.tabular, styles.count, { color: value !== null ? color : secondary }]}>{formatNumber(value, formatLocale)}</Text>
      <Text style={[homeType.small, typography.tabular, { color: secondary }]}>{formatPercent(formatPct(value, total), formatLocale)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 9 },
  stage: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stacked: { justifyContent: 'space-around' },
  figure: { alignItems: 'center', gap: 2, flexShrink: 1, maxWidth: 70 },
  name: { textAlign: 'center' },
  table: { flex: 1, minWidth: 0 },
  zone: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, gap: 5, minHeight: 43 },
  zoneLabel: { textAlign: 'center', flex: 1 },
  value: { minWidth: 30, alignItems: 'center' },
  count: { fontSize: 16, lineHeight: 20 },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7, flexWrap: 'wrap', paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth },
  legendText: { flexShrink: 1 },
  legendScale: { flexDirection: 'row', gap: 3 },
  legendPair: { gap: 2 },
  legendChip: { width: 13, height: 4, borderRadius: 2 },
});
