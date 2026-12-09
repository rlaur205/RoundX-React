import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeContext';
import { radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
  noPadding?: boolean;
  accessibilityLabel?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Card({
  children,
  onPress,
  style,
  elevated = false,
  noPadding = false,
  accessibilityLabel,
}: CardProps) {
  const { colors, isDark } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const surfaceStyle: ViewStyle = {
    backgroundColor: elevated ? colors.surfaceElevated : colors.surface,
    borderColor: colors.border,
    borderWidth: isDark ? 0 : StyleSheet.hairlineWidth,
    padding: noPadding ? 0 : spacing.lg,
  };

  if (!onPress) {
    return <View style={[styles.base, surfaceStyle, style]}>{children}</View>;
  }

  return (
    <AnimatedPressable
      onPress={() => {
        haptics.light();
        onPress();
      }}
      onPressIn={() => {
        scale.set(withTiming(0.986, { duration: 100 }));
      }}
      onPressOut={() => {
        scale.set(withTiming(1, { duration: 130 }));
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.base, surfaceStyle, animatedStyle, style]}
    >
      {children}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.card,
    overflow: 'hidden',
  },
});
