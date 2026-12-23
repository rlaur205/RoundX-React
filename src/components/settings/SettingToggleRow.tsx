import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { AppIcon, type AppIconName } from '@/components/ui/AppIcon';
import { useTheme } from '@/theme/ThemeContext';
import { typography } from '@/theme/tokens';
import { SettingsSwitch } from './SettingsSwitch';

export const SettingToggleRow = memo(function SettingToggleRow({ icon, title, description, value, onValueChange, showDivider }: {
  icon: AppIconName;
  title: string;
  description: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
  showDivider?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <View style={[styles.row, { borderColor: colors.separator, borderBottomWidth: showDivider ? StyleSheet.hairlineWidth : 0 }]}>
      <AppIcon name={icon} size={19} color={colors.accent} />
      <View style={styles.copy}>
        <Text style={[typography.fighterName, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>{description}</Text>
      </View>
      <SettingsSwitch value={value} onValueChange={onValueChange} accessibilityLabel={title} />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { minHeight: 51, flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 6 },
  copy: { flex: 1, gap: 3 },
});
