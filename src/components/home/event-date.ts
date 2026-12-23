import type { SupportedLocale } from '@/i18n/translations';

export function eventDateParts(iso: string | null, locale: SupportedLocale, timeZone?: string) {
  const date = iso && new Date(iso);
  if (!date || !Number.isFinite(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone }).formatToParts(date);
  const day = parts.find(({ type }) => type === 'day')?.value ?? '';
  const month = (parts.find(({ type }) => type === 'month')?.value ?? '').replace('.', '').toLocaleUpperCase(locale);
  return { day, month };
}
