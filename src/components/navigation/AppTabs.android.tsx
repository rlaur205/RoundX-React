import {
  TabList,
  Tabs,
  TabSlot,
  TabTrigger,
  useTabTrigger,
} from 'expo-router/ui';
import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AppIconName } from '@/components/ui/AppIcon';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { homeColors, homeMotion } from '@/theme/home';
import { radii } from '@/theme/tokens';
import { FloatingTabButton } from './FloatingTabButton';
import { FLOATING_BAR } from './tabBarMetrics';

const TAB_ROUTES: {
  name: 'index' | 'events' | 'rankings' | 'fighters' | 'settings';
  href: '/' | '/events' | '/rankings' | '/fighters' | '/settings';
  icon: AppIconName;
}[] = [
  { name: 'index', href: '/', icon: 'home' },
  { name: 'events', href: '/events', icon: 'events' },
  { name: 'rankings', href: '/rankings', icon: 'podium' },
  { name: 'fighters', href: '/fighters', icon: 'fighters' },
  { name: 'settings', href: '/settings', icon: 'sliders' },
];

function useHideOnKeyboard(hiddenOffset: number) {
  const offset = useSharedValue(0);

  useEffect(() => {
    const config = { duration: 200, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System };
    const show = Keyboard.addListener('keyboardDidShow', () =>
      offset.set(withTiming(hiddenOffset, config))
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      offset.set(withTiming(0, config))
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, [offset, hiddenOffset]);

  return useAnimatedStyle(() => ({
    transform: [{ translateY: offset.get() }],
    opacity: 1 - Math.min(1, offset.get() / Math.max(1, hiddenOffset)),
  }));
}

function FloatingTabBar() {
  const { scheme } = useTheme();
  const palette = homeColors[scheme];
  const reducedMotion = useMotionPreference();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [innerWidth, setInnerWidth] = useState(0);
  const hasPositionedRef = useRef(false);

  const indexTab = useTabTrigger({ name: 'index' });
  const eventsTab = useTabTrigger({ name: 'events' });
  const rankingsTab = useTabTrigger({ name: 'rankings' });
  const fightersTab = useTabTrigger({ name: 'fighters' });
  const settingsTab = useTabTrigger({ name: 'settings' });

  const triggers = [
    { ...TAB_ROUTES[0], label: t.tabs.home, state: indexTab.triggerProps },
    { ...TAB_ROUTES[1], label: t.tabs.events, state: eventsTab.triggerProps },
    { ...TAB_ROUTES[2], label: t.tabs.rankings, state: rankingsTab.triggerProps },
    { ...TAB_ROUTES[3], label: t.tabs.fighters, state: fightersTab.triggerProps },
    { ...TAB_ROUTES[4], label: t.tabs.settings, state: settingsTab.triggerProps },
  ];

  const focusedIdx = triggers.findIndex((item) => item.state.isFocused);
  const activeIndex = focusedIdx >= 0 ? focusedIdx : 0;
  const tabSlotWidth = innerWidth > 0 ? innerWidth / triggers.length : 0;
  const selectedWidth = Math.min(FLOATING_BAR.selectedWidth, tabSlotWidth);
  const targetX =
    tabSlotWidth > 0
      ? activeIndex * tabSlotWidth + (tabSlotWidth - selectedWidth) / 2
      : 0;

  const indicatorX = useSharedValue(0);

  useEffect(() => {
    if (tabSlotWidth <= 0) return;
    if (!hasPositionedRef.current || reducedMotion) {
      hasPositionedRef.current = true;
      indicatorX.set(targetX);
      return;
    }
    indicatorX.set(
      withSpring(targetX, homeMotion.dockSpring)
    );
  }, [targetX, tabSlotWidth, indicatorX, reducedMotion]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.get() }],
    opacity: tabSlotWidth > 0 ? 1 : 0,
  }));

  const bottom = Math.max(insets.bottom, 14) + FLOATING_BAR.bottomGap;
  const keyboardSlideStyle = useHideOnKeyboard(bottom + FLOATING_BAR.height + 24);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.dock,
        { bottom, paddingHorizontal: FLOATING_BAR.sideMargin },
        keyboardSlideStyle,
      ]}
    >
      <View
        accessibilityRole="tablist"
        style={[styles.bar, { backgroundColor: palette.dockMaterial, borderColor: palette.glassEdge }]}
      >
        <View pointerEvents="none" style={[styles.rim, { borderTopColor: palette.rim }]} />
        <View
          style={styles.barInner}
          onLayout={(event) => {
            const next = event.nativeEvent.layout.width;
            if (next > 0 && next !== innerWidth) {
              setInnerWidth(next);
            }
          }}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.selected,
              { backgroundColor: palette.selected, width: selectedWidth },
              indicatorStyle,
            ]}
          >
            <View style={[styles.activeIndicator, { backgroundColor: palette.text }]} />
          </Animated.View>

          {triggers.map((item) => (
            <FloatingTabButton
              key={item.name}
              icon={item.icon}
              label={item.label}
              isFocused={item.state.isFocused}
              reducedMotion={reducedMotion}
              onPress={item.state.onPress}
              onLongPress={item.state.onLongPress}
            />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

/**
 * Android: `<TabList>` permanece oculto como hijo directo de `<Tabs>` para que
 * `parseTriggersFromChildren` registre todas las rutas sin usar `asChild` ni `Slot`.
 * La barra flotante visible usa `useTabTrigger` para leer el estado real de navegación.
 */
export function AppTabs() {
  const { colors } = useTheme();

  return (
    <Tabs style={[styles.root, { backgroundColor: colors.background }]}>
      <TabSlot />

      <TabList style={styles.hiddenTabList}>
        {TAB_ROUTES.map((route) => (
          <TabTrigger key={route.name} name={route.name} href={route.href} />
        ))}
      </TabList>

      <FloatingTabBar />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  hiddenTabList: {
    display: 'none',
  },
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bar: {
    width: '100%', maxWidth: FLOATING_BAR.maxWidth,
    height: FLOATING_BAR.height,
    paddingHorizontal: FLOATING_BAR.paddingHorizontal,
    borderRadius: radii.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  rim: { ...StyleSheet.absoluteFill, borderRadius: radii.pill, borderTopWidth: 1 },
  barInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  selected: {
    position: 'absolute', left: 0, height: FLOATING_BAR.selectedHeight, borderRadius: radii.pill,
    alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4,
  },
  activeIndicator: {
    width: FLOATING_BAR.indicatorWidth,
    height: FLOATING_BAR.indicatorHeight,
    borderRadius: radii.pill,
  },
});
