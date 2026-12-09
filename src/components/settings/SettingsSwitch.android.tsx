import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeContext';
import { radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

export interface SettingsSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel?: string;
  testID?: string;
}

const SPRING_CONFIG = {
  damping: 22,
  stiffness: 280,
  mass: 0.6,
};

export function SettingsSwitch({
  value,
  onValueChange,
  accessibilityLabel,
  testID,
}: SettingsSwitchProps) {
  const { colors, isDark } = useTheme();
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.set(withSpring(value ? 1 : 0, SPRING_CONFIG));
  }, [value, progress]);

  const trackOffColor = isDark ? '#2B2B2B' : '#D4D4D4';
  const trackOnColor = colors.accent;
  const thumbOffColor = isDark ? '#C8C8C8' : '#FFFFFF';
  const thumbOnColor = '#FFFFFF';

  const trackAnimatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      backgroundColor: interpolateColor(
        p,
        [0, 1],
        [trackOffColor, trackOnColor]
      ),
    };
  }, [trackOffColor, trackOnColor]);

  const thumbAnimatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      transform: [{ translateX: p * 20 }],
      backgroundColor: interpolateColor(
        p,
        [0, 1],
        [thumbOffColor, thumbOnColor]
      ),
    };
  }, [thumbOffColor, thumbOnColor]);

  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      onPress={() => {
        haptics.selection();
        onValueChange(!value);
      }}
    >
      <Animated.View style={[styles.track, trackAnimatedStyle]}>
        <Animated.View style={[styles.thumb, thumbAnimatedStyle]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 48,
    height: 28,
    borderRadius: radii.pill,
    padding: 3,
    justifyContent: 'center',
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
});
