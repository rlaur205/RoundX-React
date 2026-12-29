import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, View } from 'react-native';

import { SectionHeading } from '@/components/ui/Editorial';
import { Text } from '@/components/ui/LocalizedText';
import { androidLiveUpdates, type AndroidLiveUpdateStyle } from '@/features/live-activities/android';
import { useI18n } from '@/i18n/I18nContext';
import { androidLiveUpdateStyleLabels } from '@/i18n/android-live-updates';
import { useTheme } from '@/theme/ThemeContext';
import { typography } from '@/theme/tokens';

export function AndroidLiveUpdateStyleSetting() {
  const { locale } = useI18n();
  const { colors } = useTheme();
  const [style, setStyle] = useState<AndroidLiveUpdateStyle>('detailed');
  const [available, setAvailable] = useState(false);
  const [pending, setPending] = useState(false);
  const refresh = useCallback(async () => {
    if (!androidLiveUpdates) return;
    const [saved, canPromote] = await Promise.all([androidLiveUpdates.style(), androidLiveUpdates.canPromote()]);
    setAvailable(canPromote);
    setStyle(canPromote ? saved : 'detailed');
  }, []);

  useEffect(() => {
    if (!androidLiveUpdates) return;
    function load() { void refresh().catch(() => setAvailable(false)); }
    load();
    const listener = AppState.addEventListener('change', (state) => { if (state === 'active') load(); });
    return () => listener.remove();
  }, [refresh]);

  if (!androidLiveUpdates || Platform.OS !== 'android' || Number(Platform.Version) < 33) return null;
  const [title, detailed, system] = androidLiveUpdateStyleLabels[locale];
  const options: [AndroidLiveUpdateStyle, string][] = [['detailed', detailed]];
  if (available) options.push(['system', system]);

  async function select(next: AndroidLiveUpdateStyle) {
    if (!androidLiveUpdates || pending) return;
    setPending(true);
    try {
      await androidLiveUpdates.setStyle(next);
    } finally {
      setPending(false);
      await refresh();
    }
  }

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.group}>
      <SectionHeading title={title} />
      {options.map(([value, label]) => (
        <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: style === value, disabled: pending }}
          disabled={pending} onPress={() => void select(value).catch(() => setAvailable(false))}
          style={[styles.option, { borderColor: style === value ? colors.signal : colors.border,
            backgroundColor: style === value ? colors.signal : colors.surface }]}>
          <Text style={[typography.bodyMedium, { color: style === value ? colors.signalInk : colors.textPrimary }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  option: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8, borderWidth: StyleSheet.hairlineWidth },
});
