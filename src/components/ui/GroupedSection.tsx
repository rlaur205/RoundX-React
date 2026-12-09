import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeContext';
import { radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface GroupedSectionProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function GroupedSection({ children, style }: GroupedSectionProps) {
  const { colors, isDark } = useTheme();

  return (
    <View
      style={[
        styles.section,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: isDark ? 0 : StyleSheet.hairlineWidth,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

interface GroupedRowProps {
  children: React.ReactNode;
  onPress?: () => void;
  showDivider?: boolean;
  dividerInset?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function GroupedRow({
  children,
  onPress,
  showDivider = false,
  dividerInset = spacing.lg,
  accessibilityLabel,
  style,
}: GroupedRowProps) {
  const { colors } = useTheme();

  const content = (
    <>
      <View style={[styles.rowInner, style]}>{children}</View>
      {showDivider ? (
        <View
          style={[
            styles.divider,
            { backgroundColor: colors.separator, marginLeft: dividerInset },
          ]}
        />
      ) : null}
    </>
  );

  if (!onPress) {
    return <View>{content}</View>;
  }

  return (
    <Pressable
      onPress={() => {
        haptics.light();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) =>
        pressed ? { backgroundColor: colors.surfacePressed } : undefined
      }
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    borderRadius: radii.section,
    overflow: 'hidden',
  },
  rowInner: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});
