import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EditorialSearch, editorialStyles } from '@/components/ui/Editorial';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { Text } from '@/components/ui/LocalizedText';
import { useSettings } from '@/hooks/useSettings';
import { useI18n } from '@/i18n/I18nContext';
import { languages, supportedLocales, type LanguagePreference } from '@/i18n/languages';
import { useTheme } from '@/theme/ThemeContext';
import { spacing, typography } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

function normalize(value: string) {
  return value.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase();
}

export default function LanguageScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { formatLocale, t } = useI18n();
  const { settings, setLanguagePreference } = useSettings();
  const [query, setQuery] = useState('');
  const term = normalize(query.trim());
  const languageOptions = useMemo(() => {
    const localizedNames = typeof Intl.DisplayNames === 'function'
      ? new Intl.DisplayNames(formatLocale, { type: 'language' }) : undefined;
    return supportedLocales.map((id) => ({
      id,
      label: languages[id].name,
      search: normalize(`${languages[id].name} ${id} ${languages[id].search} ${localizedNames?.of(id) ?? ''}`),
    })).sort((a, b) => a.label.localeCompare(b.label, formatLocale));
  }, [formatLocale]);
  const options = [
    { id: 'system' as const, label: t.settings.langSystem, search: normalize(`${t.settings.langSystem} system`) },
    ...languageOptions,
  ].filter(({ search }) => search.includes(term));

  function select(id: LanguagePreference) {
    if (id !== settings.languagePreference) {
      haptics.selection();
      setLanguagePreference(id);
    }
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  }

  return (
    <>
      <Stack.Screen options={{ title: t.settings.languageLabel }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
        contentContainerStyle={[editorialStyles.page, styles.content, { paddingBottom: bottom + spacing.lg }]}>
        <EditorialSearch placeholder={t.settings.searchLanguages} clearLabel={t.events.clearSearch}
          value={query} onChangeText={setQuery} autoCorrect={false} autoCapitalize="none" />
        {options.length ? (
          <GroupedSection>
            <View accessibilityRole="radiogroup" accessibilityLabel={t.settings.languageLabel}>
              {options.map(({ id, label }, index) => {
                const active = settings.languagePreference === id;
                return (
                  <Pressable key={id} accessibilityRole="radio" accessibilityLabel={label}
                    accessibilityLanguage={id === 'system' ? formatLocale : languages[id].tag}
                    accessibilityState={{ checked: active }} onPress={() => select(id)}
                    style={({ pressed }) => [styles.row, index > 0 && styles.separator, {
                      backgroundColor: active ? colors.signal : pressed ? colors.surfacePressed : colors.surface,
                      borderColor: active ? colors.signal : colors.separator,
                    }]}>
                    <Text style={[typography.bodyMedium, styles.label, { color: active ? colors.signalInk : colors.textPrimary }]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </GroupedSection>
        ) : (
          <Text style={[typography.body, { color: colors.textSecondary }]}>{t.settings.noLanguages}</Text>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.md, gap: spacing.md },
  row: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  separator: { borderTopWidth: StyleSheet.hairlineWidth },
  label: { flex: 1 },
});
