import React, { useEffect } from 'react';
import { Pressable, StyleSheet, type GestureResponderEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppIcon, type AppIconName } from '@/components/ui/AppIcon';
import { homeColors, homeMotion } from '@/theme/home';
import { useTheme } from '@/theme/ThemeContext';
import { haptics } from '@/utils/haptics';
import { FLOATING_BAR } from './tabBarMetrics';

interface FloatingTabButtonProps {
  icon: AppIconName;
  label: string;
  isFocused: boolean;
  reducedMotion: boolean;
  onPress?: (event: GestureResponderEvent) => void;
  onLongPress?: (event: GestureResponderEvent) => void;
}

export function FloatingTabButton({
  icon,
  label,
  isFocused,
  reducedMotion,
  onPress,
  onLongPress,
}: FloatingTabButtonProps) {
  const { scheme } = useTheme();
  const colors = homeColors[scheme];
  const focusProgress = useSharedValue(isFocused ? 1 : 0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    focusProgress.set(
      reducedMotion ? Number(isFocused) : withTiming(Number(isFocused), homeMotion.release)
    );
  }, [isFocused, focusProgress, reducedMotion]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: reducedMotion ? 1 : pressScale.get() },
    ],
    opacity: (0.87 + 0.13 * focusProgress.get()) * (pressScale.get() < 1 ? 0.81 : 1),
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      hitSlop={4}
      onPressIn={() => pressScale.set(reducedMotion ? 0.97 : withTiming(0.97, homeMotion.press))}
      onPressOut={() =>
        pressScale.set(reducedMotion ? 1 : withTiming(1, homeMotion.release))
      }
      onPress={(event) => {
        if (!isFocused) haptics.tabSelection();
        onPress?.(event);
      }}
      onLongPress={onLongPress}
      style={styles.item}
    >
      <Animated.View style={iconStyle}>
        <AppIcon
          name={icon}
          size={FLOATING_BAR.iconSize}
          color={isFocused ? colors.text : colors.secondary}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flex: 1,
    height: FLOATING_BAR.itemHeight,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
});
