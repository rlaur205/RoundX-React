import { translateApiLabel } from '../i18n/api-labels';
import type { Translations } from '../i18n/translations';
import type { FighterComparison } from '../services/mmaProvider';
import { formatCmToFeetInches, formatRecord, formatValue } from './formatters';

const unknown = '—';

export function fightComparisonRows(
  red: FighterComparison | undefined, blue: FighterComparison | undefined, locale: string, t: Translations,
) {
  const stance = (value: string | null | undefined) => {
    const label = value?.trim();
    return label && !/^[-–—]+$/.test(label) ? translateApiLabel(label, t) ?? unknown : unknown;
  };
  const height = (value: number | null | undefined) => value == null ? unknown
    : `${formatValue(value, ' cm', locale)} (${formatCmToFeetInches(value, locale)})`;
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
    row(t.fight.reach, formatValue(red?.reachCm, ' cm', locale), formatValue(blue?.reachCm, ' cm', locale), red?.reachCm, blue?.reachCm),
    row(t.fight.stance, stance(red?.stance), stance(blue?.stance)),
  ].filter((item) => item.red !== unknown || item.blue !== unknown);
}
