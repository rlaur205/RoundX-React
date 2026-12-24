import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { translateApiLabel } from '@/i18n/api-labels';
import { formatCount } from '@/i18n/counts';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, typography } from '@/theme/tokens';
import type { Fight, Fighter } from '@/types/mma';
import { formatClock, formatFighterFullName, formatNumber, formatRecord } from '@/utils/formatters';
import { LiveMark, TitleMark, WinnerMark } from './FightMarks';
import { FightPortraits } from './FightPortraits';
import { RoundProgress } from './RoundProgress';
import { ScoreValue } from './ScoreValue';

export function BroadcastMatchup({ fight, red, blue, reduced, onOpenFighter, wrestling, credits }: {
  fight: Fight;
  red: Fighter;
  blue: Fighter;
  reduced: boolean;
  wrestling?: { division: string | null; values: readonly [string | null, string | null]; summary: string; points: string };
  credits?: React.ReactNode;
  onOpenFighter: (id: string) => void;
}) {
  const { colors } = useTheme();
  const { locale, formatLocale, t } = useI18n();
  const live = fight.status === 'live';
  const division = wrestling ? wrestling.division : fight.division ? t.divisions[fight.division] : translateApiLabel(fight.weightClass, t);
  const status = { live: null, upcoming: t.common.upcoming, completed: t.common.final, cancelled: t.common.cancelled, unknown: null }[fight.status];
  const corners = [{ fighter: red, id: 'red', label: t.fight.redCorner, color: colors.redCorner },
    { fighter: blue, id: 'blue', label: t.fight.blueCorner, color: colors.blueCorner }] as const;

  return (
    <View style={styles.container}>
      <View style={styles.meta}>
        {division ? <Text style={[typography.bodyMedium, { color: colors.textPrimary, flexShrink: 1 }]}>{division}</Text> : null}
        {fight.isTitleFight ? <TitleMark color={colors.gold} /> : null}
        {status ? <Text style={[editorial.label, styles.status, { color: colors.textSecondary, backgroundColor: colors.surfaceElevated }]}>{status}</Text> : null}
        {live ? <LiveMark ink={colors.redCorner} accent={colors.redCorner} style={styles.status} /> : null}
      </View>
      <FightPortraits red={red} blue={blue} size="detail" onOpenFighter={onOpenFighter} />
      {credits}
      <View style={styles.matchup}>
        {corners.map(({ fighter, id, label, color }, index) => {
          const winner = fight.result?.winnerCorner === id;
          const record = wrestling ? wrestling.values[index] : formatRecord(fighter.record, formatLocale);
          const metric = wrestling ? wrestling.points : t.fight.record;
          return (
            <Pressable key={id} accessible disabled={!fighter.id} accessibilityRole={fighter.id ? 'button' : undefined}
              accessibilityLabel={`${formatFighterFullName(fighter)}, ${label}${record ? `, ${metric} ${record}` : ''}${winner ? `, ${t.fight.winner}` : ''}`}
              onPress={() => onOpenFighter(fighter.id)}
              style={({ pressed }) => [styles.corner, {
                backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              }]}>
              <View style={styles.cornerLabel}>
                <View style={[styles.cornerMark, { backgroundColor: color }]} />
                <Text style={[editorial.label, { color, flexShrink: 1 }]}>{label}</Text>
              </View>
              <Text style={[editorial.headline, styles.name, { color: colors.textPrimary }]}>{formatFighterFullName(fighter)}</Text>
              <View style={styles.record}>
                {winner ? <WinnerMark color={color} ink={colors.winnerInk} /> : null}
                {record !== null ? (wrestling
                  ? <ScoreValue value={record} reduced={reduced} style={[typography.displayClock, { color }]} />
                  : <Text style={[typography.caption, { color: colors.textSecondary }]}>{record}</Text>) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      {wrestling?.summary ? <View style={[styles.score, { backgroundColor: colors.surface }]}>
        <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>{wrestling.summary}</Text>
      </View> : null}
      {!wrestling && (live || (fight.status === 'upcoming' && fight.scheduledRounds != null)) ? (
        <View style={[styles.score, { backgroundColor: colors.surface }]}>
          <Text style={[editorial.label, styles.scoreLabel, { color: colors.textSecondary }]}>
            {live && fight.currentRound != null
              ? `${t.home.round} ${formatNumber(fight.currentRound, formatLocale)}`
              : fight.scheduledRounds ? formatCount(fight.scheduledRounds ?? 0, 'rounds', locale, formatLocale, t) : t.common.liveDelayed}
          </Text>
          <RoundProgress current={live ? fight.currentRound : null} total={fight.scheduledRounds}
            ink={colors.textSecondary} accent={colors.redCorner} reduced={reduced} />
          {live ? <ScoreValue value={formatClock(fight.clockSecondsRemaining, formatLocale)}
            style={[editorial.number, { color: colors.textPrimary }]} reduced={reduced} /> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  meta: { paddingVertical: 4, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  status: { marginStart: 'auto', paddingHorizontal: 7, paddingVertical: 3, borderRadius: radii.pill, overflow: 'hidden' },
  matchup: { flexDirection: 'row', gap: 9 },
  corner: { flex: 1, minWidth: 0, borderRadius: radii.inner, padding: 9, gap: 4, minHeight: 48 },
  cornerLabel: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  cornerMark: { width: 6, height: 6, borderRadius: 3 },
  name: { fontSize: 19, lineHeight: 24, letterSpacing: -0.3 },
  record: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  score: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', padding: 10, gap: 6, borderRadius: radii.inner },
  scoreLabel: { flexShrink: 1 },
});
