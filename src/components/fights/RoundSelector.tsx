import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface RoundSelectorProps {
  roundCount: number;
  selectedRound: number | 'all';
  onSelect: (round: number | 'all') => void;
}

export function RoundSelector({
  roundCount,
  selectedRound,
  onSelect,
}: RoundSelectorProps) {
  const { colors } = useTheme();
  const { t } = useI18n();

  const items: { key: number | 'all'; label: string }[] = [
    { key: 'all', label: t.common.total },
    ...Array.from({ length: roundCount }, (_, idx) => ({
      key: idx + 1,
      label: `R${idx + 1}`,
    })),
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      <View
        style={[
          styles.track,
          {
            backgroundColor: colors.surfaceRecessed,
            borderColor: colors.border,
          },
        ]}
        accessibilityRole="tablist"
      >
        {items.map((item) => {
          const active = item.key === selectedRound;
          return (
            <Pressable
              key={String(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) {
                  haptics.selection();
                  onSelect(item.key);
                }
              }}
              style={[
                styles.pill,
                active && {
                  backgroundColor: colors.textPrimary,
                },
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  typography.tabular,
                  {
                    color: active ? colors.background : colors.textSecondary,
                    fontFamily: active
                      ? fontFamilies.sansSemiBold
                      : fontFamilies.sansMedium,
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  pill: {
    paddingHorizontal: spacing.md + 4,
    paddingVertical: spacing.xs + 3,
    borderRadius: radii.inner,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 48,
  },
  pillText: {
    fontSize: 13,
    lineHeight: 16,
  },
});
