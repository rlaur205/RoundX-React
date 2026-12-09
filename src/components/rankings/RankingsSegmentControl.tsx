import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface RankingsSegmentControlProps {
  values: readonly string[];
  selectedIndex: number;
  onChangeIndex: (index: number) => void;
  accessibilityLabel?: string;
  size?: 'default' | 'compact';
}

export function RankingsSegmentControl({
  values,
  selectedIndex,
  onChangeIndex,
  accessibilityLabel,
  size = 'default',
}: RankingsSegmentControlProps) {
  const { colors, isDark } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const hasMounted = useRef(false);

  const count = Math.max(1, values.length);
  const segmentWidth = trackWidth > 0 ? trackWidth / count : 0;
  const thumbX = useSharedValue(0);

  useEffect(() => {
    if (segmentWidth <= 0) return;
    const target = selectedIndex * segmentWidth;
    if (!hasMounted.current) {
      hasMounted.current = true;
      thumbX.set(target);
      return;
    }
    thumbX.set(
      withSpring(target, {
        damping: 24,
        stiffness: 300,
        mass: 0.65,
      })
    );
  }, [selectedIndex, segmentWidth, thumbX]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbX.get() }],
    opacity: segmentWidth > 0 ? 1 : 0,
  }));

  const isCompact = size === 'compact';

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.track,
        isCompact ? styles.trackCompact : styles.trackDefault,
        {
          backgroundColor: isDark ? colors.surface : colors.surfaceElevated,
          borderColor: colors.border,
        },
      ]}
    >
      <View
        style={styles.inner}
        onLayout={(event) => {
          const width = event.nativeEvent.layout.width;
          if (width > 0 && width !== trackWidth) {
            setTrackWidth(width);
          }
        }}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: segmentWidth,
              backgroundColor: isDark ? colors.surfaceElevated : colors.surface,
            },
            thumbStyle,
          ]}
        />

        {values.map((label, idx) => {
          const active = idx === selectedIndex;
          return (
            <Pressable
              key={label}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) {
                  haptics.selection();
                  onChangeIndex(idx);
                }
              }}
              style={styles.tabBtn}
            >
              <Text
                style={[
                  styles.label,
                  {
                    color: active ? colors.textPrimary : colors.textSecondary,
                    fontFamily: active
                      ? fontFamilies.sansSemiBold
                      : fontFamilies.sansMedium,
                  },
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  trackDefault: {
    height: 44,
    padding: 4,
  },
  trackCompact: {
    height: 36,
    padding: 3,
  },
  inner: {
    flex: 1,
    flexDirection: 'row',
    position: 'relative',
  },
  thumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: radii.pill,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
  },
});
