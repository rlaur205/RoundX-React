import { router } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EventCard } from '@/components/events/EventCard';
import { EventsSegmentControl } from '@/components/events/EventsSegmentControl';
import { FeaturedEventCard } from '@/components/events/FeaturedEventCard';
import { useTabBarInset } from '@/components/navigation/useTabBarInset';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { SectionHeader } from '@/components/ui/ScreenHeader';
import {
  DemoFooter,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { useEventsList } from '@/hooks/useMmaData';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { spacing, typography } from '@/theme/tokens';
import type { MmaEvent } from '@/types/mma';
import { formatMonthYear, getMonthKey } from '@/utils/formatters';

interface MonthGroup {
  key: string;
  label: string;
  events: MmaEvent[];
}

export default function EventsScreen() {
  const insets = useSafeAreaInsets();
  const tabInset = useTabBarInset();
  const { colors } = useTheme();
  const { locale, t } = useI18n();
  const [segmentIndex, setSegmentIndex] = useState(0);
  const filter = segmentIndex === 0 ? 'upcoming' : 'past';
  const { data, fighters, loading, error, refresh } = useEventsList(filter);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const eventsList = useMemo(() => data ?? [], [data]);

  const featuredEvent =
    segmentIndex === 0 && eventsList.length > 0 ? eventsList[0] : null;
  const remainingEvents = useMemo(
    () => (featuredEvent ? eventsList.slice(1) : eventsList),
    [featuredEvent, eventsList]
  );

  const monthGroups = useMemo<MonthGroup[]>(() => {
    const groups: MonthGroup[] = [];
    const byKey = new Map<string, MonthGroup>();

    for (const event of remainingEvents) {
      const key = getMonthKey(event.dateIso);
      let group = byKey.get(key);
      if (!group) {
        group = {
          key,
          label: formatMonthYear(event.dateIso, locale),
          events: [],
        };
        byKey.set(key, group);
        groups.push(group);
      }
      group.events.push(event);
    }

    return groups;
  }, [remainingEvents, locale]);

  const featuredMainFight = featuredEvent
    ? featuredEvent.fights.find((f) => f.isMainEvent) ?? featuredEvent.fights[0]
    : undefined;
  const featuredRed = featuredMainFight
    ? fighters[featuredMainFight.redFighterId]
    : undefined;
  const featuredBlue = featuredMainFight
    ? fighters[featuredMainFight.blueFighterId]
    : undefined;

  const countLabel =
    eventsList.length === 1
      ? `1 ${t.events.eventSingular}`
      : `${eventsList.length} ${t.events.eventPlural}`;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.headerArea,
          { paddingTop: Math.max(insets.top, 16) + spacing.md },
        ]}
      >
        <View style={styles.headerTop}>
          <View style={styles.titleBlock}>
            <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
              {t.events.title}
            </Text>
            {eventsList.length > 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {countLabel}
              </Text>
            ) : null}
          </View>
        </View>

        <EventsSegmentControl
          values={[t.events.upcoming, t.events.past]}
          selectedIndex={segmentIndex}
          onChangeIndex={setSegmentIndex}
          accessibilityLabel={t.events.title}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: tabInset },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {loading && !data ? (
          <LoadingSkeletonList count={4} />
        ) : error ? (
          <ErrorStateView onRetry={refresh} />
        ) : eventsList.length === 0 ? (
          <StateNotice icon="events" title={t.events.noEvents} />
        ) : (
          <>
            {featuredEvent ? (
              <View style={styles.section}>
                <SectionHeader
                  title={
                    featuredEvent.status === 'live'
                      ? t.events.liveSpotlight
                      : t.events.nextSpotlight
                  }
                />
                <FeaturedEventCard
                  event={featuredEvent}
                  mainFight={featuredMainFight}
                  redFighter={featuredRed}
                  blueFighter={featuredBlue}
                  onPress={() =>
                    router.push({
                      pathname: '/event/[id]',
                      params: { id: featuredEvent.id },
                    })
                  }
                />
              </View>
            ) : null}

            {monthGroups.map((group) => (
              <View key={group.key} style={styles.section}>
                <SectionHeader title={group.label} />
                <GroupedSection>
                  {group.events.map((item, idx) => (
                    <EventCard
                      key={item.id}
                      event={item}
                      fighters={fighters}
                      showDivider={idx < group.events.length - 1}
                      onPress={() =>
                        router.push({
                          pathname: '/event/[id]',
                          params: { id: item.id },
                        })
                      }
                    />
                  ))}
                </GroupedSection>
              </View>
            ))}

            <DemoFooter />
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
  scroll: {
    flex: 1,
  },
  headerArea: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  titleBlock: {
    flex: 1,
    flexShrink: 1,
    gap: 2,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.md,
  },
});
