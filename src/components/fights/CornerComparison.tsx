import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useI18n } from '@/i18n/I18nContext';
import { homeMotion } from '@/theme/home';

interface Props {
  red: number | null;
  blue: number | null;
  redInk: string;
  blueInk: string;
  track: string;
  reduced: boolean;
  compact?: boolean;
}

export const CornerComparison = memo(function CornerComparison({ red, blue, redInk, blueInk, track, reduced, compact }: Props) {
  const { direction } = useI18n();
  const hasValues = red !== null && blue !== null && red >= 0 && blue >= 0 && red + blue > 0;
  const share = hasValues ? red / (red + blue) : 0;
  const progress = useSharedValue(share);

  useEffect(() => {
    progress.set(reduced || !hasValues ? share : withTiming(share, homeMotion.refresh));
  }, [hasValues, progress, reduced, share]);

  const fill = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.get() }],
  }));
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={[styles.track, compact && styles.compact, { backgroundColor: hasValues ? blueInk : track }]}>
      {hasValues ? (
        <Animated.View style={[styles.red, {
          backgroundColor: redInk,
          transformOrigin: direction === 'rtl' ? 'right center' : 'left center',
          borderEndColor: track, borderEndWidth: red > 0 && blue > 0 ? 4 : 0,
        }, fill]} />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  track: { height: 5, borderRadius: 4, overflow: 'hidden' },
  compact: { height: 4 },
  red: { ...StyleSheet.absoluteFill },
});
