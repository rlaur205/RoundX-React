import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { FightPortraits } from '@/components/fights/FightPortraits';
import { AppIcon } from '@/components/ui/AppIcon';
import { eventHeadline, eventSeriesTitle, type EventCardData } from './event-title';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, typography } from '@/theme/tokens';
import type { Fighter } from '@/types/mma';
import { formatEventDate } from '@/utils/formatters';

export function FeaturedEventCard({ event, redFighter, blueFighter, onPress, credits }: {
  event: EventCardData;
  redFighter?: Fighter;
  blueFighter?: Fighter;
  credits?: React.ReactNode;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { formatLocale, t } = useI18n();
  const place = [event.venue, event.city].filter(Boolean).join(' · ');
  const headline = redFighter && blueFighter
    ? `${redFighter.lastName || redFighter.name} / ${blueFighter.lastName || blueFighter.name}`
    : eventHeadline(event) || event.name;
  return (
    <Pressable accessibilityRole="button" accessibilityHint={t.common.viewCard} onPress={onPress}
      style={({ pressed }) => [styles.feature, { backgroundColor: pressed ? colors.surfacePressed : colors.surface, borderColor: colors.border }]}>
      <View style={styles.dateLine}>
        <Text style={[editorial.label, styles.label, { color: colors.textSecondary }]}>{eventSeriesTitle(event)}</Text>
        <Text style={[typography.caption, styles.date, { color: colors.textSecondary }]}>
          {event.dateIso ? formatEventDate(event.dateIso, formatLocale, event.eventTimeZone) : t.common.timeUnknown}
        </Text>
      </View>
      {redFighter || blueFighter ? <FightPortraits red={redFighter} blue={blueFighter} /> : null}
      <View style={styles.bottom}>
        <View style={styles.copy}>
          <Text style={[editorial.headline, styles.title, { color: colors.textPrimary }]}>{headline}</Text>
          {place ? <Text style={[typography.caption, { color: colors.textSecondary }]}>{place}</Text> : null}
        </View>
        <AppIcon name="arrowUpRight" color={colors.accent} size={23} />
      </View>
      {credits}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  feature: { minHeight: 72, padding: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.lg, borderCurve: 'continuous' },
  dateLine: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4, paddingBottom: 9, paddingHorizontal: 5, gap: 5 },
  date: { flexShrink: 1 },
  label: { flexShrink: 1 },
  bottom: { paddingVertical: 9, paddingHorizontal: 6, flexDirection: 'row', alignItems: 'center', gap: 8 },
  copy: { flex: 1, gap: 4 },
  title: { fontSize: 21, lineHeight: 27, letterSpacing: -0.5 },
});
