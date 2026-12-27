import type { Fighter } from '@/types/mma';
import type { SupportedLocale } from './languages';
import { regionLocales, regionRows } from './region-names';

const normalize = (value: string) => value.normalize('NFKD').toLowerCase().replace(/[\p{Mark}\p{Punctuation}\s]/gu, '');
const namesByCode = new Map<string, readonly string[]>();
const codesByName = new Map([
  ['usa', 'US'], ['unitedstatesofamerica', 'US'], ['uk', 'GB'], ['greatbritain', 'GB'],
  ['russianfederation', 'RU'], ['republicofkorea', 'KR'],
  ['korearepublicof', 'KR'], ['czechrepublic', 'CZ'], ['turkiye', 'TR'],
  ['unitedarabemirates', 'AE'], ['uae', 'AE'],
]);
for (const [code, ...names] of regionRows) {
  namesByCode.set(code, names);
  codesByName.set(normalize(names[0]), code);
  codesByName.set(normalize(names[1]), code);
}

export function localizeRegion(code: string | null | undefined, name: string | null | undefined, locale: SupportedLocale) {
  const normalizedCode = code?.trim().toUpperCase() ?? '';
  const nameCode = name?.trim().toUpperCase() ?? '';
  const names = namesByCode.get(normalizedCode) ?? namesByCode.get(nameCode)
    ?? (name && namesByCode.get(codesByName.get(normalize(name)) ?? ''));
  return names ? names[regionLocales.indexOf(locale)] : name ?? code;
}

export function fighterCountry(fighter: Pick<Fighter, 'countryCode' | 'countryName'>, locale: SupportedLocale) {
  return localizeRegion(fighter.countryCode, fighter.countryName[locale === 'es' ? 'es' : 'en'], locale);
}
