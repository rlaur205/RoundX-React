import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { useTheme } from '@/theme/ThemeContext';
import { radii, spacing, typography } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

export interface FilterChipOption<T extends string> {
  id: T;
  label: string;
}

interface FilterChipsProps<T extends string> {
  options: FilterChipOption<T>[];
  selected: T;
  onSelect: (id: T) => void;
}

export function FilterChips<T extends string>({
  options,
  selected,
  onSelect,
}: FilterChipsProps<T>) {
  const { colors } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {options.map((option) => {
        const active = option.id === selected;
        return (
          <Pressable
            key={option.id}
            onPress={() => {
              if (!active) {
                haptics.selection();
                onSelect(option.id);
              }
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={styles.touch}
          >
            <View style={[
              styles.chip,
              {
                backgroundColor: active
                  ? colors.signal
                  : colors.surfaceElevated,
              },
            ]}>
            <Text
              style={[
                typography.caption,
                {
                  color: active ? colors.signalInk : colors.textSecondary,
                },
              ]}
              numberOfLines={1}
            >
              {option.label}
            </Text>
            </View>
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
  chip: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  touch: { minWidth: 44, minHeight: 44, justifyContent: 'center' },
  endSpacer: {
    width: spacing.xs,
  },
});
