import { router } from 'expo-router';
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { eventHeadline, eventSeriesTitle } from '@/components/events/event-title';
import { FightCardRow } from '@/components/fights/FightCardRow';
import { SectionHeading } from '@/components/ui/Editorial';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { AppIcon } from '@/components/ui/AppIcon';
import { useEventsList } from '@/hooks/useMmaData';
import { useI18n } from '@/i18n/I18nContext';
import { homeShape, homeType, type HomeColors } from '@/theme/home';
import { fontFamilies, radii, typography } from '@/theme/tokens';
import type { Fight, Fighter, MmaEvent } from '@/types/mma';
import { EventCountdown } from './EventCountdown';
import { HomePressable } from './HomePressable';
import { eventDateParts } from '@/utils/formatters';

interface SectionProps {
  palette: HomeColors;
  reduced: boolean;
}

export function FollowingEvent({ featuredId, ...props }: SectionProps & { featuredId: string }) {
  const { data } = useEventsList('upcoming', false);
  const event = data?.find((item) => item.id !== featuredId && item.status === 'upcoming');
  return event ? <ScheduleEvent event={event} afterFeatured {...props} /> : null;
}

export const ScheduleEvent = memo(function ScheduleEvent({ event, afterFeatured, palette, reduced }: SectionProps & {
  event: MmaEvent;
  afterFeatured: boolean;
}) {
  const { t, formatLocale } = useI18n();
  const date = eventDateParts(event.dateIso, formatLocale, event.eventTimeZone);
  const countdown = !afterFeatured && event.status === 'upcoming' && Boolean(event.dateIso);
  const title = eventHeadline(event) || event.shortName || event.name;
  const series = eventSeriesTitle(event);
  const subtitle = [series !== title ? series : null, event.venue].filter(Boolean).join(' · ');

  return (
    <View style={styles.section}>
      <SectionHeading title={afterFeatured ? t.home.alsoScheduled : t.home.nextEvent} />
      <HomePressable reduced={reduced} highlight={palette.highlight} accessibilityHint={t.common.viewCard}
        onPress={() => router.navigate({ pathname: '/event/[id]', params: { id: event.id } })}
        contentStyle={[styles.eventRow, countdown && styles.eventWithCountdown]}>
        {date ? (
          <View style={[styles.datePlate, { backgroundColor: palette.plate }]}>
            <Text style={[styles.day, typography.tabular, { color: palette.text }]}>{date.day}</Text>
            <Text style={[styles.month, { color: palette.secondary }]}>{date.month}</Text>
          </View>
        ) : null}
        <View style={styles.eventText}>
          <Text style={[typography.bodyMedium, { color: palette.text }]}>{title}</Text>
          {subtitle ? <Text style={[typography.caption, { color: palette.secondary }]}>{subtitle}</Text> : null}
        </View>
        <AppIcon name="chevronRight" size={16} color={palette.muted} />
      </HomePressable>
      {countdown ? (
        <View style={[styles.eventCountdown, date && styles.indentedCountdown]}>
          <EventCountdown dateIso={event.dateIso} palette={palette} reduced={reduced} />
        </View>
      ) : null}
    </View>
  );
});

export const RecentResults = memo(function RecentResults({ fights, fighters, palette, reduced }: SectionProps & {
  fights: readonly Fight[];
  fighters: Record<string, Fighter>;
}) {
  const { t } = useI18n();
  const rows = useMemo(() => fights.flatMap((fight) => {
    const red = fighters[fight.redFighterId];
    const blue = fighters[fight.blueFighterId];
    return red && blue ? [{ fight, red, blue }] : [];
  }), [fighters, fights]);
  if (!rows.length) return null;

  return (
    <View style={styles.section}>
      <SectionHeading title={t.home.recentResults} action={
        <HomePressable reduced={reduced}
          onPress={() => router.navigate({ pathname: '/events', params: { results: String(Date.now()) } })}
          contentStyle={styles.seeAll}>
          <Text style={[homeType.meta, { color: palette.secondary }]}>{t.home.allResults}</Text>
          <AppIcon name="chevronRight" size={13} color={palette.muted} />
        </HomePressable>
      } />
      <GroupedSection>
        {rows.map(({ fight, red, blue }, index) => (
          <FightCardRow key={fight.id} fight={fight} first={index === 0} redFighter={red} blueFighter={blue}
            onPress={() => router.navigate({ pathname: '/fight/[id]', params: { id: fight.id, eventId: fight.eventId } })} />
        ))}
      </GroupedSection>
    </View>
  );
});

const styles = StyleSheet.create({
  section: { gap: 7 },
  seeAll: { minHeight: homeShape.touchTarget, flexDirection: 'row', alignItems: 'center', gap: 4 },
  eventRow: {
    minHeight: 57, paddingVertical: 5,
    flexDirection: 'row', alignItems: 'center', gap: 11,
  },
  datePlate: {
    minWidth: 43, minHeight: 43, paddingHorizontal: 4, paddingVertical: 3,
    borderRadius: radii.control,
    alignItems: 'center', justifyContent: 'center',
  },
  day: { fontFamily: fontFamilies.displayBold, fontSize: 28, lineHeight: 30, letterSpacing: -0.65 },
  month: { fontFamily: fontFamilies.sansBold, fontSize: 8, lineHeight: 11, letterSpacing: 0.7 },
  eventText: { flex: 1 },
  eventWithCountdown: { paddingBottom: 2, minHeight: 53 },
  eventCountdown: { paddingBottom: 4 },
  indentedCountdown: { paddingStart: 54 },
});
