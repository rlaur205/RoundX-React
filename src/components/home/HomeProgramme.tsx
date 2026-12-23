import { router } from 'expo-router';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { WinnerMark } from '@/components/fights/FightMarks';
import { AppIcon } from '@/components/ui/AppIcon';
import { useEventsList } from '@/hooks/useMmaData';
import { useI18n } from '@/i18n/I18nContext';
import { homeShape, homeType, type HomeColors } from '@/theme/home';
import { fontFamilies, typography } from '@/theme/tokens';
import type { Fight, Fighter, MmaEvent } from '@/types/mma';
import { EventCountdown } from './EventCountdown';
import { HomePressable } from './HomePressable';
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
  const prefix = `${event.shortName}:`;
  const title = (event.name.startsWith(prefix) ? event.name.slice(prefix.length).trim() : event.name).replace(/\s+vs\.?\s+/gi, ' · ');

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[homeType.heading, { color: palette.text }]}>{afterFeatured ? t.home.alsoScheduled : t.home.nextEvent}</Text>
      <HomePressable reduced={reduced} highlight={palette.highlight} accessibilityHint={t.common.viewCard}
        onPress={() => router.navigate({ pathname: '/event/[id]', params: { id: event.id } })}
        contentStyle={[styles.eventRow, { borderColor: palette.line }, countdown && styles.eventWithCountdown]}>
        {date ? (
          <View style={[styles.datePlate, { backgroundColor: palette.plate, borderColor: palette.plateLine }]}>
            <Text style={[styles.day, typography.tabular, { color: palette.text }]}>{date.day}</Text>
            <Text style={[styles.month, { color: palette.secondary }]}>{date.month}</Text>
          </View>
        ) : null}
        <View style={styles.eventText}>
          <Text style={[homeType.meta, { color: palette.secondary }]}>{[event.shortName, event.venue].filter(Boolean).join(' · ')}</Text>
          <Text style={[homeType.control, { color: palette.text }]}>{title}</Text>
        </View>
        <AppIcon name="chevronRight" size={16} color={palette.muted} />
      </HomePressable>
      {countdown ? (
        <View style={[styles.eventCountdown, { borderColor: palette.line }, date && styles.indentedCountdown]}>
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
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={[homeType.heading, styles.headingText, { color: palette.text }]}>{t.home.recentResults}</Text>
        <HomePressable reduced={reduced}
          onPress={() => router.navigate({ pathname: '/events', params: { results: String(Date.now()) } })}
          contentStyle={styles.seeAll}>
          <Text style={[homeType.meta, { color: palette.secondary }]}>{t.home.allResults}</Text>
          <AppIcon name="chevronRight" size={13} color={palette.muted} />
        </HomePressable>
      </View>
      {rows.map(({ fight, red, blue }) => {
        const result = fight.result;
        const corner = result?.winnerCorner;
        const winner = corner === 'blue' ? blue : red;
        const loser = corner === 'blue' ? red : blue;
        const marker = corner === 'blue' ? palette.blue : corner === 'red' ? palette.red : null;
        const method = result?.method ? t.methods[result.method] : result?.methodLabel;
        const detail = [result?.round == null ? null : `R${result.round}`, result?.time].filter(Boolean).join(' · ');
        const winnerLabel = corner === 'red' || corner === 'blue' ? `, ${t.fight.winner}: ${winner.lastName}` : '';
        return (
          <HomePressable key={fight.id} reduced={reduced} highlight={palette.highlight}
            accessibilityLabel={`${winner.lastName}, ${loser.lastName}${winnerLabel}${method ? `, ${method}` : ''}${detail ? `, ${detail}` : ''}`}
            onPress={() => router.navigate({ pathname: '/fight/[id]', params: { id: fight.id, eventId: fight.eventId } })}
            contentStyle={[styles.resultRow, { borderColor: palette.line }]}>
            <View style={styles.resultMarker}>{marker ? <WinnerMark color={marker} ink={palette.winInk} /> : <View style={[styles.resultDot, { backgroundColor: palette.muted }]} />}</View>
            <View style={[styles.resultBody, stacked && styles.resultStacked]}>
              <Text style={[homeType.row, styles.resultNames, { color: palette.text }]}>
                {winner.lastName}{' '}<Text style={{ color: palette.secondary, fontFamily: fontFamilies.sansMedium }}>
                  · {loser.lastName}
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
    </View>
  );
});

const styles = StyleSheet.create({
  section: { marginHorizontal: homeShape.edge },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  headingText: { flexShrink: 1 },
  seeAll: { minHeight: homeShape.touchTarget, flexDirection: 'row', alignItems: 'center', gap: 4 },
  eventRow: {
    minHeight: 58, paddingTop: 4, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row', alignItems: 'center', gap: 11,
  },
  datePlate: {
    minWidth: 43, minHeight: 43, paddingHorizontal: 4, paddingVertical: 3,
    borderRadius: 12, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center', justifyContent: 'center',
  },
  day: { fontFamily: fontFamilies.sansBold, fontSize: 17, lineHeight: 20, letterSpacing: -0.65 },
  month: { fontFamily: fontFamilies.sansBold, fontSize: 8, lineHeight: 11, letterSpacing: 0.7 },
  eventText: { flex: 1 },
  eventWithCountdown: { borderBottomWidth: 0, paddingBottom: 2, minHeight: 53 },
  eventCountdown: { borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: 6 },
  indentedCountdown: { paddingStart: 54 },
  resultRow: {
    minHeight: homeShape.touchTarget, flexDirection: 'row', alignItems: 'center',
    paddingVertical: 5, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  resultMarker: { width: 17, alignItems: 'center' },
  resultDot: { width: 5, height: 5, borderRadius: 3 },
  resultBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  resultStacked: { flexDirection: 'column', alignItems: 'stretch', gap: 2 },
  resultNames: { flex: 1 },
  resultMethod: { maxWidth: '46%', alignItems: 'flex-end' },
  methodText: { textAlign: 'right' },
  methodStacked: { maxWidth: '100%', flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 },
});
