import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { formatNumber } from '@/utils/formatters';
import { formatCount } from '@/i18n/counts';
import { useI18n } from '@/i18n/I18nContext';
import { homeMotion, homeType } from '@/theme/home';

const activate = ZoomIn.duration(240).easing(homeMotion.easeOut)
  .withInitialValues({ transform: [{ scale: 0.7 }] });

interface Props {
  current?: number | null;
  total?: number | null;
  ink: string;
  accent: string;
  reduced: boolean;
}

export function RoundProgress({ current, total, ink, accent, reduced }: Props) {
  const { locale, t, formatLocale } = useI18n();
  const knownRound = current != null && Number.isInteger(current) && current > 0 ? current : null;
  const knownTotal = total != null && Number.isInteger(total) && total > 0 ? total : null;
  const validProgress = knownTotal !== null && knownTotal <= 5 && (knownRound === null || knownRound <= knownTotal);
  const label = knownRound === null
    ? knownTotal === null ? null : formatCount(knownTotal, 'rounds', locale, formatLocale, t)
    : knownTotal !== null && knownRound <= knownTotal
      ? `${t.home.round} ${formatNumber(knownRound, formatLocale)} ${t.home.outOf} ${formatNumber(knownTotal, formatLocale)}`
      : `${t.home.round} ${formatNumber(knownRound, formatLocale)}`;

  if (!label) return null;
  if (!validProgress) return <Text style={[homeType.small, { color: ink }]}>{label}</Text>;

  return (
    <View accessible accessibilityLabel={label} style={styles.track}>
      {Array.from({ length: knownTotal }, (_, index) => {
        const round = index + 1;
        const active = round === knownRound;
        const complete = knownRound !== null && round < knownRound;
        return (
          <View key={round} style={styles.slot}>
            {active ? (
              <Animated.View entering={reduced ? undefined : activate} style={[styles.active, { borderColor: accent }]}>
                <View style={[styles.core, { backgroundColor: accent }]} />
              </Animated.View>
            ) : (
              <View style={[styles.dot, { borderColor: ink, backgroundColor: complete ? ink : 'transparent', opacity: complete ? 1 : 0.73 }]} />
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', gap: 4, alignItems: 'center', minHeight: 16 },
  slot: { width: 12, height: 14, alignItems: 'center', justifyContent: 'center' },
  dot: { height: 6, width: 6, borderRadius: 3, borderWidth: 1 },
  active: { height: 12, width: 12, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  core: { height: 4, width: 4, borderRadius: 2 },
});
