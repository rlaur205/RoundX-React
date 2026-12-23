import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { eventDateParts } from '@/components/home/event-date';
import { AppIcon } from '@/components/ui/AppIcon';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, typography } from '@/theme/tokens';
import type { Fighter, MmaEvent } from '@/types/mma';
import { formatEventTime, formatFighterFullName } from '@/utils/formatters';

export function eventSeriesTitle(event: MmaEvent) {
  const separator = event.name.indexOf(':');
  return separator > 0 ? event.name.slice(0, separator).trim() : event.shortName || event.promotion;
}

export function eventHeadline(event: MmaEvent) {
  const series = eventSeriesTitle(event);
  const remainder = event.name.startsWith(series) ? event.name.slice(series.length).replace(/^[:\s–-]+/, '') : event.name;
  return (remainder || event.subtitle || '').replace(/\s+vs\.?\s+/gi, ' / ');
}

export const EventCard = memo(function EventCard({ event, fighters, first, onPress }: {
  event: MmaEvent;
  fighters?: Record<string, Fighter>;
  first?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { locale, t } = useI18n();
  const date = eventDateParts(event.dateIso, locale, event.eventTimeZone);
  const main = event.fights.find((fight) => fight.isMainEvent);
  const red = main && fighters?.[main.redFighterId];
  const blue = main && fighters?.[main.blueFighterId];
  const names = red && blue ? `${formatFighterFullName(red)} / ${formatFighterFullName(blue)}` : eventHeadline(event);
  const method = main?.result?.method;
  const meta = {
    live: t.common.liveDelayed,
    completed: method ? t.methods[method] : main?.result?.methodLabel ?? t.common.final,
    upcoming: event.dateIso ? formatEventTime(event.dateIso, locale, event.eventTimeZone) : t.common.timeUnknown,
    cancelled: t.common.cancelled,
    unknown: t.common.timeUnknown,
  }[event.status];
  const venue = [event.venue, event.city].filter(Boolean).join(' · ');

  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.row, !first && styles.separator, {
        borderColor: colors.separator, backgroundColor: pressed ? colors.surfacePressed : 'transparent',
      }]}>
      <View style={[styles.date, { backgroundColor: colors.surface }]}>
        <Text style={[editorial.number, { color: colors.textPrimary }]}>{date?.day ?? '—'}</Text>
        {date ? <Text style={[editorial.label, { color: colors.textMuted }]}>{date.month}</Text> : null}
      </View>
      <View style={styles.info}>
        <Text style={[editorial.label, { color: event.status === 'live' ? colors.redCorner : colors.textSecondary }]}>
          {[eventSeriesTitle(event), meta].filter(Boolean).join(' · ')}
        </Text>
        <Text style={[typography.fighterName, { color: colors.textPrimary }]}>{names || event.name}</Text>
        {venue ? <Text style={[typography.caption, { color: colors.textMuted }]}>{venue}</Text> : null}
      </View>
      <AppIcon name="chevronRight" size={16} color={colors.textMuted} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9, paddingHorizontal: 11 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth },
  date: { minWidth: 50, maxWidth: '25%', paddingHorizontal: 7, paddingVertical: 4, borderRadius: radii.control, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 3 },
});
