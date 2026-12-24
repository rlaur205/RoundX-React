import { TabList, Tabs, TabSlot, TabTrigger, useTabTrigger } from 'expo-router/ui';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/ui/AppIcon';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useSettings } from '@/hooks/useSettings';
import { rafLabels } from '@/i18n/raf';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';
import { androidDock } from './dock-metrics';

const routes = [
  { name: 'index', href: '/', icon: 'home', label: 'home' },
  { name: 'events', href: '/events', icon: 'events', label: 'events' },
  { name: 'rankings', href: '/rankings', icon: 'podium', label: 'rankings' },
  { name: 'fighters', href: '/fighters', icon: 'fighters', label: 'fighters' },
  { name: 'settings', href: '/settings', icon: 'sliders', label: 'settings' },
] as const;

const selectionCurve = cubicBezier(0.23, 1, 0.32, 1);

function FloatingDock() {
  const { colors, isDark } = useTheme();
  const { direction, t, locale } = useI18n();
  const { settings } = useSettings();
  const labels = settings.organization === 'raf' ? { ...t.tabs, rankings: rafLabels(locale).champions, fighters: rafLabels(locale).athletes } : t.tabs;
  const { bottom } = useSafeAreaInsets();
  const reducedMotion = useMotionPreference();
  const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
  const [trackWidth, setTrackWidth] = useState(0);
  const triggers = [
    useTabTrigger({ name: 'index' }).triggerProps,
    useTabTrigger({ name: 'events' }).triggerProps,
    useTabTrigger({ name: 'rankings' }).triggerProps,
    useTabTrigger({ name: 'fighters' }).triggerProps,
    useTabTrigger({ name: 'settings' }).triggerProps,
  ];
  const selectedIndex = Math.max(0, triggers.findIndex((trigger) => trigger.isFocused));
  const slotWidth = trackWidth / routes.length;
  const indicatorWidth = Math.min(53, Math.max(0, slotWidth - 6));
  const x = selectedIndex * slotWidth + (slotWidth - indicatorWidth) / 2;

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboardVisible) return null;

  return (
    <View pointerEvents="box-none" style={[styles.overlay, { bottom: bottom + androidDock.offset }]}>
      <View accessibilityRole="tablist" style={[styles.dock, {
        backgroundColor: isDark ? '#1D1D1FF5' : '#FFFFFFF7',
        borderColor: isDark ? '#414145' : colors.tabBarBorder,
        boxShadow: isDark ? '0px 6px 19px -5px #000000AA' : '0px 6px 20px -7px #14141755',
      }]}>
        <View style={styles.track} onLayout={({ nativeEvent: { layout } }) => setTrackWidth(layout.width)}>
          {indicatorWidth > 0 ? (
            <Animated.View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={[styles.indicator, {
              width: indicatorWidth,
              backgroundColor: colors.accentSubtle,
              transform: [{ translateX: direction === 'rtl' ? -x : x }],
              transitionProperty: 'transform',
              transitionDuration: reducedMotion ? 0 : 135,
              transitionTimingFunction: selectionCurve,
            }]}>
              <View style={[styles.marker, { backgroundColor: colors.accent }]} />
            </Animated.View>
          ) : null}
          {routes.map((route, index) => {
            const trigger = triggers[index];
            return (
              <Pressable key={route.name} accessibilityRole="tab" accessibilityLabel={labels[route.label]}
                accessibilityState={{ selected: trigger.isFocused }}
                android_ripple={{ color: colors.surfacePressed }}
                onPress={(event) => {
                  if (!trigger.isFocused) haptics.tabSelection();
                  trigger.onPress?.(event);
                }} onLongPress={trigger.onLongPress} style={styles.button}>
                <AppIcon name={route.icon} size={23} color={trigger.isFocused ? colors.accent : colors.tabBarInactive} />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export function AppTabs() {
  const { colors } = useTheme();
  const { direction } = useI18n();
  const { top } = useSafeAreaInsets();
  return (
    <Tabs style={[styles.root, { backgroundColor: colors.background, paddingTop: top, direction }]}>
      <TabSlot style={styles.root} />
      <TabList style={styles.registration}>
        {routes.map((route) => <TabTrigger key={route.name} name={route.name} href={route.href} />)}
      </TabList>
      <FloatingDock />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  registration: { display: 'none' },
  overlay: {
    position: 'absolute', left: androidDock.sideMargin, right: androidDock.sideMargin, alignItems: 'center',
  },
  dock: {
    width: '100%', maxWidth: androidDock.maxWidth, height: androidDock.height, padding: 5,
    borderRadius: radii.pill, borderWidth: StyleSheet.hairlineWidth,
  },
  track: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  button: {
    flex: 1, alignSelf: 'stretch', minHeight: 48, alignItems: 'center', justifyContent: 'center',
    borderRadius: radii.pill, overflow: 'hidden',
  },
  indicator: {
    position: 'absolute', top: 0, bottom: 0, start: 0, borderRadius: radii.pill,
    alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4,
  },
  marker: { width: 10, height: 2, borderRadius: 1 },
});
