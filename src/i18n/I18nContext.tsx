import { useLocales } from 'expo-localization';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { useSettings } from '@/hooks/useSettings';
import { resolveLocale, type SupportedLocale } from './languages';
import { translations, type Translations } from './translations';

interface I18nContextValue {
  locale: SupportedLocale;
  formatLocale: string;
  direction: 'ltr' | 'rtl';
  t: Translations;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  formatLocale: 'en-US',
  direction: 'ltr',
  t: translations.en,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const deviceLocales = useLocales();
  const { locale, formatLocale } = resolveLocale(settings.languagePreference, deviceLocales);
  const value = useMemo<I18nContextValue>(() => ({
    locale, formatLocale, direction: locale === 'ar' ? 'rtl' : 'ltr', t: translations[locale],
  }), [locale, formatLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
