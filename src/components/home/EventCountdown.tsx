import { useIsFocused } from 'expo-router';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ScoreValue } from '@/components/fights/ScoreValue';
import { AppIcon } from '@/components/ui/AppIcon';
import { useCountdown } from '@/hooks/useCountdown';
import { useSettings } from '@/hooks/useSettings';
import { useI18n } from '@/i18n/I18nContext';
import { homeType, type HomeColors } from '@/theme/home';
import { fontFamilies } from '@/theme/tokens';

export const EventCountdown = memo(function EventCountdown({ dateIso, palette, reduced }: {
  dateIso: string | null;
  palette: HomeColors;
  reduced: boolean;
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
    <View accessible accessibilityLabel={`${t.home.nextEventCountdown} ${spoken}`} style={styles.countdown}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <AppIcon name="timer" size={12} color={palette.muted} />
      </View>
      {units.map(({ unit, value, suffix }) => (
        <View key={unit} style={styles.unit}>
          <ScoreValue value={String(value).padStart(2, '0')} reduced={reduced || !focused || unit === 'second'} style={[styles.value, { color: palette.text }]} />
          <Text style={[homeType.small, styles.suffix, { color: palette.secondary }]}>{suffix}</Text>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  countdown: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  unit: { flexDirection: 'row', alignItems: 'baseline', gap: 1 },
  value: { fontFamily: fontFamilies.sansBold, fontSize: 11, lineHeight: 15 },
  suffix: { fontSize: 9 },
});
