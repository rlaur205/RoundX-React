import { Host, Switch } from '@expo/ui';
import React from 'react';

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
  testID,
}: SettingsSwitchProps) {
  const { scheme } = useTheme();

  return (
    <Host matchContents colorScheme={scheme}>
      <Switch
        value={value}
        onValueChange={(next) => {
          haptics.selection();
          onValueChange(next);
        }}
        testID={testID}
      />
    </Host>
  );
}
