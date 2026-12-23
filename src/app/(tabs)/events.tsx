import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EventCard } from '@/components/events/EventCard';
import { EventsSegmentControl } from '@/components/events/EventsSegmentControl';
import { FeaturedEventCard } from '@/components/events/FeaturedEventCard';
import { useTabBarInset } from '@/components/navigation/useTabBarInset';
import { AppIcon } from '@/components/ui/AppIcon';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { SectionHeader } from '@/components/ui/ScreenHeader';
import {
  DemoFooter,
  DataNotice,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { useEventsList, useHistoricalEventSearch } from '@/hooks/useMmaData';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { radii, spacing, typography } from '@/theme/tokens';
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
  const { results } = useLocalSearchParams<{ results?: string }>();
  const [selection, setSelection] = useState({ request: results, index: results ? 1 : 0 });
  const segmentIndex = selection.request === results ? selection.index : results ? 1 : 0;
  const setSegmentIndex = (index: number) => setSelection({ request: results, index });
  const [term, setTerm] = useState('');
  const search = useHistoricalEventSearch(segmentIndex === 1 ? term : '');
  const filter = segmentIndex === 0 ? 'upcoming' : 'past';
  const { data, fighters, loading, error, status, refresh } = useEventsList(filter);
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
      const key = getMonthKey(event.dateIso, event.eventTimeZone);
      let group = byKey.get(key);
      if (!group) {
        group = {
          key,
          label: event.dateIso ? formatMonthYear(event.dateIso, locale, event.eventTimeZone) : t.common.timeUnknown,
          events: [],
        };
        byKey.set(key, group);
        groups.push(group);
      }
      group.events.push(event);
    }

    return groups;
  }, [remainingEvents, locale, t.common.timeUnknown]);

  const featuredMainFight = featuredEvent
    ? featuredEvent.fights.find((f) => f.isMainEvent)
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
        {segmentIndex === 1 ? (
          <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AppIcon name="search" size={16} color={colors.textMuted} />
            <TextInput
              accessibilityLabel={t.events.historicalSearch}
              placeholder={t.events.historicalSearch}
              placeholderTextColor={colors.textMuted}
              autoCorrect={false}
              returnKeyType="search"
              maxLength={60}
              value={term}
              onChangeText={setTerm}
              style={[typography.body, styles.searchInput, { color: colors.textPrimary }]}
            />
            {term ? (
              <Pressable accessibilityRole="button" accessibilityLabel={t.events.clearSearch}
                hitSlop={8} onPress={() => setTerm('')}>
                <AppIcon name="close" size={16} color={colors.textSecondary} />
              </Pressable>
            ) : null}
          </View>
        ) : null}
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
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {search.hasQuery ? (
          <View style={styles.section}>
            <SectionHeader title={t.events.historicalResults} />
            <DataNotice status={search.status} />
            {!search.enabled ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>{t.events.historicalHint}</Text>
            ) : search.loading && !search.data ? (
              <LoadingSkeletonList count={2} />
            ) : search.error ? (
              <ErrorStateView onRetry={search.refresh} issue={search.error} />
            ) : !search.data?.length ? (
              <StateNotice icon="events" title={t.events.historicalEmpty} />
            ) : (
              <GroupedSection>
                {search.data.map((item, idx, results) => (
                  <EventCard key={item.id} event={item} fighters={search.fighters}
                    showDivider={idx < results.length - 1}
                    onPress={() => router.push({ pathname: '/event/[id]', params: { id: item.id } })}
                  />
                ))}
              </GroupedSection>
            )}
          </View>
        ) : null}
        <DataNotice status={status} />
        {loading && !data ? (
          <LoadingSkeletonList count={4} />
        ) : error ? (
          <ErrorStateView onRetry={refresh} issue={error} />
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.control,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 44,
  },
  searchInput: { flex: 1, paddingVertical: spacing.sm },
  section: {
    gap: spacing.md,
  },
});
