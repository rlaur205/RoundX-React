import type { SupportedLocale } from '@/i18n/translations';
import type { Fighter, FighterRecord, FighterRoundStats, RoundBreakdown } from '@/types/mma';

export function formatRecord(record: FighterRecord): string {
  return `${record.wins}-${record.losses}-${record.draws}`;
}

export function formatFighterFullName(fighter: Fighter): string {
  return `${fighter.firstName} ${fighter.lastName}`;
}

export function formatFighterShortName(fighter: Fighter): string {
  return `${fighter.firstName.charAt(0)}. ${fighter.lastName}`;
}

export function formatInitials(fighter: Fighter): string {
  return `${fighter.firstName.charAt(0)}${fighter.lastName.charAt(0)}`.toUpperCase();
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatPct(landed: number, attempted: number): number {
  if (attempted <= 0) return 0;
  return Math.round((landed / attempted) * 100);
}

export function formatEventDate(dateIso: string, locale: SupportedLocale): string {
  const date = new Date(dateIso);
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatEventTime(dateIso: string, locale: SupportedLocale): string {
  const date = new Date(dateIso);
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatHistoryDate(dateIso: string, locale: SupportedLocale): string {
  const date = new Date(dateIso);
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getMonthKey(dateIso: string): string {
  const date = new Date(dateIso);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatMonthYear(dateIso: string, locale: SupportedLocale): string {
  const date = new Date(dateIso);
  const raw = new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function formatCmToFeetInches(cm: number): string {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}"`;
}

export function sumRoundStats(rounds: RoundBreakdown[]): {
  red: FighterRoundStats;
  blue: FighterRoundStats;
} {
  const empty = (): FighterRoundStats => ({
    totalStrikesLanded: 0,
    totalStrikesAttempted: 0,
    sigStrikesLanded: 0,
    sigStrikesAttempted: 0,
    takedownsLanded: 0,
    takedownsAttempted: 0,
    knockdowns: 0,
    subAttempts: 0,
    controlTimeSeconds: 0,
    sigStrikesTarget: { head: 0, body: 0, leg: 0 },
  });

  const red = empty();
  const blue = empty();

  for (const r of rounds) {
    accumulate(red, r.red);
    accumulate(blue, r.blue);
  }

  return { red, blue };
}

function accumulate(target: FighterRoundStats, source: FighterRoundStats): void {
  target.totalStrikesLanded += source.totalStrikesLanded;
  target.totalStrikesAttempted += source.totalStrikesAttempted;
  target.sigStrikesLanded += source.sigStrikesLanded;
  target.sigStrikesAttempted += source.sigStrikesAttempted;
  target.takedownsLanded += source.takedownsLanded;
  target.takedownsAttempted += source.takedownsAttempted;
  target.knockdowns += source.knockdowns;
  target.subAttempts += source.subAttempts;
  target.controlTimeSeconds += source.controlTimeSeconds;
  target.sigStrikesTarget.head += source.sigStrikesTarget.head;
  target.sigStrikesTarget.body += source.sigStrikesTarget.body;
  target.sigStrikesTarget.leg += source.sigStrikesTarget.leg;
}
