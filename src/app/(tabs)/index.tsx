import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { RafHomeScreen } from '@/components/raf/RafTabs';
import { OrganizationContent, OrganizationSelector, useOrganizationReady } from '@/components/navigation/OrganizationSelector';
import { setFightPortraitPreview } from '@/components/fights/fight-portrait-preview';
import { HomeFeature } from '@/components/home/HomeFeature';
import { FollowingEvent, RecentResults, ScheduleEvent } from '@/components/home/HomeProgramme';
import { tabContentInsetAdjustment, useTabContentBottomSpacing } from '@/components/navigation/tab-content';
import { AppIcon } from '@/components/ui/AppIcon';
import { editorialStyles, SectionHeading, Wordmark } from '@/components/ui/Editorial';
import { DataNotice, DemoFooter, ErrorStateView, LoadingSkeletonList, StateNotice } from '@/components/ui/StateView';
import { useHomeSnapshot } from '@/hooks/useMmaData';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { homeColors } from '@/theme/home';
import { editorial, typography } from '@/theme/tokens';
import type { Fight } from '@/types/mma';
import { formatDigits, formatEventDate } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const noFights: Fight[] = [];

export default function HomeScreen() {
  return <OrganizationContent scope="home" ufc={<UfcHomeScreen />} raf={<RafHomeScreen />} />;
}

function UfcHomeScreen() {
  const bottomSpacing = useTabContentBottomSpacing();
  const { colors, scheme } = useTheme();
  const palette = homeColors[scheme];
  const { t, formatLocale } = useI18n();
  const { data, fighters, loading, error, status, refresh, liveUnavailable } = useHomeSnapshot();
  const reduced = useMotionPreference();
  useOrganizationReady(!loading);
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  const featured = data?.featuredEvent ?? null;
  const next = data?.nextCountdownEvent ?? null;
  const primaryEvent = featured?.status === 'live' || !next || featured?.status === 'upcoming' ? featured ?? next : next;
  const primaryFight = primaryEvent?.fights.find((fight) => fight.isMainEvent && fight.status === 'live')
    ?? primaryEvent?.fights.find((fight) => fight.status === 'live')
    ?? primaryEvent?.fights.find((fight) => fight.isMainEvent);
  const red = primaryFight && fighters[primaryFight.redFighterId];
  const blue = primaryFight && fighters[primaryFight.blueFighterId];
  const live = primaryFight?.status === 'live';
  const nextEvent = next?.id !== primaryEvent?.id ? next : null;

  const openEvent = useCallback(() => {
    if (primaryEvent) router.navigate({ pathname: '/event/[id]', params: { id: primaryEvent.id } });
  }, [primaryEvent]);
  const openFight = useCallback(() => {
    if (!primaryFight || !primaryEvent) return;
    if (red && blue) setFightPortraitPreview({ fight: primaryFight, title: primaryEvent.shortName, red, blue });
    haptics.light();
    router.navigate({ pathname: '/fight/[id]', params: { id: primaryFight.id, eventId: primaryEvent.id, fromHome: '1' } });
  }, [primaryFight, primaryEvent, red, blue]);

  const recent = data?.recentResults ?? noFights;
  const otherLive = useMemo(() => (data?.liveFights ?? noFights).filter((fight) => fight.id !== primaryFight?.id),
    [data?.liveFights, primaryFight?.id]);


  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentInsetAdjustmentBehavior={tabContentInsetAdjustment}
      contentContainerStyle={[editorialStyles.page, styles.content, { paddingTop: 10, paddingBottom: bottomSpacing }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh}
        tintColor={colors.accent} colors={[colors.accent]} />}>
      <View style={styles.masthead}>
        <Wordmark />
        <Text style={[editorial.label, styles.date, { color: colors.textMuted }]}>{formatEventDate(new Date().toISOString(), formatLocale)}</Text>
        <OrganizationSelector />
      </View>
      <DataNotice status={status} />
      {loading && !data ? <LoadingSkeletonList count={3} /> : null}
      {error ? <ErrorStateView onRetry={refresh} issue={error} /> : null}
      {data ? (
        <>
          {primaryEvent ? (
            <HomeFeature event={primaryEvent} fight={primaryFight} red={red} blue={blue} palette={palette}
              reduced={reduced} onFight={openFight} onEvent={openEvent} />
          ) : null}
          {liveUnavailable ? <Text style={[typography.caption, { color: colors.textSecondary }]}>{t.common.liveUnavailable}</Text> : null}
          {!primaryEvent && !nextEvent && !recent.length && !otherLive.length ? (
            <StateNotice icon="events" title={t.events.noEvents} />
          ) : null}
          {nextEvent ? <ScheduleEvent event={nextEvent} afterFeatured={!live && primaryEvent?.status === 'upcoming'} palette={palette} reduced={reduced} />
            : primaryEvent?.status === 'upcoming' ? <FollowingEvent featuredId={primaryEvent.id} palette={palette} reduced={reduced} /> : null}
          {otherLive.length ? (
            <View>
              <SectionHeading title={t.common.liveDelayed} />
              {otherLive.map((fight) => {
                const red = fighters[fight.redFighterId];
                const blue = fighters[fight.blueFighterId];
                if (!red || !blue) return null;
                return (
                  <Pressable key={fight.id} accessibilityRole="button" style={[styles.liveLink, { borderColor: colors.separator }]}
                    onPress={() => router.navigate({ pathname: '/fight/[id]', params: { id: fight.id, eventId: fight.eventId } })}>
                    <Text style={[typography.fighterName, styles.liveNames, { color: colors.textPrimary }]}>
                      {red.lastName} / {blue.lastName} · {fight.currentRound != null ? formatDigits(`R${fight.currentRound}`, formatLocale) : t.common.live}
                    </Text>
                    <AppIcon name="arrowUpRight" color={colors.accent} />
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          {recent.length ? <RecentResults fights={recent} fighters={fighters} palette={palette} reduced={reduced} /> : null}
          <DemoFooter />
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  masthead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  date: { flexShrink: 1, textAlign: 'right' },
  liveLink: { minHeight: 48, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveNames: { flex: 1 },
});
