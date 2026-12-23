import { formatNumber } from '../utils/formatters';
import type { SupportedLocale } from './languages';
import type { Translations } from './translations';

type Count = 'events' | 'fighters' | 'bouts' | 'rounds';

// Arabic and the supported Slavic languages need extra forms for integer counts.
const few = {
  ar: { events: 'فعاليات', fighters: 'مقاتلين', bouts: 'نزالات', rounds: 'جولات' },
  pl: { events: 'gale', fighters: 'zawodnicy', bouts: 'walki', rounds: 'rundy' },
  ru: { events: 'турнира', fighters: 'бойца', bouts: 'боя', rounds: 'раунда' },
};
const arabicDual = { events: 'فعاليتان', fighters: 'مقاتلان', bouts: 'نزالان', rounds: 'جولتان' };

export function formatCount(count: number, kind: Count, locale: SupportedLocale, formatLocale: string, t: Translations) {
  const round = locale === 'de' ? t.home.round : t.home.round.toLocaleLowerCase(formatLocale);
  const singular = { events: t.events.eventSingular, fighters: t.fighters.fighterSingular, bouts: t.events.boutSingular, rounds: round };
  const plural = { events: t.events.eventPlural, fighters: t.fighters.fighterPlural, bouts: t.events.boutsCount, rounds: t.home.roundsLower };
  const number = formatNumber(count, formatLocale);
  const lastTwo = count % 100;
  const last = count % 10;
  if (locale === 'ar') {
    if (count === 2) return arabicDual[kind];
    const noun = count === 0 ? plural[kind] : lastTwo >= 3 && lastTwo <= 10 ? few.ar[kind] : singular[kind];
    return `${number} ${noun}`;
  }
  if (locale === 'ru' || locale === 'pl') {
    if (count === 1 || (locale === 'ru' && last === 1 && lastTwo !== 11)) return `${number} ${singular[kind]}`;
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${number} ${few[locale][kind]}`;
  }
  const noun = count === 1 ? singular[kind] : plural[kind];
  return locale === 'ja' || locale.startsWith('zh-') ? number + noun : `${number} ${noun}`;
}
