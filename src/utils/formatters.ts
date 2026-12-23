import type { Fighter, FighterRecord, FighterRoundStats, RoundBreakdown } from '@/types/mma';

const numberFormats = new Map<string, Intl.NumberFormat>();
const dateFormats = new Map<string, Intl.DateTimeFormat>();

function numberFormat(locale: string, options: Intl.NumberFormatOptions) {
  const key = locale + JSON.stringify(options);
  const cached = numberFormats.get(key);
  if (cached) return cached;
  const formatter = new Intl.NumberFormat(locale, options);
  numberFormats.set(key, formatter);
  return formatter;
}

export function formatNumber(value: number | null | undefined, locale: string, digits?: number): string {
  return value == null ? '—' : numberFormat(locale, digits === undefined ? {} : {
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  }).format(value);
}

export function formatPercent(value: number | null | undefined, locale: string): string {
  return value == null ? '—' : numberFormat(locale, { style: 'percent', maximumFractionDigits: 2 }).format(value / 100);
}

export function formatDigits(value: string, locale: string): string {
  const formatter = numberFormat(locale, { useGrouping: false });
  const sample = formatter.format(0);
  const localized = sample === '0' ? value : value.replace(/[0-9]/g, (digit) => formatter.format(Number(digit)));
  // Keep the parts of a round, timecode or record in their original order in Arabic text.
  return /^ar(?:-|$)/i.test(locale) && (/[·:+'"-]/.test(value) || /^R\d|\dR$/.test(value))
    ? `\u2066${localized.replace(/[·-]/g, (separator) => `\u200E${separator}\u200E`)}\u2069` : localized;
}

export function formatRecord(record: FighterRecord, locale?: string): string {
  const results = [record.wins, record.losses, record.draws];
  if (results.every((value) => value === null)) return '—';
  const label = results.map((value) => formatValue(value)).join('-');
  return locale ? formatDigits(label, locale) : label;
}

export function formatFighterFullName(fighter: Pick<Fighter, 'name' | 'firstName' | 'lastName'>): string {
  return fighter.name ?? [fighter.firstName, fighter.lastName].filter(Boolean).join(' ');
}

export function formatFighterShortName(fighter: Fighter): string {
  return fighter.firstName && fighter.lastName ? `${fighter.firstName.charAt(0)}. ${fighter.lastName}` : formatFighterFullName(fighter);
}

export function formatInitials(fighter: Pick<Fighter, 'firstName' | 'lastName'>): string {
  return `${fighter.firstName.charAt(0)}${fighter.lastName.charAt(0)}`.toUpperCase();
}

export function formatValue(value: number | string | null | undefined, suffix = '', locale?: string): string {
  return value == null ? '—' : (locale && typeof value === 'number' ? formatNumber(value, locale) : String(value)) + suffix;
}

export function formatClock(totalSeconds: number | null | undefined, locale?: string): string {
  if (totalSeconds == null) return '—';
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  const time = `${mins}:${secs.toString().padStart(2, '0')}`;
  return locale ? formatDigits(time, locale) : time;
}

function eventDateFormatter(locale: string, options: Intl.DateTimeFormatOptions) {
  const key = locale + JSON.stringify(options);
  const cached = dateFormats.get(key);
  if (cached) return cached;
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat(locale, options);
  } catch (error) {
    if (!options.timeZone || !(error instanceof RangeError)) throw error;
    formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
  }
  if (dateFormats.size >= 64) dateFormats.delete(dateFormats.keys().next().value ?? '');
  dateFormats.set(key, formatter);
  return formatter;
}

export function formatPct(landed: number | null, attempted: number | null): number | null {
  if (landed === null || attempted === null || attempted <= 0) return null;
  return Math.round((landed / attempted) * 100);
}

export function formatEventDate(dateIso: string | null, locale: string, timeZone?: string): string {
  const date = dateIso ? new Date(dateIso) : null;
  if (!date || !Number.isFinite(date.getTime())) return '—';
  return eventDateFormatter(locale, {
    calendar: 'gregory', weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone,
  }).format(date);
}

export function formatEventTime(dateIso: string | null, locale: string, timeZone?: string): string {
  const date = dateIso ? new Date(dateIso) : null;
  if (!date || !Number.isFinite(date.getTime())) return '—';
  return eventDateFormatter(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
    timeZoneName: timeZone ? 'short' : undefined,
  }).format(date);
}

export function formatHistoryDate(dateIso: string | null, locale: string): string {
  const date = dateIso ? new Date(dateIso) : null;
  if (!date || !Number.isFinite(date.getTime())) return '—';
  const dateOnly = dateIso?.length === 10;
  return eventDateFormatter(locale, {
    calendar: 'gregory',
    month: 'short',
    year: 'numeric',
    timeZone: dateOnly ? 'UTC' : undefined,
  }).format(date);
}

export function getMonthKey(dateIso: string | null, timeZone?: string): string {
  const date = dateIso ? new Date(dateIso) : null;
  if (!date || !Number.isFinite(date.getTime())) return '—';
  const parts = eventDateFormatter('en-US', { month: '2-digit', year: 'numeric', timeZone }).formatToParts(date);
  const year = parts.find(({ type }) => type === 'year')?.value;
  const month = parts.find(({ type }) => type === 'month')?.value;
  return `${year}-${month}`;
}

export function formatMonthYear(dateIso: string | null, locale: string, timeZone?: string): string {
  const date = dateIso ? new Date(dateIso) : null;
  if (!date || !Number.isFinite(date.getTime())) return '—';
  const raw = eventDateFormatter(locale, {
    calendar: 'gregory',
    month: 'long',
    year: 'numeric',
    timeZone,
  }).format(date);
  return raw.charAt(0).toLocaleUpperCase(locale) + raw.slice(1);
}

export function formatCmToFeetInches(cm: number | null, locale?: string): string {
  if (cm === null) return '—';
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  const height = `${feet}'${inches}"`;
  return locale ? formatDigits(height, locale) : height;
}

export function sumKnown(values: readonly (number | null | undefined)[]): number | null {
  let total = 0;
  if (!values.length) return null;
  for (const value of values) {
    if (value == null) return null;
    total += value;
  }
  return total;
}

export const missingRoundStats: FighterRoundStats = {
  totalStrikesLanded: null, totalStrikesAttempted: null, sigStrikesLanded: null,
  sigStrikesAttempted: null, takedownsLanded: null, takedownsAttempted: null,
  knockdowns: null, subAttempts: null, controlTimeSeconds: null,
  sigStrikesTarget: { head: null, body: null, leg: null },
};

export function sumRoundStats(rounds: RoundBreakdown[]): {
  red: FighterRoundStats;
  blue: FighterRoundStats;
} {
  const sum = (corner: 'red' | 'blue'): FighterRoundStats => {
    const add = (key: Exclude<keyof FighterRoundStats, 'sigStrikesTarget'>) =>
      sumKnown(rounds.map((round) => round[corner]?.[key]));
    const addTarget = (key: keyof FighterRoundStats['sigStrikesTarget']) =>
      sumKnown(rounds.map((round) => round[corner]?.sigStrikesTarget[key]));
    return {
      totalStrikesLanded: add('totalStrikesLanded'),
      totalStrikesAttempted: add('totalStrikesAttempted'),
      sigStrikesLanded: add('sigStrikesLanded'),
      sigStrikesAttempted: add('sigStrikesAttempted'),
      takedownsLanded: add('takedownsLanded'),
      takedownsAttempted: add('takedownsAttempted'),
      knockdowns: add('knockdowns'),
      subAttempts: add('subAttempts'),
      controlTimeSeconds: add('controlTimeSeconds'),
      sigStrikesTarget: { head: addTarget('head'), body: addTarget('body'), leg: addTarget('leg') },
    };
  };
  return { red: sum('red'), blue: sum('blue') };
}

export function eventDateParts(iso: string | null, locale: string, timeZone?: string) {
  const date = iso && new Date(iso);
  if (!date || !Number.isFinite(date.getTime())) return null;
  const parts = eventDateFormatter(locale, { calendar: 'gregory', weekday: 'short', day: 'numeric', month: 'short', timeZone }).formatToParts(date);
  const day = parts.find(({ type }) => type === 'day')?.value ?? '';
  const month = (parts.find(({ type }) => type === 'month')?.value ?? '').replace('.', '').toLocaleUpperCase(locale);
  const weekday = (parts.find(({ type }) => type === 'weekday')?.value ?? '').replace('.', '').toLocaleUpperCase(locale);
  return { day, month, weekday };
}
