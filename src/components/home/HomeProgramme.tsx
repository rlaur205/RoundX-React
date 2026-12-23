import { router } from 'expo-router';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { eventHeadline, eventSeriesTitle } from '@/components/events/EventCard';
import { WinnerMark } from '@/components/fights/FightMarks';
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
import { formatFighterFullName } from '@/utils/formatters';
import { eventDateParts } from './event-date';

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
  const { t, locale } = useI18n();
  const date = eventDateParts(event.dateIso, locale, event.eventTimeZone);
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
  const { fontScale, width } = useWindowDimensions();
  const rows = useMemo(() => fights.flatMap((fight) => {
    const red = fighters[fight.redFighterId];
    const blue = fighters[fight.blueFighterId];
    return red && blue ? [{ fight, red, blue }] : [];
  }), [fighters, fights]);
  if (!rows.length) return null;
  const stacked = width / fontScale < 270;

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
      {rows.map(({ fight, red, blue }, index) => {
        const result = fight.result;
        const corner = result?.winnerCorner;
        const winner = corner === 'blue' ? blue : red;
        const loser = corner === 'blue' ? red : blue;
        const winnerName = formatFighterFullName(winner);
        const loserName = formatFighterFullName(loser);
        const marker = corner === 'blue' ? palette.blue : corner === 'red' ? palette.red : null;
        const method = result?.method ? t.methods[result.method] : result?.methodLabel;
        const detail = [result?.round == null ? null : `R${result.round}`, result?.time].filter(Boolean).join(' · ');
        const winnerLabel = corner === 'red' || corner === 'blue' ? `, ${t.fight.winner}: ${winnerName}` : '';
        return (
          <HomePressable key={fight.id} reduced={reduced} highlight={palette.highlight}
            accessibilityLabel={`${winnerName}, ${loserName}${winnerLabel}${method ? `, ${method}` : ''}${detail ? `, ${detail}` : ''}`}
            onPress={() => router.navigate({ pathname: '/fight/[id]', params: { id: fight.id, eventId: fight.eventId } })}
            contentStyle={[styles.resultRow, index > 0 && styles.resultDivider, { borderColor: palette.line }]}>
            <View style={styles.resultMarker}>{marker ? <WinnerMark color={marker} ink={palette.winInk} /> : <View style={[styles.resultDot, { backgroundColor: palette.muted }]} />}</View>
            <View style={[styles.resultBody, stacked && styles.resultStacked]}>
              <Text style={[homeType.row, styles.resultNames, { color: palette.text }]}>
                {winnerName}{' '}<Text style={{ color: palette.secondary, fontFamily: fontFamilies.sansMedium }}>
                  · {loserName}
                </Text>
              </Text>
              {method || detail ? (
                <View style={[styles.resultMethod, stacked && styles.methodStacked]}>
                  {method ? <Text style={[homeType.meta, styles.methodText, { color: palette.text }]}>{method}</Text> : null}
                  {detail ? <Text style={[homeType.small, typography.tabular, { color: palette.muted }]}>{detail}</Text> : null}
                </View>
              ) : null}
            </View>
            <AppIcon name="chevronRight" size={14} color={palette.muted} />
          </HomePressable>
        );
      })}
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
  resultRow: {
    minHeight: homeShape.touchTarget, flexDirection: 'row', alignItems: 'center',
    paddingVertical: 6, paddingHorizontal: 11, gap: 8,
  },
  resultDivider: { borderTopWidth: StyleSheet.hairlineWidth },
  resultMarker: { width: 17, alignItems: 'center' },
  resultDot: { width: 5, height: 5, borderRadius: 3 },
  resultBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  resultStacked: { flexDirection: 'column', alignItems: 'stretch', gap: 2 },
  resultNames: { flex: 1 },
  resultMethod: { maxWidth: '46%', alignItems: 'flex-end' },
  methodText: { textAlign: 'right' },
  methodStacked: { maxWidth: '100%', flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 },
});
