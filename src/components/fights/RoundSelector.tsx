import { EditorialTabs } from '@/components/ui/Editorial';
import { formatNumber } from '@/utils/formatters';
import { useI18n } from '@/i18n/I18nContext';

export function RoundSelector({ roundNumbers, selectedRound, activeRound, onSelect }: {
  roundNumbers: number[];
  selectedRound: number | 'all';
  activeRound?: number;
  onSelect: (round: number | 'all') => void;
}) {
  const { t, formatLocale } = useI18n();
  const rounds = roundNumbers.map((round) => ({
    id: round,
    label: `R${formatNumber(round, formatLocale)}`,
    spoken: `${t.home.round} ${formatNumber(round, formatLocale)}${activeRound === round ? `, ${t.common.liveDelayed}` : ''}`,
    live: activeRound === round,
  }));
  return <EditorialTabs scroll label={t.fight.statsTitle} selected={selectedRound} onSelect={onSelect}
    options={[{ id: 'all', label: t.common.total, spoken: t.fight.cumulativeLabel }, ...rounds]} />;
}
