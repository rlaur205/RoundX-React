import type { Fighter } from '@/types/mma';
import type { SupportedLocale } from './languages';

const regionNames = new Map<string, Intl.DisplayNames>();

export function localizeRegion(code: string | null | undefined, name: string | null | undefined, locale: string) {
  if (!code || !/^[A-Z]{2}$/.test(code) || typeof Intl.DisplayNames !== 'function') return name ?? code;
  let names = regionNames.get(locale);
  if (!names) {
    names = new Intl.DisplayNames(locale, { type: 'region', fallback: 'none' });
    regionNames.set(locale, names);
  }
  return names.of(code) ?? name ?? code;
}

export function fighterCountry(fighter: Fighter, locale: SupportedLocale, formatLocale: string) {
  return localizeRegion(fighter.countryCode, fighter.countryName[locale === 'es' ? 'es' : 'en'], formatLocale);
}
