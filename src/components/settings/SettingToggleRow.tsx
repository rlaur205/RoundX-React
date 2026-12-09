import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/ui/AppIcon';
import { GroupedRow } from '@/components/ui/GroupedSection';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { SettingsSwitch } from './SettingsSwitch';

interface SettingToggleRowProps {
  icon: AppIconName;
  title: string;
  description: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
  showDivider?: boolean;
}

export const SettingToggleRow = React.memo(function SettingToggleRow({
  icon,
  title,
  description,
  value,
  onValueChange,
  showDivider = false,
}: SettingToggleRowProps) {
  const { colors } = useTheme();

  return (
    <GroupedRow
      showDivider={showDivider}
      dividerInset={spacing.lg + 30 + spacing.md}
    >
      <View style={styles.row}>
        <View
          style={[
            styles.iconBox,
            { backgroundColor: colors.surfaceElevated },
          ]}
        >
          <AppIcon name={icon} size={15} color={colors.textSecondary} />
        </View>

        <View style={styles.textCol}>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            numberOfLines={2}
          >
            {title}
          </Text>
          <Text
            style={[typography.caption, { color: colors.textSecondary }]}
            numberOfLines={3}
          >
            {description}
          </Text>
        </View>

        <SettingsSwitch
          value={value}
          onValueChange={onValueChange}
          accessibilityLabel={title}
        />
      </View>
    </GroupedRow>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
    lineHeight: 18,
  },
});
