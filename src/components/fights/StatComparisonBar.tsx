import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';

interface StatComparisonBarProps {
  label: string;
  redValue: number | null;
  blueValue: number | null;
  redDisplay: string;
  blueDisplay: string;
  redSub?: string;
  blueSub?: string;
}

export const StatComparisonBar = React.memo(function StatComparisonBar({
  label,
  redValue,
  blueValue,
  redDisplay,
  blueDisplay,
  redSub,
  blueSub,
}: StatComparisonBarProps) {
  const { colors } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);

  const total = redValue !== null && blueValue !== null ? redValue + blueValue : null;
  const redRatio = total && redValue !== null ? redValue / total : 0;
  const blueRatio = total && blueValue !== null ? blueValue / total : 0;
  const hasRed = redRatio > 0;
  const hasBlue = blueRatio > 0;

  const animatedRedRatio = useSharedValue(redRatio);
  const animatedBlueRatio = useSharedValue(blueRatio);
  const animatedRedOpacity = useSharedValue(hasRed ? 1 : 0);
  const animatedBlueOpacity = useSharedValue(hasBlue ? 1 : 0);

  useEffect(() => {
    const config = { duration: 380, easing: Easing.out(Easing.cubic) };
    animatedRedRatio.set(withTiming(redRatio, config));
    animatedBlueRatio.set(withTiming(blueRatio, config));
    animatedRedOpacity.set(
      withTiming(hasRed ? 1 : 0, { duration: hasRed ? 150 : 200 })
    );
    animatedBlueOpacity.set(
      withTiming(hasBlue ? 1 : 0, { duration: hasBlue ? 150 : 200 })
    );
  }, [
    redRatio,
    blueRatio,
    hasRed,
    hasBlue,
    animatedRedRatio,
    animatedBlueRatio,
    animatedRedOpacity,
    animatedBlueOpacity,
  ]);

  const redLead = redValue !== null && blueValue !== null && redValue > blueValue;
  const blueLead = redValue !== null && blueValue !== null && blueValue > redValue;
  const halfGap = hasRed && hasBlue ? 1 : 0;

  const redFillStyle = useAnimatedStyle(() => {
    const ratio = animatedRedRatio.get();
    const translate = -(1 - ratio) * trackWidth - halfGap;
    return {
      opacity: animatedRedOpacity.get(),
      transform: [{ translateX: translate }],
    };
  }, [trackWidth, halfGap]);

  const blueFillStyle = useAnimatedStyle(() => {
    const ratio = animatedBlueRatio.get();
    const translate = (1 - ratio) * trackWidth + halfGap;
    return {
      opacity: animatedBlueOpacity.get(),
      transform: [{ translateX: translate }],
    };
  }, [trackWidth, halfGap]);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.valueBoxLeft}>
          <Text
            style={[
              styles.statNumber,
              { color: redLead ? colors.redCorner : colors.textPrimary },
            ]}
          >
            {redDisplay}
          </Text>
        </View>

        <Text
          style={[
            styles.statLabel,
            { color: colors.textSecondary },
          ]}
          numberOfLines={2}
        >
          {label}
        </Text>

        <View style={styles.valueBoxRight}>
          <Text
            style={[
              styles.statNumber,
              { color: blueLead ? colors.blueCorner : colors.textPrimary },
            ]}
          >
            {blueDisplay}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.track,
          { backgroundColor: colors.surfaceElevated },
        ]}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      >
        <Animated.View
          style={[
            styles.fillLeft,
            {
              width: trackWidth,
              backgroundColor: colors.redCorner,
            },
            redFillStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.fillRight,
            {
              width: trackWidth,
              backgroundColor: colors.blueCorner,
            },
            blueFillStyle,
          ]}
        />
      </View>

      {redSub || blueSub ? (
        <View style={styles.subRow}>
          <Text
            style={[
              styles.subText,
              typography.tabular,
              { color: colors.textSecondary },
            ]}
            numberOfLines={2}
          >
            {redSub ?? ''}
          </Text>
          <Text
            style={[
              styles.subText,
              typography.tabular,
              { color: colors.textSecondary, textAlign: 'right' },
            ]}
            numberOfLines={2}
          >
            {blueSub ?? ''}
          </Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs + 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  valueBoxLeft: {
    minWidth: 48,
    alignItems: 'flex-start',
  },
  valueBoxRight: {
    minWidth: 48,
    alignItems: 'flex-end',
  },
  statNumber: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 21,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 13,
    lineHeight: 17,
    textAlign: 'center',
    flex: 1,
    flexShrink: 1,
  },
  track: {
    height: 7,
    borderRadius: radii.pill,
    overflow: 'hidden',
    position: 'relative',
  },
  fillLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  fillRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  subText: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
    flexShrink: 1,
  },
});
