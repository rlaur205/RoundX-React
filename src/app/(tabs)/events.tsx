import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { OrganizationContent, useOrganizationReady } from '@/components/navigation/OrganizationSelector';
import { RafEventsScreen } from '@/components/raf/RafTabs';
import { EventCard } from '@/components/events/EventCard';
import { FeaturedEventCard } from '@/components/events/FeaturedEventCard';
import { EditorialSearch, EditorialTabs, PageHeading, SectionHeading, editorialStyles } from '@/components/ui/Editorial';
import { tabContentInsetAdjustment, useTabContentBottomSpacing } from '@/components/navigation/tab-content';
import {
  DemoFooter,
  DataNotice,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { useEventsList, useHistoricalEventSearch } from '@/hooks/useMmaData';
import { formatCount } from '@/i18n/counts';
import { useI18n } from '@/i18n/I18nContext';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { useTheme } from '@/theme/ThemeContext';
import { typography } from '@/theme/tokens';
import type { MmaEvent } from '@/types/mma';
import { formatMonthYear, getMonthKey } from '@/utils/formatters';

interface MonthGroup {
  key: string;
  label: string;
  events: MmaEvent[];
}

export default function EventsScreen() {
  return <OrganizationContent scope="events" ufc={<UfcEventsScreen />} raf={<RafEventsScreen />} />;
}

function UfcEventsScreen() {
  const bottomSpacing = useTabContentBottomSpacing();
  const { colors } = useTheme();
  const { locale, formatLocale, t } = useI18n();
  const { results } = useLocalSearchParams<{ results?: string }>();
  const [selection, setSelection] = useState({ request: results, index: results ? 1 : 0 });
  const segmentIndex = selection.request === results ? selection.index : results ? 1 : 0;
  const setSegmentIndex = (index: number) => setSelection({ request: results, index });
  const [term, setTerm] = useState('');
  const search = useHistoricalEventSearch(segmentIndex === 1 ? term : '');
  const filter = segmentIndex === 0 ? 'upcoming' : 'past';
  const { data, fighters, loading, error, status, refresh } = useEventsList(filter);
  const [refreshing, setRefreshing] = useState(false);
  useOrganizationReady(!loading);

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
          label: event.dateIso ? formatMonthYear(event.dateIso, formatLocale, event.eventTimeZone) : t.common.timeUnknown,
          events: [],
        };
        byKey.set(key, group);
        groups.push(group);
      }
      group.events.push(event);
    }

    return groups;
  }, [remainingEvents, formatLocale, t.common.timeUnknown]);

  const featuredMainFight = featuredEvent
    ? featuredEvent.fights.find((f) => f.isMainEvent)
    : undefined;
  const featuredRed = featuredMainFight
    ? fighters[featuredMainFight.redFighterId]
    : undefined;
  const featuredBlue = featuredMainFight
    ? fighters[featuredMainFight.blueFighterId]
    : undefined;

  const countLabel = formatCount(eventsList.length, 'events', locale, formatLocale, t);

  const openEvent = (id: string) => router.push({ pathname: '/event/[id]', params: { id } });

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentInsetAdjustmentBehavior={tabContentInsetAdjustment}
      contentContainerStyle={[editorialStyles.page, styles.page, { paddingTop: 16, paddingBottom: bottomSpacing }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh}
        tintColor={colors.accent} colors={[colors.accent]} />}>
      <PageHeading title={t.events.title} meta={eventsList.length > 0 ? countLabel : undefined} />
      <EditorialTabs label={t.events.title} selected={segmentIndex} onSelect={setSegmentIndex}
        options={[{ id: 0, label: t.events.upcoming }, { id: 1, label: t.events.past }]} />
      {segmentIndex === 1 ? (
        <EditorialSearch placeholder={t.events.historicalSearch} clearLabel={t.events.clearSearch}
          value={term} onChangeText={setTerm} autoCorrect={false} maxLength={60} />
      ) : null}
      {search.hasQuery ? (
        <View style={styles.block}>
          <SectionHeading title={t.events.historicalResults} />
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
              {search.data.map((item, index) => (
                <EventCard key={item.id} event={item} fighters={search.fighters}
                  first={index === 0} onPress={() => openEvent(item.id)} />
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
            <View style={styles.block}>
              <SectionHeading title={featuredEvent.status === 'live' ? t.events.liveSpotlight : t.events.nextSpotlight} />
              <FeaturedEventCard event={featuredEvent} redFighter={featuredRed} blueFighter={featuredBlue}
                onPress={() => openEvent(featuredEvent.id)} />
            </View>
          ) : null}
          {monthGroups.map((group) => (
            <View key={group.key} style={styles.block}>
              <SectionHeading title={group.label} />
              <GroupedSection>
                {group.events.map((item, index) => (
                  <EventCard key={item.id} event={item} fighters={fighters}
                    schedule={segmentIndex === 0} first={index === 0} onPress={() => openEvent(item.id)} />
                ))}
              </GroupedSection>
            </View>
          ))}
          <DemoFooter />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { gap: 15 },
  block: { gap: 7 },
});
