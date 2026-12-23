import { useIsFocused } from 'expo-router';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ScoreValue } from '@/components/fights/ScoreValue';
import { AppIcon } from '@/components/ui/AppIcon';
import { useCountdown } from '@/hooks/useCountdown';
import { useSettings } from '@/hooks/useSettings';
import { useI18n } from '@/i18n/I18nContext';
import { homeType, type HomeColors } from '@/theme/home';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';

export const EventCountdown = memo(function EventCountdown({ dateIso, palette, reduced, prominent }: {
  dateIso: string | null;
  palette: HomeColors;
  reduced: boolean;
  prominent?: boolean;
}) {
  const focused = useIsFocused();
  const { settings } = useSettings();
  const { locale, t } = useI18n();
  const { days, hours, minutes, seconds, isExpired } = useCountdown(dateIso, settings.dataSaver, focused);
  const formatters = useMemo(() => (Object.fromEntries(
    ['day', 'hour', 'minute', 'second'].map((unit) => [unit, new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' })])
  )), [locale]);
  if (isExpired) return null;

  const units = days > 0
    ? [{ unit: 'day', value: days, suffix: 'd' }, { unit: 'hour', value: hours, suffix: 'h' }, { unit: 'minute', value: minutes, suffix: 'm' }]
    : [{ unit: 'hour', value: hours, suffix: 'h' }, { unit: 'minute', value: minutes, suffix: 'm' }, { unit: 'second', value: seconds, suffix: 's' }];
  const spoken = units.map(({ unit, value }) => formatters[unit].format(value)).join(', ');

  return (
    <View accessible accessibilityLabel={`${t.home.nextEventCountdown} ${spoken}`}
      style={[styles.countdown, prominent && [styles.plate, { backgroundColor: palette.plate }]]}>
      {!prominent ? (
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <AppIcon name="timer" size={12} color={palette.muted} />
        </View>
      ) : null}
      {units.map(({ unit, value, suffix }) => (
        <View key={unit} style={[styles.unit, prominent && styles.stack]}>
          <ScoreValue value={String(value).padStart(2, '0')} reduced={reduced || !focused || unit === 'second'}
            style={[prominent ? typography.displayClock : styles.value, { color: palette.text }]} />
          <Text style={[prominent ? typography.micro : styles.suffix, { color: palette.secondary }]}>{suffix}</Text>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  countdown: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  plate: {
    justifyContent: 'center', flexWrap: 'nowrap', columnGap: spacing.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.xs,
    borderRadius: radii.control, borderCurve: 'continuous',
  },
  unit: { flexDirection: 'row', alignItems: 'baseline', gap: 1 },
  stack: { flexDirection: 'column', alignItems: 'center', gap: 0, minWidth: 25 },
  value: { fontFamily: fontFamilies.sansBold, fontSize: 11, lineHeight: 15 },
  suffix: { ...homeType.small, fontSize: 9 },
});
