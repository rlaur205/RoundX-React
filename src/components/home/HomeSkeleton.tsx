import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useI18n } from '@/i18n/I18nContext';
import { homeMotion, homeShape, type HomeColors } from '@/theme/home';

export function HomeSkeleton({ palette, reduced, animate, exit }: {
  palette: HomeColors;
  reduced: boolean;
  animate: boolean;
  exit?: React.ComponentProps<typeof Animated.View>['exiting'];
}) {
  const { height } = useWindowDimensions();
  const { t } = useI18n();
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.set(!animate || reduced ? 1 : withRepeat(withTiming(0.55, { duration: 830, easing: homeMotion.easeOut }), -1, true));
    return () => cancelAnimation(pulse);
  }, [animate, pulse, reduced]);
  const motion = useAnimatedStyle(() => ({ opacity: pulse.get() }));

  return (
    <Animated.View exiting={exit} accessible accessibilityLabel={t.common.loading} accessibilityState={{ busy: true }}>
      <Animated.View importantForAccessibility="no-hide-descendants" style={motion}>
        <View style={[styles.poster, { height: Math.min(homeShape.portraitHeight, height * 0.33), backgroundColor: palette.plate }]} />
        <View style={[styles.panel, { backgroundColor: palette.panel, borderColor: palette.line }]}>
          <View style={[styles.short, { backgroundColor: palette.plate }]} />
          <View style={[styles.long, { backgroundColor: palette.plate }]} />
          <View style={[styles.long, { backgroundColor: palette.plate }]} />
          <View style={[styles.short, styles.action, { backgroundColor: palette.plate }]} />
        </View>
        <View style={[styles.schedule, { backgroundColor: palette.plate }]} />
      </Animated.View>
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  poster: { marginHorizontal: homeShape.portraitInset, borderRadius: homeShape.portraitRadius },
  panel: {
    minHeight: 199, marginTop: -homeShape.panelOverlap, marginHorizontal: homeShape.panelInset, borderRadius: homeShape.panelRadius,
    borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 7,
  },
  short: { width: '29%', height: 13, borderRadius: 5 },
  long: { width: '63%', height: 24, borderRadius: 6 },
  action: { marginTop: 17, height: 28 },
  schedule: { marginTop: 16, marginHorizontal: homeShape.edge, height: 45, borderRadius: 9 },
});
