import * as SystemUI from 'expo-system-ui';
import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { useSettings } from '@/hooks/useSettings';
import { darkColors, lightColors, type ThemeColors } from './tokens';

export type ResolvedColorScheme = 'light' | 'dark';

interface ThemeContextValue {
  colors: ThemeColors;
  scheme: ResolvedColorScheme;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: darkColors,
  scheme: 'dark',
  isDark: true,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const { settings } = useSettings();

  const resolvedScheme: ResolvedColorScheme = useMemo(() => {
    if (settings.themePreference === 'light') return 'light';
    if (settings.themePreference === 'dark') return 'dark';
    return systemScheme === 'light' ? 'light' : 'dark';
  }, [settings.themePreference, systemScheme]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    try {
      const target =
        settings.themePreference === 'system'
          ? 'unspecified'
          : settings.themePreference;
      Appearance.setColorScheme(target);
    } catch {
      // Safe fallback when native bridge rejects scheme overrides
    }
  }, [settings.themePreference]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void SystemUI.setBackgroundColorAsync(resolvedScheme === 'dark' ? darkColors.background : null).catch(() => {});
  }, [resolvedScheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      colors: resolvedScheme === 'dark' ? darkColors : lightColors,
      scheme: resolvedScheme,
      isDark: resolvedScheme === 'dark',
    }),
    [resolvedScheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
