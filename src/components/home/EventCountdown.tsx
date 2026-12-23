import { useIsFocused } from 'expo-router';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { ScoreValue } from '@/components/fights/ScoreValue';
import { AppIcon } from '@/components/ui/AppIcon';
import { useCountdown } from '@/hooks/useCountdown';
import { useSettings } from '@/hooks/useSettings';
import { useI18n } from '@/i18n/I18nContext';
import { homeType, type HomeColors } from '@/theme/home';
import { formatDigits } from '@/utils/formatters';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';

export const EventCountdown = memo(function EventCountdown({ dateIso, palette, reduced, prominent }: {
  dateIso: string | null;
  palette: HomeColors;
  reduced: boolean;
  prominent?: boolean;
}) {
  const focused = useIsFocused();
  const { settings } = useSettings();
  const { formatLocale, t } = useI18n();
  const { days, hours, minutes, seconds, isExpired } = useCountdown(dateIso, settings.dataSaver, focused);
  if (isExpired) return null;

  const units = (days > 0 ? [['day', days], ['hour', hours], ['minute', minutes]]
    : [['hour', hours], ['minute', minutes], ['second', seconds]]) as readonly (readonly [keyof typeof t.countdownUnits, number])[];
  const spoken = units.map(([unit, value]) => `${formatDigits(String(value), formatLocale)} ${t.countdownUnits[unit]}`).join(', ');

  return (
    <View accessible accessibilityLabel={`${t.home.nextEventCountdown} ${spoken}`}
      style={[styles.countdown, prominent && [styles.plate, { backgroundColor: palette.plate }]]}>
      {!prominent ? (
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <AppIcon name="timer" size={12} color={palette.muted} />
        </View>
      ) : null}
      {units.map(([unit, value]) => (
        <View key={unit} style={[styles.unit, prominent && styles.stack]}>
          <ScoreValue value={formatDigits(String(value).padStart(2, '0'), formatLocale)} reduced={reduced || !focused || unit === 'second'}
            style={[prominent ? typography.displayClock : styles.value, { color: palette.text }]} />
          <Text style={[prominent ? typography.micro : styles.suffix, { color: palette.secondary }]}>{t.countdownUnits[unit]}</Text>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  countdown: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  plate: {
    justifyContent: 'center', columnGap: spacing.md, flexShrink: 1,
    paddingHorizontal: spacing.md, paddingVertical: spacing.xs,
    borderRadius: radii.control, borderCurve: 'continuous',
  },
  unit: { flexDirection: 'row', alignItems: 'baseline', gap: 1 },
  stack: { flexDirection: 'column', alignItems: 'center', gap: 0, minWidth: 25 },
  value: { fontFamily: fontFamilies.sansBold, fontSize: 11, lineHeight: 15 },
  suffix: { ...homeType.small, fontSize: 9 },
});
