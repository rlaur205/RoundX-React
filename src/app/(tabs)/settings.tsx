import Constants from 'expo-constants';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarInset } from '@/components/navigation/useTabBarInset';
import { SettingsSegmentControl } from '@/components/settings/SettingsSegmentControl';
import { SettingToggleRow } from '@/components/settings/SettingToggleRow';
import { AppIcon } from '@/components/ui/AppIcon';
import { GroupedRow, GroupedSection } from '@/components/ui/GroupedSection';
import { SectionHeader } from '@/components/ui/ScreenHeader';
import { useSettings } from '@/hooks/useSettings';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import type { LanguagePreference, ThemePreference } from '@/types/mma';

const THEME_OPTIONS: ThemePreference[] = ['system', 'light', 'dark'];
const LANG_OPTIONS: LanguagePreference[] = ['system', 'es', 'en'];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const tabInset = useTabBarInset();
  const { colors } = useTheme();
  const { t } = useI18n();
  const {
    settings,
    setThemePreference,
    setLanguagePreference,
    setDataSaver,
    setNotificationPref,
  } = useSettings();

  const themeIndex = THEME_OPTIONS.indexOf(settings.themePreference);
  const langIndex = LANG_OPTIONS.indexOf(settings.languagePreference);
  const appName = Constants.expoConfig?.name ?? 'RoundX';
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  const appearanceIcon =
    settings.themePreference === 'dark'
      ? 'moon'
      : settings.themePreference === 'light'
        ? 'sun'
        : 'system';

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: Math.max(insets.top, 16) + spacing.md,
          paddingBottom: tabInset,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
        {t.settings.title}
      </Text>

      <View style={styles.section}>
        <SectionHeader title={t.settings.appearanceSection} />
        <GroupedSection style={styles.cardSection}>
          <View style={styles.segmentedBlock}>
            <View style={styles.labelWithIcon}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              >
                <AppIcon
                  name={appearanceIcon}
                  size={15}
                  color={colors.textSecondary}
                />
              </View>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                {t.settings.themeLabel}
              </Text>
            </View>

            <SettingsSegmentControl
              values={[
                t.settings.themeSystem,
                t.settings.themeLight,
                t.settings.themeDark,
              ]}
              selectedIndex={themeIndex >= 0 ? themeIndex : 0}
              onChangeIndex={(idx) =>
                setThemePreference(THEME_OPTIONS[idx] ?? 'system')
              }
              accessibilityLabel={t.settings.themeLabel}
            />
          </View>
        </GroupedSection>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t.settings.languageSection} />
        <GroupedSection style={styles.cardSection}>
          <View style={styles.segmentedBlock}>
            <View style={styles.labelWithIcon}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              >
                <AppIcon
                  name="language"
                  size={15}
                  color={colors.textSecondary}
                />
              </View>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                {t.settings.languageLabel}
              </Text>
            </View>

            <SettingsSegmentControl
              values={[
                t.settings.langSystem,
                t.settings.langEs,
                t.settings.langEn,
              ]}
              selectedIndex={langIndex >= 0 ? langIndex : 0}
              onChangeIndex={(idx) =>
                setLanguagePreference(LANG_OPTIONS[idx] ?? 'system')
              }
              accessibilityLabel={t.settings.languageLabel}
            />
          </View>
        </GroupedSection>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t.settings.dataSection} />
        <GroupedSection style={styles.cardSection}>
          <SettingToggleRow
            icon="dataSaver"
            title={t.settings.dataSaver}
            description={t.settings.dataSaverDesc}
            value={settings.dataSaver}
            onValueChange={setDataSaver}
          />
        </GroupedSection>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t.settings.notificationsSection} />
        <GroupedSection style={styles.cardSection}>
          <SettingToggleRow
            icon="bell"
            title={t.settings.notifLiveStart}
            description={t.settings.notifLiveStartDesc}
            value={settings.notifications.liveFightStart}
            onValueChange={(v) => setNotificationPref('liveFightStart', v)}
            showDivider
          />
          <SettingToggleRow
            icon="clock"
            title={t.settings.notifMainEvent}
            description={t.settings.notifMainEventDesc}
            value={settings.notifications.mainEventReminder}
            onValueChange={(v) => setNotificationPref('mainEventReminder', v)}
            showDivider
          />
          <SettingToggleRow
            icon="check"
            title={t.settings.notifResults}
            description={t.settings.notifResultsDesc}
            value={settings.notifications.finalResults}
            onValueChange={(v) => setNotificationPref('finalResults', v)}
          />
        </GroupedSection>

        <View style={styles.footerNote}>
          <AppIcon name="info" size={13} color={colors.textMuted} />
          <Text style={[typography.caption, styles.footerNoteText, { color: colors.textMuted }]}>
            {t.settings.notifPendingNotice}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t.settings.aboutSection} />
        <GroupedSection style={styles.cardSection}>
          <GroupedRow
            showDivider
            dividerInset={spacing.lg + 30 + spacing.md}
          >
            <View style={styles.aboutAppRow}>
              <View style={styles.aboutLeft}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: colors.surfaceElevated },
                  ]}
                >
                  <AppIcon name="info" size={15} color={colors.textSecondary} />
                </View>
                <View style={styles.aboutAppText}>
                  <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                    {appName}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {t.settings.appNameLabel}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.versionBadge,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              >
                <Text
                  style={[
                    styles.versionText,
                    typography.tabular,
                    { color: colors.textSecondary },
                  ]}
                >
                  v{appVersion}
                </Text>
              </View>
            </View>
          </GroupedRow>

          <GroupedRow showDivider>
            <View style={styles.aboutRow}>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                {t.settings.dataMode}
              </Text>
              <Text
                style={[
                  typography.bodyMedium,
                  styles.aboutValue,
                  { color: colors.textPrimary },
                ]}
              >
                {t.settings.dataModeValue}
              </Text>
            </View>
          </GroupedRow>

          <GroupedRow>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {t.settings.freePromise}
            </Text>
          </GroupedRow>
        </GroupedSection>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg + 2,
  },
  section: {
    gap: spacing.sm + 2,
  },
  cardSection: {
    borderRadius: radii.card,
  },
  segmentedBlock: {
    padding: spacing.md + 2,
    gap: spacing.sm + 2,
  },
  labelWithIcon: {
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
  rowTitle: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
    lineHeight: 18,
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.xs,
    paddingTop: 2,
  },
  footerNoteText: {
    flex: 1,
  },
  aboutAppRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  aboutLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  aboutAppText: {
    gap: 1,
    flex: 1,
  },
  versionBadge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  versionText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
    lineHeight: 15,
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  aboutValue: {
    textAlign: 'right',
    flexShrink: 1,
  },
});
