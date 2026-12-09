import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeContext';
import { radii, spacing, typography } from '@/theme/tokens';

export function LivePulseDot({
  size = 7,
  color,
}: {
  size?: number;
  color?: string;
}) {
  const { colors } = useTheme();
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.set(
      withRepeat(
        withSequence(
          withTiming(0.35, { duration: 750 }),
          withTiming(1, { duration: 750 })
        ),
        -1,
        false
      )
    );
  }, [opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color ?? colors.accent,
        },
        animStyle,
      ]}
    />
  );
}

export type BadgeVariant = 'live' | 'final' | 'upcoming' | 'gold' | 'neutral';

interface StatusBadgeProps {
  label: string;
  variant?: BadgeVariant;
  showDot?: boolean;
}

export function StatusBadge({
  label,
  variant = 'neutral',
  showDot = false,
}: StatusBadgeProps) {
  const { colors } = useTheme();

  const palette = {
    live: { bg: colors.accentSurface, fg: colors.accent },
    final: { bg: colors.surfaceElevated, fg: colors.textSecondary },
    upcoming: { bg: colors.blueCornerSubtle, fg: colors.blueCorner },
    gold: { bg: colors.goldSurface, fg: colors.gold },
    neutral: { bg: colors.surfaceElevated, fg: colors.textSecondary },
  }[variant];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      {showDot ? <LivePulseDot size={6} /> : null}
      <Text style={[typography.micro, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
});
