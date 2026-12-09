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
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AppIconName } from '@/components/ui/AppIcon';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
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
  { name: 'rankings', href: '/rankings', icon: 'rankings' },
  { name: 'fighters', href: '/fighters', icon: 'fighters' },
  { name: 'settings', href: '/settings', icon: 'settings' },
];

function useHideOnKeyboard(hiddenOffset: number) {
  const offset = useSharedValue(0);

  useEffect(() => {
    const config = { duration: 200, easing: Easing.out(Easing.cubic) };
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
  const { colors } = useTheme();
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
  const targetX =
    tabSlotWidth > 0
      ? activeIndex * tabSlotWidth + (tabSlotWidth - FLOATING_BAR.pillWidth) / 2
      : 0;

  const indicatorX = useSharedValue(0);

  useEffect(() => {
    if (tabSlotWidth <= 0) return;
    if (!hasPositionedRef.current) {
      hasPositionedRef.current = true;
      indicatorX.set(targetX);
      return;
    }
    indicatorX.set(
      withSpring(targetX, {
        damping: 22,
        stiffness: 280,
        mass: 0.65,
      })
    );
  }, [targetX, tabSlotWidth, indicatorX]);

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
        style={[
          styles.bar,
          {
            backgroundColor: colors.tabBarBg,
            borderColor: colors.tabBarBorder,
          },
        ]}
      >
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
              styles.activeCapsule,
              { backgroundColor: colors.surfaceElevated },
              indicatorStyle,
            ]}
          />

          {triggers.map((item) => (
            <FloatingTabButton
              key={item.name}
              icon={item.icon}
              label={item.label}
              isFocused={item.state.isFocused}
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
    width: '100%',
    maxWidth: FLOATING_BAR.maxWidth,
    height: FLOATING_BAR.height,
    paddingHorizontal: FLOATING_BAR.paddingHorizontal,
    paddingVertical: FLOATING_BAR.paddingVertical,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  barInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  activeCapsule: {
    position: 'absolute',
    left: 0,
    width: FLOATING_BAR.pillWidth,
    height: FLOATING_BAR.pillHeight,
    borderRadius: radii.pill,
  },
});
