import React, { useEffect } from 'react';
import { Pressable, StyleSheet, type GestureResponderEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppIcon, type AppIconName } from '@/components/ui/AppIcon';
import { useTheme } from '@/theme/ThemeContext';
import { haptics } from '@/utils/haptics';
import { FLOATING_BAR } from './tabBarMetrics';

interface FloatingTabButtonProps {
  icon: AppIconName;
  label: string;
  isFocused: boolean;
  onPress?: (event: GestureResponderEvent) => void;
  onLongPress?: (event: GestureResponderEvent) => void;
}

const EASING = Easing.out(Easing.cubic);

export function FloatingTabButton({
  icon,
  label,
  isFocused,
  onPress,
  onLongPress,
}: FloatingTabButtonProps) {
  const { colors } = useTheme();
  const focusProgress = useSharedValue(isFocused ? 1 : 0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    focusProgress.set(
      withTiming(isFocused ? 1 : 0, { duration: 180, easing: EASING })
    );
  }, [isFocused, focusProgress]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: pressScale.get() * (1 + 0.06 * focusProgress.get()) },
      { translateY: -1.5 * focusProgress.get() },
    ],
    opacity: 0.82 + 0.18 * focusProgress.get(),
  }));

  const dotStyle = useAnimatedStyle(() => ({
    opacity: focusProgress.get(),
    transform: [{ scale: 0.4 + 0.6 * focusProgress.get() }],
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      hitSlop={4}
      onPressIn={() => pressScale.set(withTiming(0.88, { duration: 90 }))}
      onPressOut={() =>
        pressScale.set(withTiming(1, { duration: 150, easing: EASING }))
      }
      onPress={(event) => {
        if (!isFocused) haptics.selection();
        onPress?.(event);
      }}
      onLongPress={onLongPress}
      style={styles.item}
    >
      <Animated.View style={iconStyle}>
        <AppIcon
          name={icon}
          size={FLOATING_BAR.iconSize}
          color={isFocused ? colors.textPrimary : colors.tabBarInactive}
        />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.activeDot,
          { backgroundColor: colors.accent },
          dotStyle,
        ]}
      />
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
  activeDot: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
