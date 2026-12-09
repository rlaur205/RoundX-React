import React, { useEffect, useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing } from '@/theme/tokens';
import type { DivisionId } from '@/types/mma';
import { haptics } from '@/utils/haptics';

export interface FighterDivisionOption {
  id: DivisionId | 'all';
  label: string;
}

interface FighterDivisionFilterProps {
  options: FighterDivisionOption[];
  selected: DivisionId | 'all';
  onSelect: (id: DivisionId | 'all') => void;
  resetKey: string;
}

export function FighterDivisionFilter({
  options,
  selected,
  onSelect,
  resetKey,
}: FighterDivisionFilterProps) {
  const { colors, isDark } = useTheme();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [resetKey]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {options.map((option) => {
        const active = option.id === selected;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) {
                haptics.selection();
                onSelect(option.id);
              }
            }}
            style={[
              styles.pill,
              {
                backgroundColor: active
                  ? colors.textPrimary
                  : isDark
                    ? colors.surface
                    : colors.surfaceElevated,
                borderColor: active ? colors.textPrimary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.label,
                {
                  color: active ? colors.background : colors.textSecondary,
                  fontFamily: active
                    ? fontFamilies.sansSemiBold
                    : fontFamilies.sansMedium,
                },
              ]}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
      <View style={styles.endSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    alignItems: 'center',
  },
  pill: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
  },
  endSpacer: {
    width: spacing.xs,
  },
});
