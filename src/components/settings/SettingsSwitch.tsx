import React from 'react';
import { Switch } from 'react-native';

import { useTheme } from '@/theme/ThemeContext';
import { haptics } from '@/utils/haptics';

export interface SettingsSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel?: string;
  testID?: string;
}

export function SettingsSwitch({
  value,
  onValueChange,
  accessibilityLabel,
  testID,
}: SettingsSwitchProps) {
  const { colors } = useTheme();

  return (
    <Switch
      value={value}
      onValueChange={(next) => {
        haptics.selection();
        onValueChange(next);
      }}
      trackColor={{ false: colors.surfaceMuted, true: colors.accent }}
      thumbColor="#FFFFFF"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    />
  );
}
