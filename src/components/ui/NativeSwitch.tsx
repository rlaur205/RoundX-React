import { Host, Switch } from '@expo/ui';
import React from 'react';
import { Platform, Switch as RNSwitch } from 'react-native';

import { useTheme } from '@/theme/ThemeContext';
import { haptics } from '@/utils/haptics';

interface NativeSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  testID?: string;
}

export function NativeSwitch({ value, onValueChange, testID }: NativeSwitchProps) {
  const { scheme, colors } = useTheme();

  const handleToggle = (next: boolean) => {
    haptics.selection();
    onValueChange(next);
  };

  if (Platform.OS === 'web') {
    return (
      <RNSwitch
        value={value}
        onValueChange={handleToggle}
        trackColor={{ false: colors.surfaceMuted, true: colors.accent }}
        thumbColor="#FFFFFF"
        testID={testID}
      />
    );
  }

  return (
    <Host matchContents colorScheme={scheme} seedColor={colors.accent}>
      <Switch value={value} onValueChange={handleToggle} testID={testID} />
    </Host>
  );
}
