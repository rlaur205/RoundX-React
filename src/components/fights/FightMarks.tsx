import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { useI18n } from '@/i18n/I18nContext';
import { homeType } from '@/theme/home';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { AppIcon } from '@/components/ui/AppIcon';

export function TitleMark({ color }: { color: string }) {
  const { t } = useI18n();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={t.home.titleBout} style={styles.belt}>
      <View style={[styles.strap, { backgroundColor: color }]} />
      <View style={[styles.buckle, { borderColor: color }]}>
        <View style={[styles.diamond, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

export function LiveMark({ ink, accent, style }: { ink: string; accent: string; style?: React.ComponentProps<typeof View>['style'] }) {
  const { t } = useI18n();
  return (
    <View accessible accessibilityLabel={t.common.liveDelayed} style={[styles.live, style]}>
      <View style={[styles.liveOuter, { borderColor: accent }]}>
        <View style={[styles.liveCore, { backgroundColor: accent }]} />
      </View>
      <Text style={[homeType.meta, styles.copy, { color: ink }]}>{t.common.liveDelayed}</Text>
    </View>
  );
}

export function WinnerMark({ color, ink }: { color: string; ink: string }) {
  return (
    <View style={[styles.winner, { backgroundColor: color }]} accessible={false} importantForAccessibility="no-hide-descendants">
      <AppIcon name="check" size={14} color={ink} />
    </View>
  );
}

export function WinnerBadge() {
  const { t } = useI18n();
  const { colors } = useTheme();
  return (
    <View style={[styles.winBadge, { backgroundColor: colors.success }]}>
      <Text accessibilityLabel={t.fight.winner} style={[typography.body, styles.winLabel, { color: colors.successText }]}>
        {t.common.win}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  belt: { width: 23, height: 14, justifyContent: 'center', alignItems: 'center' },
  strap: { position: 'absolute', left: 0, right: 0, height: 4, borderRadius: 2, opacity: 0.62 },
  buckle: { width: 13, height: 11, borderRadius: 3, borderWidth: 1.25, alignItems: 'center', justifyContent: 'center' },
  diamond: { width: 4, height: 4, transform: [{ rotate: '45deg' }] },
  live: { flexDirection: 'row', gap: 7, alignItems: 'center', flexShrink: 1 },
  liveOuter: { width: 11, height: 11, borderWidth: 1, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  liveCore: { width: 4, height: 4, borderRadius: 2 },
  copy: { flexShrink: 1 },
  winner: { width: 20, height: 20, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  winBadge: { minWidth: 26, borderRadius: radii.sm, alignItems: 'center', paddingHorizontal: spacing.xs, paddingVertical: spacing.xxs },
  winLabel: { fontFamily: fontFamilies.sansBold },
});
