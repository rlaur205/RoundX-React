import { getLocales } from 'expo-localization';
import React, { createContext, useContext, useMemo } from 'react';

import { useSettings } from '@/hooks/useSettings';
import { translations, type SupportedLocale, type Translations } from './translations';

interface I18nContextValue {
  locale: SupportedLocale;
  t: Translations;
}

function detectDeviceLocale(): SupportedLocale {
  try {
    const code = getLocales()[0]?.languageCode?.toLowerCase();
    return code === 'es' ? 'es' : 'en';
  } catch {
    return 'es';
  }
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'es',
  t: translations.es,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useSettings();

  const locale = useMemo<SupportedLocale>(() => {
    if (settings.languagePreference === 'es') return 'es';
    if (settings.languagePreference === 'en') return 'en';
    return detectDeviceLocale();
  }, [settings.languagePreference]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      t: translations[locale],
    }),
    [locale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
