import type { SupportedLocale } from './languages';
import es from './catalogs/es';
import en from './catalogs/en';
import pt from './catalogs/pt';
import fr from './catalogs/fr';
import it from './catalogs/it';
import de from './catalogs/de';
import ru from './catalogs/ru';
import ar from './catalogs/ar';
import ja from './catalogs/ja';
import ko from './catalogs/ko';
import zhHans from './catalogs/zh-Hans';
import zhHant from './catalogs/zh-Hant';
import tr from './catalogs/tr';
import id from './catalogs/id';
import hi from './catalogs/hi';
import pl from './catalogs/pl';

export type Translations = typeof en;

export const translations = {
  es,
  en,
  pt,
  fr,
  it,
  de,
  ru,
  ar,
  ja,
  ko,
  'zh-Hans': zhHans,
  'zh-Hant': zhHant,
  tr,
  id,
  hi,
  pl,
} satisfies Record<SupportedLocale, Translations>;
