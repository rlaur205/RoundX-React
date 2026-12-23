import { EditorialTabs } from '@/components/ui/Editorial';
import { useI18n } from '@/i18n/I18nContext';

export function RoundSelector({ roundNumbers, selectedRound, activeRound, onSelect }: {
  roundNumbers: number[];
  selectedRound: number | 'all';
  activeRound?: number;
  onSelect: (round: number | 'all') => void;
}) {
  const { t } = useI18n();
  const rounds = roundNumbers.map((round) => ({
    id: round,
    label: `R${round}`,
    spoken: `${t.home.round} ${round}${activeRound === round ? `, ${t.common.liveDelayed}` : ''}`,
    live: activeRound === round,
  }));
  return <EditorialTabs scroll label={t.fight.statsTitle} selected={selectedRound} onSelect={onSelect}
    options={[{ id: 'all', label: t.common.total, spoken: t.fight.cumulativeLabel }, ...rounds]} />;
}
