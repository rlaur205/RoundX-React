import { router, Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { eventHeadline } from '@/components/events/event-title';
import { EventMainBoutCard } from '@/components/events/EventMainBoutCard';
import { FightCardRow } from '@/components/fights/FightCardRow';
import { editorialStyles, SectionHeading } from '@/components/ui/Editorial';
import { AppIcon } from '@/components/ui/AppIcon';
import {
  DataNotice,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { FollowEvent } from '@/features/live-activities/FollowEvent';
import { useEventDetail } from '@/hooks/useMmaData';
import { formatCount } from '@/i18n/counts';
import { localizeRegion } from '@/i18n/regions';
import { useI18n } from '@/i18n/I18nContext';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, spacing, typography } from '@/theme/tokens';
import type { CardSegment } from '@/types/mma';
import { formatEventDate, formatEventTime } from '@/utils/formatters';

const SEGMENTS: (CardSegment | null)[] = ['main', 'prelims', 'early_prelims', null];

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { locale, formatLocale, t } = useI18n();
  const { data: event, fighters, loading, error, status, refresh } = useEventDetail(
    id ?? ''
  );

  const segmentTime = (segment: CardSegment | null): string | undefined => {
    if (!event) return undefined;
    if (segment === 'main') return event.dateIso ?? undefined;
    if (segment === 'prelims') return event.prelimsDateIso;
    return segment === 'early_prelims' ? event.earlyPrelimsDateIso : undefined;
  };

  const mainFight = event
    ? event.fights.find((f) => f.isMainEvent)
    : undefined;
  const mainRed = mainFight ? fighters[mainFight.redFighterId] : undefined;
  const mainBlue = mainFight ? fighters[mainFight.blueFighterId] : undefined;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: t.common.viewCard,
        }}
      />

      <ScrollView contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[
          editorialStyles.page, styles.content,
          { paddingBottom: (process.env.EXPO_OS === 'ios' ? 0 : insets.bottom) + spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <DataNotice status={status} />
        {loading && !event ? (
          <LoadingSkeletonList count={5} />
        ) : error ? (
          <ErrorStateView onRetry={refresh} issue={error} />
        ) : !event ? (
          <StateNotice icon="events" title={t.common.emptyTitle} />
        ) : (
          <>
            <View style={[styles.heroHeader, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.statusStrip}>
                <Text style={[editorial.label, styles.promotion, { color: colors.textSecondary }]}>
                  <Text style={{ color: colors.accent, fontFamily: typography.micro.fontFamily }}>{event.promotion}</Text>
                  {event.cardAvailable !== false ? `  ·  ${formatCount(event.fights.length, 'bouts', locale, formatLocale, t)}` : null}
                </Text>
                {event.status !== 'unknown' ? <Text style={[editorial.label, styles.status, { backgroundColor: colors.surfaceElevated, color: event.status === 'live' ? colors.redCorner : colors.textSecondary }]}>
                  {{ live: t.common.liveDelayed, completed: t.common.final, upcoming: t.common.upcoming, cancelled: t.common.cancelled }[event.status]}
                </Text> : null}
              </View>
              <Text accessibilityRole="header" style={[editorial.headline, styles.eventTitle, { color: colors.textPrimary }]}>
                {eventHeadline(event) || event.shortName || event.name}
              </Text>
              <View style={styles.metaStack}>
                <View style={styles.metaRow}>
                  <AppIcon name="clock" size={14} color={colors.textMuted} />
                  <Text
                    style={[
                      typography.caption,
                      typography.tabular,
                      { color: colors.textSecondary, flexShrink: 1 },
                    ]}
                  >
                    {event.dateIso
                      ? `${formatEventDate(event.dateIso, formatLocale, event.eventTimeZone)} · ${formatEventTime(event.dateIso, formatLocale, event.eventTimeZone)}${event.eventTimeZone ? '' : ` (${t.common.localTime})`}`
                      : t.common.timeUnknown}
                  </Text>
                </View>

                <View style={styles.metaRow}>
                  <AppIcon name="location" size={14} color={colors.textMuted} />
                  <Text style={[typography.caption, { color: colors.textSecondary, flexShrink: 1 }]}>
                    {[event.venue, event.city, localizeRegion(event.countryCode, event.countryName, locale)].filter(Boolean).join(', ') || '—'}
                  </Text>
                </View>
              </View>
              <FollowEvent key={event.id} event={event} />
            </View>

            {mainFight && mainRed && mainBlue ? (
              <View style={styles.section}>
                <SectionHeading title={t.events.mainEventSection} />
                <EventMainBoutCard
                  fight={mainFight}
                  redFighter={mainRed}
                  blueFighter={mainBlue}
                  onPress={() =>
                    router.push({
                      pathname: '/fight/[id]',
                      params: { id: mainFight.id, eventId: event.id },
                    })
                  }
                />
              </View>
            ) : null}

            {event.cardAvailable === false || !event.fights.length ? (
              <StateNotice icon="events" title={t.common.unavailable} />
            ) : null}

            {SEGMENTS.map((segment) => {
              const bouts = event.fights
                .filter(
                  (f) => f.segment === segment && f.id !== mainFight?.id
                )
                .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));

              if (bouts.length === 0) return null;

              const timeIso = segmentTime(segment);
              const section = segment ? t.events.segments[segment] : t.common.viewCard;
              const time = timeIso && formatEventTime(timeIso, formatLocale, event.eventTimeZone);

              return (
                <View key={segment} style={styles.section}>
                  <SectionHeading title={section} action={time ? (
                    <Text style={[editorial.label, { color: colors.textMuted }]}>{time}</Text>
                  ) : undefined} />
                  <GroupedSection>
                    {bouts.map((fight, index) => {
                      const red = fighters[fight.redFighterId];
                      const blue = fighters[fight.blueFighterId];
                      if (!red || !blue) return null;
                      return (
                        <FightCardRow
                          key={fight.id}
                          fight={fight}
                          first={index === 0}
                          redFighter={red}
                          blueFighter={blue}
                          onPress={() =>
                            router.push({
                              pathname: '/fight/[id]',
                              params: { id: fight.id, eventId: event.id },
                            })
                          }
                        />
                      );
                    })}
                  </GroupedSection>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingTop: 8, gap: 18 },
  heroHeader: { gap: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.card, borderCurve: 'continuous', padding: 14 },
  status: { paddingVertical: 3, paddingHorizontal: 7, borderRadius: radii.sm, overflow: 'hidden' },
  eventTitle: { fontSize: 28, lineHeight: 34 },
  statusStrip: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 5 },
  promotion: { flexShrink: 1, alignSelf: 'center' },
  metaStack: { gap: 6, marginTop: 3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  section: { gap: 7 },
});
