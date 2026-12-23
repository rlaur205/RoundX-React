import { memo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { homeColors, homeType } from '@/theme/home';
import { fontFamilies, spacing, typography } from '@/theme/tokens';
import { CornerComparison } from './CornerComparison';
import { ScoreValue } from './ScoreValue';

interface Props {
  label: string;
  redValue: number | null;
  blueValue: number | null;
  redDisplay: string;
  blueDisplay: string;
  redSub?: string;
  blueSub?: string;
  reduced: boolean;
}

export const StatComparisonBar = memo(function StatComparisonBar({
  label, redValue, blueValue, redDisplay, blueDisplay, redSub, blueSub, reduced,
}: Props) {
  const { scheme } = useTheme();
  const { t } = useI18n();
  const palette = homeColors[scheme];
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 260;
  const spoken = [label, `${t.fight.redCorner} ${redSub ?? redDisplay}`, `${t.fight.blueCorner} ${blueSub ?? blueDisplay}`].join('. ');

  return (
    <View accessible accessibilityLabel={spoken} style={styles.container}>
      {stacked ? <Text style={[homeType.control, styles.label, { color: palette.secondary }]}>{label}</Text> : null}
      <View style={styles.row}>
        <ScoreValue value={redDisplay} reduced={reduced} style={[styles.number, { color: redValue !== null ? palette.red : palette.muted }]} />
        {!stacked ? <Text style={[homeType.control, styles.label, { color: palette.secondary }]}>{label}</Text> : null}
        <ScoreValue value={blueDisplay} reduced={reduced} style={[styles.number, styles.right, { color: blueValue !== null ? palette.blue : palette.muted }]} />
      </View>
      <CornerComparison red={redValue} blue={blueValue} redInk={palette.red} blueInk={palette.blue} track={palette.line} reduced={reduced} />
      {redSub || blueSub ? (
        <View style={styles.row}>
          <Text style={[typography.caption, typography.tabular, styles.sub, { color: palette.secondary }]}>{redSub ?? ''}</Text>
          <Text style={[typography.caption, typography.tabular, styles.sub, styles.right, { color: palette.secondary }]}>{blueSub ?? ''}</Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm },
  label: { textAlign: 'center', flexShrink: 1 },
  number: { minWidth: 45, fontFamily: fontFamilies.sansBold, fontSize: 20, lineHeight: 25 },
  right: { textAlign: 'right' },
  sub: { flex: 1 },
});
