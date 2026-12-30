import { router } from 'expo-router';
import Constants from 'expo-constants';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { tabContentInsetAdjustment, useTabContentBottomSpacing } from '@/components/navigation/tab-content';
import { AndroidLiveUpdateStyleSetting } from '@/components/settings/AndroidLiveUpdateStyleSetting';
import { AccountSetting } from '@/components/settings/AccountSetting';
import { SettingToggleRow } from '@/components/settings/SettingToggleRow';
import { AppIcon } from '@/components/ui/AppIcon';
import { PageHeading, SectionHeading, Wordmark, editorialStyles } from '@/components/ui/Editorial';
import { languages } from '@/i18n/languages';
import { useSettings } from '@/hooks/useSettings';
import { useI18n } from '@/i18n/I18nContext';
import { API_CONFIG, useMockMmaData } from '@/services/apiConfig';
import { useTheme } from '@/theme/ThemeContext';
import { darkColors, editorial, lightColors, radii, typography } from '@/theme/tokens';
import type { ThemePreference } from '@/types/mma';
import { haptics } from '@/utils/haptics';

const themes = [
  { id: 'system', icon: 'system' },
  { id: 'light', icon: 'sun', palette: lightColors },
  { id: 'dark', icon: 'moon', palette: darkColors },
] as const;

export default function SettingsScreen() {
  const bottomSpacing = useTabContentBottomSpacing();
  const { colors } = useTheme();
  const { t } = useI18n();
  const { settings, setThemePreference, setDataSaver, setNotificationPref } = useSettings();
  const themeLabels: Record<ThemePreference, string> = {
    system: t.settings.themeSystem,
    light: t.settings.themeLight,
    dark: t.settings.themeDark,
  };
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const dataSource = useMockMmaData ? t.settings.dataModeValue
    : API_CONFIG.workerBaseUrl ? t.settings.dataModeBackend : t.common.unavailable;

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentInsetAdjustmentBehavior={tabContentInsetAdjustment}
      contentContainerStyle={[editorialStyles.page, styles.content, { paddingTop: 16, paddingBottom: bottomSpacing }]}>
      <PageHeading title={t.settings.title} />

      <AccountSetting />

      <View style={styles.section}>
        <SectionHeading title={t.settings.appearanceSection} />
        <View accessibilityRole="radiogroup" accessibilityLabel={t.settings.themeLabel} style={styles.themeOptions}>
          {themes.map((item) => {
            const palette = 'palette' in item ? item.palette : colors;
            const active = settings.themePreference === item.id;
            const label = themeLabels[item.id];
            return (
              <Pressable key={item.id} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: active }}
                onPress={() => {
                  if (active) return;
                  haptics.selection();
                  setThemePreference(item.id);
                }}
                style={({ pressed }) => [styles.theme, {
                  backgroundColor: active ? colors.signal : pressed ? colors.surfacePressed : colors.surface,
                  borderColor: active ? colors.signal : colors.border,
                }]}>
                <View style={[styles.chip, {
                  backgroundColor: active ? colors.signal : palette.background,
                  borderColor: active ? colors.signal : palette.border,
                }]}>
                  <AppIcon name={item.icon} size={23} color={active ? colors.signalInk : palette.textPrimary} />
                </View>
                <Text style={[typography.caption, styles.optionText, { color: active ? colors.signalInk : colors.textSecondary }]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeading title={t.settings.languageSection} />
        <Pressable accessibilityRole="button" onPress={() => router.push('/language')}
          style={({ pressed }) => [styles.languageRow, {
            backgroundColor: pressed ? colors.surfacePressed : colors.surface, borderColor: colors.border,
          }]}>
          <AppIcon name="language" size={19} color={colors.accent} />
          <Text style={[typography.bodyMedium, styles.languageLabel, { color: colors.textPrimary }]}>{t.settings.languageLabel}</Text>
          <Text style={[typography.caption, styles.languageValue, { color: colors.textSecondary }]}>
            {settings.languagePreference === 'system' ? t.settings.langSystem : languages[settings.languagePreference].name}
          </Text>
          <AppIcon name="chevronRight" size={16} color={colors.textMuted} />
        </Pressable>
      </View>

      <View style={styles.section}>
        <SectionHeading title={t.settings.dataSection} />
        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <SettingToggleRow icon="dataSaver" title={t.settings.dataSaver} description={t.settings.dataSaverDesc}
            value={settings.dataSaver} onValueChange={setDataSaver} />
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeading title={t.settings.notificationsSection} />
        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <SettingToggleRow icon="bell" title={t.settings.notifLiveStart} description={t.settings.notifLiveStartDesc}
            value={settings.notifications.liveFightStart} onValueChange={(v) => setNotificationPref('liveFightStart', v)} showDivider />
          <SettingToggleRow icon="clock" title={t.settings.notifMainEvent} description={t.settings.notifMainEventDesc}
            value={settings.notifications.mainEventReminder} onValueChange={(v) => setNotificationPref('mainEventReminder', v)} showDivider />
          <SettingToggleRow icon="check" title={t.settings.notifResults} description={t.settings.notifResultsDesc}
            value={settings.notifications.finalResults} onValueChange={(v) => setNotificationPref('finalResults', v)} />
        </View>
        <Text style={[typography.caption, { color: colors.textMuted }]}>{t.settings.notifPendingNotice}</Text>
      </View>

      <AndroidLiveUpdateStyleSetting />

      <View style={styles.section}>
        <SectionHeading title={t.settings.aboutSection} />
        <View style={styles.aboutRow}>
          <Wordmark />
          <Text style={[editorial.label, { color: colors.textSecondary }]}>v{version}</Text>
        </View>
        <View style={[styles.aboutRow, styles.aboutMode, { borderColor: colors.separator }]}>
          <Text style={[typography.body, styles.modeLabel, { color: colors.textSecondary }]}>{t.settings.dataMode}</Text>
          <Text style={[typography.bodyMedium, styles.modeLabel, { color: colors.textPrimary }]}>{dataSource}</Text>
        </View>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>{t.settings.freePromise}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 22 },
  section: { gap: 6 },
  languageRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: radii.inner, borderWidth: StyleSheet.hairlineWidth },
  languageLabel: { flex: 1 },
  languageValue: { flexShrink: 1, maxWidth: '40%' },
  themeOptions: { flexDirection: 'row', gap: 8 },
  theme: { flex: 1, minWidth: 0, minHeight: 48, borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.inner, padding: 4, paddingBottom: 6, alignItems: 'stretch', gap: 4 },
  chip: { height: 43, borderRadius: radii.control, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  group: { borderRadius: radii.section, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingVertical: 2 },
  optionText: { textAlign: 'center' },
  aboutRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 7 },
  aboutMode: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 7 },
  modeLabel: { flexShrink: 1 },
});
