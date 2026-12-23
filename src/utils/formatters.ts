import type { SupportedLocale } from '@/i18n/translations';
import type { Fighter, FighterRecord, FighterRoundStats, RoundBreakdown } from '@/types/mma';

export function formatRecord(record: FighterRecord): string {
  const results = [record.wins, record.losses, record.draws];
  return results.every((value) => value === null) ? '—' : results.map((value) => formatValue(value)).join('-');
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

export function formatValue(value: number | string | null | undefined, suffix = ''): string {
  return value == null ? '—' : String(value) + suffix;
}

export function formatClock(totalSeconds: number | null | undefined): string {
  if (totalSeconds == null) return '—';
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatPct(landed: number | null, attempted: number | null): number | null {
  if (landed === null || attempted === null || attempted <= 0) return null;
  return Math.round((landed / attempted) * 100);
}

export function formatEventDate(dateIso: string | null, locale: SupportedLocale, timeZone?: string): string {
  const date = dateIso ? new Date(dateIso) : null;
  if (!date || !Number.isFinite(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone,
  }).format(date);
}

export function formatEventTime(dateIso: string | null, locale: SupportedLocale, timeZone?: string): string {
  const date = dateIso ? new Date(dateIso) : null;
  if (!date || !Number.isFinite(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
    timeZoneName: timeZone ? 'short' : undefined,
  }).format(date);
}

export function formatHistoryDate(dateIso: string | null, locale: SupportedLocale): string {
  const date = dateIso ? new Date(dateIso) : null;
  if (!date || !Number.isFinite(date.getTime())) return '—';
  const dateOnly = dateIso?.length === 10;
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: dateOnly ? 'UTC' : undefined,
  }).format(date);
}

export function getMonthKey(dateIso: string | null, timeZone?: string): string {
  const date = dateIso ? new Date(dateIso) : null;
  if (!date || !Number.isFinite(date.getTime())) return '—';
  const parts = new Intl.DateTimeFormat('en-US', { month: '2-digit', year: 'numeric', timeZone }).formatToParts(date);
  const year = parts.find(({ type }) => type === 'year')?.value;
  const month = parts.find(({ type }) => type === 'month')?.value;
  return `${year}-${month}`;
}

export function formatMonthYear(dateIso: string | null, locale: SupportedLocale, timeZone?: string): string {
  const date = dateIso ? new Date(dateIso) : null;
  if (!date || !Number.isFinite(date.getTime())) return '—';
  const raw = new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    month: 'long',
    year: 'numeric',
    timeZone,
  }).format(date);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function formatCmToFeetInches(cm: number | null): string {
  if (cm === null) return '—';
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}"`;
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
