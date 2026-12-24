import { NativeTabs } from 'expo-router/native-tabs';
import React from 'react';

import { useSettings } from '@/hooks/useSettings';
import { rafLabels } from '@/i18n/raf';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';

/**
 * iOS: NativeTabs sin fondo ni colores de barra personalizados, para que el
 * sistema aplique Liquid Glass (iOS 26+) o el material translúcido clásico
 * en versiones anteriores. Solo se tiñe el elemento seleccionado.
 */
export function AppTabs() {
  const { colors } = useTheme();
  const { direction, t, locale } = useI18n();
  const { settings } = useSettings();
  const labels = settings.organization === 'raf' ? { ...t.tabs, rankings: rafLabels(locale).champions, fighters: rafLabels(locale).athletes } : t.tabs;

  return (
    <NativeTabs tintColor={colors.accent} unstable_nativeProps={{ direction }}>
      <NativeTabs.Trigger name="index" accessibilityLabel={labels.home}>
        <NativeTabs.Trigger.Label hidden />
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="events" accessibilityLabel={labels.events}>
        <NativeTabs.Trigger.Label hidden />
        <NativeTabs.Trigger.Icon sf={{ default: 'calendar', selected: 'calendar' }} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="rankings" accessibilityLabel={labels.rankings}>
        <NativeTabs.Trigger.Label hidden />
        <NativeTabs.Trigger.Icon sf={{ default: 'trophy', selected: 'trophy.fill' }} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="fighters" accessibilityLabel={labels.fighters}>
        <NativeTabs.Trigger.Label hidden />
        <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings" accessibilityLabel={labels.settings}>
        <NativeTabs.Trigger.Label hidden />
        <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
