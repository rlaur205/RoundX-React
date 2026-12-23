import { Switch } from 'react-native';

import { useTheme } from '@/theme/ThemeContext';
import { haptics } from '@/utils/haptics';

export function SettingsSwitch({ value, onValueChange, accessibilityLabel }: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
}) {
  const { colors } = useTheme();
  return (
    <Switch value={value} accessibilityLabel={accessibilityLabel} hitSlop={8}
      trackColor={{ false: colors.borderStrong, true: colors.signal }}
      thumbColor={value ? colors.signalInk : colors.textPrimary}
      onValueChange={(next) => {
        haptics.selection();
        onValueChange(next);
      }} />
  );
}
