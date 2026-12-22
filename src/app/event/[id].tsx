import { router, Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EventMainBoutCard } from '@/components/events/EventMainBoutCard';
import { FightCardRow } from '@/components/fights/FightCardRow';
import { AppIcon } from '@/components/ui/AppIcon';
import { StatusBadge } from '@/components/ui/Badge';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { SectionHeader } from '@/components/ui/ScreenHeader';
import {
  DataNotice,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { useEventDetail } from '@/hooks/useMmaData';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, spacing, typography } from '@/theme/tokens';
import type { CardSegment } from '@/types/mma';
import { formatEventDate, formatEventTime } from '@/utils/formatters';

const SEGMENTS: (CardSegment | null)[] = ['main', 'prelims', 'early_prelims', null];

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { locale, t } = useI18n();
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
          title: '',
        }}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxxl },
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
            <View style={styles.heroHeader}>
              <View style={styles.statusStrip}>
                <View style={styles.promoMeta}>
                  <Text style={[styles.promoTag, { color: colors.accent }]}>
                    {event.promotion}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {event.cardAvailable !== false ? `· ${event.fights.length} ${t.events.boutsCount}` : ''}
                  </Text>
                </View>

                {event.status === 'live' ? (
                  <StatusBadge label={t.common.liveDelayed} variant="live" showDot />
                ) : event.status === 'completed' ? (
                  <StatusBadge label={t.common.final} variant="final" />
                ) : event.status === 'upcoming' ? (
                  <StatusBadge label={t.common.upcoming} variant="upcoming" />
                ) : event.status === 'cancelled' ? (
                  <StatusBadge label={t.common.cancelled} variant="final" />
                ) : null}
              </View>

              <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
                {event.shortName || event.name}
              </Text>

              {(() => {
                const headline = event.shortName || event.name;
                const stripped = event.name.startsWith(headline)
                  ? event.name.slice(headline.length).replace(/^[:\s-]+/, '')
                  : '';
                const subline = stripped || event.subtitle;
                if (!subline || subline === headline) return null;
                return (
                  <Text style={[typography.body, { color: colors.textSecondary }]}>
                    {subline}
                  </Text>
                );
              })()}

              <View style={styles.metaStack}>
                <View style={styles.metaRow}>
                  <AppIcon name="clock" size={14} color={colors.textMuted} />
                  <Text
                    style={[
                      typography.caption,
                      typography.tabular,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {event.dateIso
                      ? `${formatEventDate(event.dateIso, locale, event.eventTimeZone)} · ${formatEventTime(event.dateIso, locale, event.eventTimeZone)}${event.eventTimeZone ? '' : ` (${t.common.localTime})`}`
                      : t.common.timeUnknown}
                  </Text>
                </View>

                <View style={styles.metaRow}>
                  <AppIcon name="location" size={14} color={colors.textMuted} />
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    {[event.venue, event.city, event.countryName ?? event.countryCode].filter(Boolean).join(', ') || '—'}
                  </Text>
                </View>
              </View>
            </View>

            {mainFight && mainRed && mainBlue ? (
              <View style={styles.section}>
                <SectionHeader title={t.events.mainEventSection} />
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
              const label = timeIso ? `${section} · ${formatEventTime(timeIso, locale, event.eventTimeZone)}` : section;

              return (
                <View key={segment} style={styles.section}>
                  <SectionHeader title={label} />
                  <GroupedSection>
                    {bouts.map((fight, idx) => {
                      const red = fighters[fight.redFighterId];
                      const blue = fighters[fight.blueFighterId];
                      if (!red || !blue) return null;
                      return (
                        <FightCardRow
                          key={fight.id}
                          fight={fight}
                          redFighter={red}
                          blueFighter={blue}
                          showDivider={idx < bouts.length - 1}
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
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.xl,
  },
  heroHeader: {
    gap: spacing.sm,
    paddingBottom: spacing.xs,
  },
  statusStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  promoMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  promoTag: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 16,
    lineHeight: 18,
    letterSpacing: 0.6,
  },
  metaStack: {
    marginTop: spacing.xs,
    gap: spacing.xs + 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  section: {
    gap: spacing.md,
  },
});
