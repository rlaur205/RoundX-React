import { BlurView } from 'expo-blur';
import { router, useIsFocused } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Platform, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeOut, interpolate, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { setFightPortraitPreview } from '@/components/fights/fight-portrait-preview';
import { HomePressable } from '@/components/home/HomePressable';
import { HomeFeature } from '@/components/home/HomeFeature';
import { FollowingEvent, RecentResults, ScheduleEvent } from '@/components/home/HomeProgramme';
import { HomeSkeleton } from '@/components/home/HomeSkeleton';
import { FLOATING_BAR } from '@/components/navigation/tabBarMetrics';
import { useTabBarInset } from '@/components/navigation/useTabBarInset';
import { DataNotice, DemoFooter, ErrorStateView, StateNotice } from '@/components/ui/StateView';
import { useHomeSnapshot } from '@/hooks/useMmaData';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { homeColors, homeMotion, homeShape, homeType } from '@/theme/home';
import { fontFamilies } from '@/theme/tokens';
import type { Fight } from '@/types/mma';
import { formatEventDate } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const android = Platform.OS === 'android';
const ios = Platform.OS === 'ios';
const Feed = ios ? Animated.ScrollView : ScrollView;
const noFights: Fight[] = [];
const skeletonOut = FadeOut.duration(homeMotion.press.duration).easing(homeMotion.easeOut);

export default function HomeScreen() {
  const { colors, scheme, isDark } = useTheme();
  const palette = homeColors[scheme];
  const { t, locale } = useI18n();
  const { data, fighters, loading, error, status, refresh, liveUnavailable } = useHomeSnapshot();
  const insets = useSafeAreaInsets();
  const tabInset = useTabBarInset();
  const { fontScale } = useWindowDimensions();
  const focused = useIsFocused();
  const reduced = useMotionPreference();

  const [refreshing, setRefreshing] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [blurVisible, setBlurVisible] = useState(false);
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(({ contentOffset }) => {
    const limit = ios && !reduced ? homeShape.portraitHeight : 36;
    const position = Math.max(0, Math.min(contentOffset.y, limit));
    if (scroll.get() !== position) scroll.set(position);
  });
  useAnimatedReaction(
    () => ios && scroll.get() > 6,
    (visible, previous) => {
      if (visible !== previous && (visible || previous)) scheduleOnRN(setBlurVisible, visible);
    },
  );
  const material = useAnimatedStyle(() => ({
    opacity: interpolate(scroll.get(), [4, 36], [0, 1], 'clamp'),
  }));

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
  const drawHeaderBlur = ios && focused && blurVisible;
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

  const recent = useMemo(() => (data?.recentResults ?? noFights).filter((fight) => fight.id !== primaryFight?.id),
    [data?.recentResults, primaryFight?.id]);
  const otherLive = useMemo(() => (data?.liveFights ?? noFights).filter((fight) => fight.id !== primaryFight?.id),
    [data?.liveFights, primaryFight?.id]);

  const topInset = Math.max(insets.top, 12);
  const contentTop = headerHeight || topInset + Math.max(homeShape.headerHeight, 30 * fontScale + 8);
  // NativeTabs already handles the system bar. Android reserves just the floating dock and its breathing room.
  const bottom = android ? Math.max(insets.bottom, 14) + FLOATING_BAR.bottomGap + FLOATING_BAR.height + 12 : tabInset;
  const showSkeleton = loading && !data;
  const date = formatEventDate(new Date().toISOString(), locale);

  return (
    <View style={[styles.screen, { backgroundColor: palette.base }]}>
      <Feed
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[styles.content, { paddingTop: contentTop, paddingBottom: bottom }]}
        onScroll={ios ? onScroll : undefined}
        scrollEventThrottle={ios ? 16 : undefined}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh}
          progressViewOffset={contentTop} tintColor={palette.text} colors={[colors.accent]} />}
        showsVerticalScrollIndicator={false}
      >
        <DataNotice status={status} />
        {showSkeleton ? <HomeSkeleton palette={palette} reduced={reduced} animate={focused} exit={reduced ? undefined : skeletonOut} /> : null}
        {error ? <View style={styles.inset}><ErrorStateView onRetry={refresh} issue={error} /></View> : null}
        {data ? (
          <>
            {primaryEvent ? (
              <HomeFeature event={primaryEvent} fight={primaryFight} red={red} blue={blue} palette={palette}
                reduced={reduced} scroll={ios ? scroll : undefined} onFight={openFight} onEvent={openEvent} />
            ) : null}
            {liveUnavailable ? <Text style={[styles.inset, homeType.meta, { color: palette.secondary }]}>{t.common.liveUnavailable}</Text> : null}
            {!primaryEvent && !nextEvent && !recent.length && !otherLive.length ? (
              <View style={styles.inset}><StateNotice icon="events" title={t.events.noEvents} /></View>
            ) : null}
            {nextEvent || primaryEvent?.status === 'upcoming' ? (
              <View style={styles.programme}>
                {nextEvent ? <ScheduleEvent event={nextEvent} afterFeatured={!live && primaryEvent?.status === 'upcoming'} palette={palette} reduced={reduced} />
                  : primaryEvent ? <FollowingEvent featuredId={primaryEvent.id} palette={palette} reduced={reduced} /> : null}
              </View>
            ) : null}
            {otherLive.length ? (
              <View style={styles.inset}>
                <Text accessibilityRole="header" style={[homeType.heading, { color: palette.text }]}>{t.common.liveDelayed}</Text>
                {otherLive.map((fight) => {
                  const r = fighters[fight.redFighterId];
                  const b = fighters[fight.blueFighterId];
                  return r && b ? (
                    <HomePressable key={fight.id} reduced={reduced} highlight={palette.highlight}
                      contentStyle={[styles.liveLink, { borderColor: palette.line }]}
                      onPress={() => router.navigate({ pathname: '/fight/[id]', params: { id: fight.id, eventId: fight.eventId } })}>
                      <Text style={[homeType.control, { color: palette.text }]}>
                        {r.lastName} · {b.lastName} · {fight.currentRound ? `R${fight.currentRound}` : t.common.live}
                      </Text>
                    </HomePressable>
                  ) : null;
                })}
              </View>
            ) : null}
            {recent.length ? <RecentResults fights={recent} fighters={fighters} palette={palette} reduced={reduced} /> : null}
            <DemoFooter />
          </>
        ) : null}
      </Feed>
      <View pointerEvents="none" style={[styles.header, { paddingTop: topInset, backgroundColor: ios ? 'transparent' : palette.base }]}
        onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}>
        {ios ? (
          <Animated.View style={[StyleSheet.absoluteFill, styles.headerMaterial, material, { borderBottomColor: palette.line }]}>
            {drawHeaderBlur ? <BlurView intensity={34} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} /> : null}
            <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.header }]} />
          </Animated.View>
        ) : null}
        <View style={styles.headerLine}>
          <View style={styles.brand} accessible accessibilityRole="header" accessibilityLabel={t.home.title}>
            <Text style={[styles.wordmark, { color: palette.text }]}>ROUND<Text style={[styles.logoX, { color: colors.accent }]}>X</Text></Text>
          </View>
          <Text style={[homeType.small, styles.date, { color: palette.secondary }]}>{date}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: homeShape.maxWidth, alignSelf: 'center' },
  inset: { marginHorizontal: homeShape.edge, marginTop: 12 },
  liveLink: { minHeight: 48, justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  programme: { marginTop: 12 },
  header: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  headerMaterial: { borderBottomWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  headerLine: {
    width: '100%', maxWidth: homeShape.maxWidth, minHeight: homeShape.headerHeight, paddingHorizontal: homeShape.edge,
    paddingVertical: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10,
  },
  brand: { flexShrink: 1 },
  wordmark: { fontFamily: fontFamilies.sansBold, fontSize: 25, letterSpacing: -0.6 },
  logoX: { fontFamily: fontFamilies.displayBold, fontSize: 27, letterSpacing: 0.4 },
  date: { fontFamily: fontFamilies.sansBold, letterSpacing: 1.05, textTransform: 'uppercase', flexShrink: 1, textAlign: 'right' },
});
