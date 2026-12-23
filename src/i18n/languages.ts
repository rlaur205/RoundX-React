export const languages = {
  es: { name: 'Español', tag: 'es-ES', search: 'Spanish español castellano' },
  en: { name: 'English', tag: 'en-US', search: 'English inglés' },
  pt: { name: 'Português', tag: 'pt-BR', search: 'Portuguese portugués' },
  fr: { name: 'Français', tag: 'fr-FR', search: 'French francés' },
  it: { name: 'Italiano', tag: 'it-IT', search: 'Italian' },
  de: { name: 'Deutsch', tag: 'de-DE', search: 'German alemán' },
  ru: { name: 'Русский', tag: 'ru-RU', search: 'Russian ruso' },
  ar: { name: 'العربية', tag: 'ar-EG', search: 'Arabic árabe' },
  ja: { name: '日本語', tag: 'ja-JP', search: 'Japanese japonés' },
  ko: { name: '한국어', tag: 'ko-KR', search: 'Korean coreano' },
  'zh-Hans': { name: '简体中文', tag: 'zh-Hans-CN', search: 'Chinese simplified chino mandarín' },
  'zh-Hant': { name: '繁體中文', tag: 'zh-Hant-TW', search: 'Chinese traditional chino mandarín' },
  tr: { name: 'Türkçe', tag: 'tr-TR', search: 'Turkish turco' },
  id: { name: 'Bahasa Indonesia', tag: 'id-ID', search: 'Indonesian indonesio' },
  hi: { name: 'हिन्दी', tag: 'hi-IN', search: 'Hindi' },
  pl: { name: 'Polski', tag: 'pl-PL', search: 'Polish polaco' },
} as const;

export type SupportedLocale = keyof typeof languages;
export type LanguagePreference = 'system' | SupportedLocale;
export const supportedLocales = Object.keys(languages) as SupportedLocale[];

export function readLanguagePreference(value: unknown): LanguagePreference {
  return typeof value === 'string' && Object.hasOwn(languages, value) ? value as SupportedLocale : 'system';
}

interface DeviceLocale {
  languageTag: string;
  regionCode?: string | null;
}

function identifyLocale(tag: string): SupportedLocale | undefined {
  const [language, ...parts] = tag.toLowerCase().split('-');
  if (language === 'zh') {
    if (parts.includes('hans')) return 'zh-Hans';
    if (parts.includes('hant')) return 'zh-Hant';
    return parts.some((part) => ['tw', 'hk', 'mo'].includes(part)) ? 'zh-Hant' : 'zh-Hans';
  }
  const code = readLanguagePreference(language === 'in' ? 'id' : language);
  return code === 'system' ? undefined : code;
}

export function resolveLocale(preference: LanguagePreference, deviceLocales: readonly DeviceLocale[]) {
  for (const device of deviceLocales) {
    let tag: string;
    try {
      [tag] = Intl.getCanonicalLocales(device.languageTag.replace(/_/g, '-'));
    } catch {
      continue;
    }
    if (!tag) continue;
    const locale = identifyLocale(tag);
    if (!locale || (preference !== 'system' && locale !== preference)) continue;
    if (/^[a-z]{2,3}(?:-[A-Z][a-z]{3})?$/.test(tag) && device.regionCode && /^(?:[A-Z]{2}|\d{3})$/i.test(device.regionCode)) {
      tag += `-${device.regionCode.toUpperCase()}`;
    }
    return { locale, formatLocale: tag };
  }
  const locale = preference === 'system' ? 'en' : preference;
  return { locale, formatLocale: languages[locale].tag };
}
