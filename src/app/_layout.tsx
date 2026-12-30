import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';
import { BarlowCondensed_800ExtraBold_Italic } from '@expo-google-fonts/barlow-condensed/800ExtraBold_Italic';
import { BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed/600SemiBold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { useFonts } from 'expo-font';
import { LocaleProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { OrganizationSelectorProvider } from '@/components/navigation/OrganizationSelector';
import { AccountProvider } from '@/features/accounts/AccountContext';
import { favoritesStore } from '@/hooks/useFavorites';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { SettingsProvider, useSettings } from '@/hooks/useSettings';
import { I18nProvider, useI18n } from '@/i18n/I18nContext';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { colors, isDark } = useTheme();
  const { direction } = useI18n();
  const reduced = useMotionPreference();

  return (
    <LocaleProvider direction={direction}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.textPrimary,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background, direction },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="raf/event/[id]" options={{ headerBackButtonDisplayMode: 'minimal' }} />
        <Stack.Screen name="raf/bout/[id]" options={{ headerBackButtonDisplayMode: 'minimal' }} />
        <Stack.Screen name="raf/athlete/[id]" options={{ headerBackButtonDisplayMode: 'minimal' }} />
        <Stack.Screen name="language" options={{ headerBackButtonDisplayMode: 'minimal' }} />
        <Stack.Screen
          name="event/[id]"
          options={{
            headerShown: true,
            headerBackButtonDisplayMode: 'minimal',
          }}
        />
        <Stack.Screen
          name="fight/[id]"
          options={{
            headerShown: true,
            animation: reduced ? 'fade' : 'default',
            headerBackButtonDisplayMode: 'minimal',
          }}
        />
        <Stack.Screen
          name="fighter/[id]"
          options={{
            headerShown: true,
            headerBackButtonDisplayMode: 'minimal',
          }}
        />
      </Stack>
    </LocaleProvider>
  );
}

const fonts = {
  BarlowCondensed_800ExtraBold,
  BarlowCondensed_800ExtraBold_Italic,
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
};

function ReadyNavigator() {
  const [fontsLoaded, fontError] = useFonts(fonts);
  const { isLoaded: settingsReady } = useSettings();
  const ready = (fontsLoaded || Boolean(fontError)) && settingsReady;

  useEffect(() => {
    void favoritesStore.load();
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  return (
    <ThemeProvider>
      <I18nProvider>
        <AccountProvider>
          <OrganizationSelectorProvider><RootNavigator /></OrganizationSelectorProvider>
        </AccountProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SettingsProvider>
          <ReadyNavigator />
        </SettingsProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
