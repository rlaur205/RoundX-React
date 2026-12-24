import { translateApiLabel } from '../i18n/api-labels';
import type { Translations } from '../i18n/translations';
import type { FighterComparison } from '../services/mmaProvider';
import { formatCmToFeetInches, formatRecord, formatValue } from './formatters';

const unknown = '—';

export function formatComparisonHeight(
  value: number | null | undefined, locale: string, measurementSystem: 'metric' | 'us' | 'uk' | null,
) {
  if (value == null) return null;
  if (measurementSystem === 'us' || measurementSystem === 'uk') return formatCmToFeetInches(value, locale);
  const cm = formatValue(value, ' cm', locale);
  return measurementSystem === 'metric' ? cm : `${cm} (${formatCmToFeetInches(value, locale)})`;
}

export function formatDivisionLimit(
  pounds: number | null, locale: string, measurementSystem: 'metric' | 'us' | 'uk' | null,
) {
  if (pounds == null) return null;
  if (measurementSystem !== 'metric') return formatValue(pounds, ' lb', locale);
  const kilograms = Math.round(pounds * 0.45359237 * 10) / 10;
  return formatValue(kilograms, ' kg', locale);
}

export function fightComparisonRows(
  red: FighterComparison | undefined, blue: FighterComparison | undefined, locale: string, t: Translations,
  measurementSystem: 'metric' | 'us' | 'uk' | null = null,
) {
  const stance = (value: string | null | undefined) => {
    const label = value?.trim();
    return label && !/^[-–—]+$/.test(label) ? translateApiLabel(label, t) ?? unknown : unknown;
  };
  const imperial = measurementSystem === 'us' || measurementSystem === 'uk';
  const height = (value: number | null | undefined) => formatComparisonHeight(value, locale, measurementSystem) ?? unknown;
  const reach = (value: number | null | undefined) => imperial && value != null
    ? formatValue(Math.round(value / 2.54), '"', locale) : formatValue(value, ' cm', locale);
  const row = (label: string, redValue: string, blueValue: string,
    redMeasure?: number | null, blueMeasure?: number | null) => ({
    label,
    red: redValue,
    blue: blueValue,
    redAdv: redMeasure != null && blueMeasure != null && redMeasure > blueMeasure,
    blueAdv: redMeasure != null && blueMeasure != null && blueMeasure > redMeasure,
  });

  return [
    row(t.fight.record, red ? formatRecord(red.record, locale) : unknown, blue ? formatRecord(blue.record, locale) : unknown),
    row(t.fight.age, formatValue(red?.age, '', locale), formatValue(blue?.age, '', locale)),
    row(t.fight.height, height(red?.heightCm), height(blue?.heightCm), red?.heightCm, blue?.heightCm),
    row(t.fight.reach, reach(red?.reachCm), reach(blue?.reachCm), red?.reachCm, blue?.reachCm),
    row(t.fight.stance, stance(red?.stance), stance(blue?.stance)),
  ].filter((item) => item.red !== unknown || item.blue !== unknown);
}
