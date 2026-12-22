import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeaturedEventCard } from '@/components/events/FeaturedEventCard';
import { FightCardRow } from '@/components/fights/FightCardRow';
import { LiveHeroCard } from '@/components/fights/LiveHeroCard';
import { useTabBarInset } from '@/components/navigation/useTabBarInset';
import { Card } from '@/components/ui/Card';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { SectionHeader } from '@/components/ui/ScreenHeader';
import {
  DemoFooter,
  DataNotice,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { useCountdown } from '@/hooks/useCountdown';
import { useHomeSnapshot } from '@/hooks/useMmaData';
import { useSettings } from '@/hooks/useSettings';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, spacing, typography } from '@/theme/tokens';
import {
  formatEventDate,
  formatEventTime,
  formatFighterFullName,
} from '@/utils/formatters';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const tabInset = useTabBarInset();
  const { colors } = useTheme();
  const { locale, t } = useI18n();
  const { settings } = useSettings();
  const { data, fighters, loading, error, status, refresh, liveUnavailable } = useHomeSnapshot();
  const [refreshing, setRefreshing] = useState(false);

  const countdown = useCountdown(
    data?.nextCountdownEvent?.dateIso,
    settings.dataSaver
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const featuredEvent = data?.featuredEvent ?? null;
  const featuredMainFight =
    featuredEvent?.fights.find((f) => f.isMainEvent);
  const featuredRed = featuredMainFight
    ? fighters[featuredMainFight.redFighterId]
    : undefined;
  const featuredBlue = featuredMainFight
    ? fighters[featuredMainFight.blueFighterId]
    : undefined;

  const nextEvent = data?.nextCountdownEvent ?? null;
  const nextMainFight =
    nextEvent?.fights.find((f) => f.isMainEvent);
  const nextRed = nextMainFight ? fighters[nextMainFight.redFighterId] : undefined;
  const nextBlue = nextMainFight ? fighters[nextMainFight.blueFighterId] : undefined;

  const otherLiveFights = useMemo(
    () =>
      (data?.liveFights ?? []).filter(
        (fight) => fight.id !== featuredMainFight?.id
      ),
    [data?.liveFights, featuredMainFight?.id]
  );
  const recentResults = useMemo(
    () =>
      (data?.recentResults ?? []).filter(
        (fight) => fight.id !== featuredMainFight?.id
      ),
    [data?.recentResults, featuredMainFight?.id]
  );
  const todayFormatted = formatEventDate(new Date().toISOString(), locale);

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: Math.max(insets.top, 16) + spacing.md,
          paddingBottom: tabInset,
        },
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
      <View style={styles.brandHeader}>
        <View style={styles.brandTitleBlock}>
          <View style={styles.brandWordmark}>
            <Text style={[styles.brandPrimary, { color: colors.textPrimary }]}>
              ROUND
            </Text>
            <Text style={[styles.brandAccent, { color: colors.accent }]}>
              X
            </Text>
          </View>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {todayFormatted}
          </Text>
        </View>
      </View>

      <DataNotice status={status} />
        {loading && !data ? (
        <LoadingSkeletonList count={4} />
      ) : error ? (
        <ErrorStateView onRetry={refresh} issue={error} />
      ) : (
        <>
          {featuredEvent && featuredMainFight && featuredRed && featuredBlue ? (
            <LiveHeroCard
              event={featuredEvent}
              mainFight={featuredMainFight}
              redFighter={featuredRed}
              blueFighter={featuredBlue}
              onPressFight={() =>
                router.push({
                  pathname: '/fight/[id]',
                  params: { id: featuredMainFight.id },
                })
              }
              onPressEvent={() =>
                router.push({
                  pathname: '/event/[id]',
                  params: { id: featuredEvent.id },
                })
              }
            />
          ) : featuredEvent ? (
            <FeaturedEventCard
              event={featuredEvent}
              onPress={() => router.push({ pathname: '/event/[id]', params: { id: featuredEvent.id } })}
            />
          ) : null}

          {liveUnavailable ? (
            <Text style={[typography.caption, { color: colors.textSecondary }]}>{t.common.liveUnavailable}</Text>
          ) : null}
          {!featuredEvent && !nextEvent && !recentResults.length && !otherLiveFights.length ? (
            <StateNotice icon="events" title={t.events.noEvents} />
          ) : null}

          {nextEvent && !countdown.isExpired ? (
            <View style={styles.section}>
              <SectionHeader
                title={t.home.nextEventCountdown}
                actionLabel={t.common.viewCard}
                onAction={() =>
                  router.push({
                    pathname: '/event/[id]',
                    params: { id: nextEvent.id },
                  })
                }
              />
              <Card
                onPress={() =>
                  router.push({
                    pathname: '/event/[id]',
                    params: { id: nextEvent.id },
                  })
                }
              >
                <View style={styles.nextTopRow}>
                  <View style={styles.nextInfo}>
                    <Text style={[styles.nextEventCode, { color: colors.textPrimary }]}>
                      {nextEvent.shortName}
                    </Text>
                    <Text
                      style={[typography.caption, { color: colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {formatEventDate(nextEvent.dateIso, locale, nextEvent.eventTimeZone)} ·{' '}
                      {formatEventTime(nextEvent.dateIso, locale, nextEvent.eventTimeZone)}
                    </Text>
                  </View>

                  <View style={styles.countdownDigits}>
                    {[
                      { value: countdown.days, label: 'D' },
                      { value: countdown.hours, label: 'H' },
                      { value: countdown.minutes, label: 'M' },
                      { value: countdown.seconds, label: 'S' },
                    ].map((unit, idx) => (
                      <React.Fragment key={unit.label}>
                        {idx > 0 ? (
                          <Text style={[styles.colon, { color: colors.textMuted }]}>
                            :
                          </Text>
                        ) : null}
                        <View style={styles.digitGroup}>
                          <Text style={[styles.digitVal, { color: colors.textPrimary }]}>
                            {String(unit.value).padStart(2, '0')}
                          </Text>
                          <Text style={[typography.micro, { color: colors.textMuted }]}>
                            {unit.label}
                          </Text>
                        </View>
                      </React.Fragment>
                    ))}
                  </View>
                </View>

                {nextRed && nextBlue ? (
                  <View
                    style={[
                      styles.nextHeadliner,
                      { borderTopColor: colors.separator },
                    ]}
                  >
                    <Text
                      style={[typography.fighterName, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {formatFighterFullName(nextRed)} {t.common.vs.toLowerCase()}{' '}
                      {formatFighterFullName(nextBlue)}
                    </Text>
                  </View>
                ) : null}
              </Card>
            </View>
          ) : null}

          {otherLiveFights.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader title={t.common.liveDelayed} />
              <GroupedSection>
                {otherLiveFights.map((fight, idx) => {
                  const red = fighters[fight.redFighterId];
                  const blue = fighters[fight.blueFighterId];
                  if (!red || !blue) return null;
                  return (
                    <FightCardRow
                      key={fight.id}
                      fight={fight}
                      redFighter={red}
                      blueFighter={blue}
                      showDivider={idx < otherLiveFights.length - 1}
                      onPress={() =>
                        router.push({
                          pathname: '/fight/[id]',
                          params: { id: fight.id },
                        })
                      }
                    />
                  );
                })}
              </GroupedSection>
            </View>
          ) : null}

          {recentResults.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title={t.home.recentResults}
                actionLabel={t.common.seeAll}
                onAction={() => router.push('/(tabs)/events')}
              />
              <GroupedSection>
                {recentResults.map((fight, idx) => {
                  const red = fighters[fight.redFighterId];
                  const blue = fighters[fight.blueFighterId];
                  if (!red || !blue) return null;
                  return (
                    <FightCardRow
                      key={fight.id}
                      fight={fight}
                      redFighter={red}
                      blueFighter={blue}
                      showDivider={idx < recentResults.length - 1}
                      onPress={() =>
                        router.push({
                          pathname: '/fight/[id]',
                          params: { id: fight.id },
                        })
                      }
                    />
                  );
                })}
              </GroupedSection>
            </View>
          ) : null}

          <DemoFooter />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xl,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  brandTitleBlock: {
    flex: 1,
    flexShrink: 1,
    gap: 2,
  },
  brandWordmark: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 1,
  },
  brandPrimary: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 25,
    lineHeight: 29,
    letterSpacing: -0.6,
  },
  brandAccent: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 27,
    lineHeight: 29,
    letterSpacing: 0.4,
  },
  section: {
    gap: spacing.md,
  },
  nextTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  nextInfo: {
    flex: 1,
    gap: 2,
  },
  nextEventCode: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 20,
    lineHeight: 22,
    letterSpacing: 0.3,
  },
  countdownDigits: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  digitGroup: {
    alignItems: 'center',
    minWidth: 26,
  },
  digitVal: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 22,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  colon: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 18,
    lineHeight: 22,
  },
  nextHeadliner: {
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
