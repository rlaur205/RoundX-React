import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { eventDateParts } from '@/components/home/event-date';
import { AppIcon } from '@/components/ui/AppIcon';
import { translateApiLabel } from '@/i18n/api-labels';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, spacing, typography } from '@/theme/tokens';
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

export const EventCard = memo(function EventCard({ event, fighters, first, schedule, onPress }: {
  event: MmaEvent;
  fighters?: Record<string, Fighter>;
  first?: boolean;
  schedule?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { formatLocale, t } = useI18n();
  const date = eventDateParts(event.dateIso, formatLocale, event.eventTimeZone);
  const main = event.fights.find((fight) => fight.isMainEvent);
  const red = main && fighters?.[main.redFighterId];
  const blue = main && fighters?.[main.blueFighterId];
  const versus = schedule ? ` ${t.common.vs.toLocaleLowerCase(formatLocale)} ` : ' / ';
  const names = red && blue ? [formatFighterFullName(red), formatFighterFullName(blue)].join(versus) : eventHeadline(event);
  const method = main?.result?.method;
  const meta = {
    live: t.common.liveDelayed,
    completed: method ? t.methods[method] : translateApiLabel(main?.result?.methodLabel, t) ?? t.common.final,
    upcoming: event.dateIso ? formatEventTime(event.dateIso, formatLocale, event.eventTimeZone) : t.common.timeUnknown,
    cancelled: t.common.cancelled,
    unknown: t.common.timeUnknown,
  }[event.status];
  const venue = [event.venue, event.city].filter(Boolean).join(' · ');

  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.row, !first && styles.separator, {
        borderColor: colors.separator, backgroundColor: pressed ? colors.surfacePressed : 'transparent',
      }]}>
      <View style={[styles.date, schedule ? styles.scheduleDate : { backgroundColor: colors.surface }]}>
        <Text style={[schedule ? typography.displayNumber : editorial.number, { color: colors.textPrimary }]}>{date?.day ?? '—'}</Text>
        {date ? <Text style={[schedule ? typography.micro : editorial.label, { color: colors.textMuted }]}>
          {schedule ? date.weekday : date.month}
        </Text> : null}
      </View>
      <View style={styles.info}>
        {schedule ? (
          <View style={styles.scheduleMeta}>
            <Text style={[typography.micro, styles.series, { color: colors.textPrimary }]}>{event.shortName || eventSeriesTitle(event)}</Text>
            <Text style={[typography.micro, typography.tabular, { color: colors.textSecondary }]}>{meta}</Text>
          </View>
        ) : (
          <Text style={[editorial.label, { color: event.status === 'live' ? colors.redCorner : colors.textSecondary }]}>
            {[eventSeriesTitle(event), meta].filter(Boolean).join(' · ')}
          </Text>
        )}
        <Text style={[typography.fighterName, { color: colors.textPrimary }]}>{names || event.name}</Text>
        {venue ? <Text style={[typography.caption, { color: colors.textMuted }]}>{venue}</Text> : null}
      </View>
      {schedule && (red || blue) ? (
        <View style={styles.pair}>
          {red ? <FighterAvatar fighter={red} size={30} corner="red" variant="circle" /> : null}
          {blue ? (
            <View style={red && styles.overlap}>
              <FighterAvatar fighter={blue} size={30} corner="blue" variant="circle" />
            </View>
          ) : null}
        </View>
      ) : null}
      <AppIcon name="chevronRight" size={16} color={colors.textMuted} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9, paddingHorizontal: 11 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth },
  date: { minWidth: 50, maxWidth: '25%', paddingHorizontal: 7, paddingVertical: 4, borderRadius: radii.control, alignItems: 'center', justifyContent: 'center' },
  scheduleDate: { minWidth: 36, paddingHorizontal: spacing.xxs },
  info: { flex: 1, gap: 3 },
  scheduleMeta: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: spacing.xs },
  series: { flexShrink: 1 },
  pair: { flexDirection: 'row', alignItems: 'center' },
  overlap: { marginStart: -spacing.sm },
});
