import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { FightPortraits } from '@/components/fights/FightPortraits';
import { AppIcon } from '@/components/ui/AppIcon';
import { useLiveClock } from '@/hooks/useLiveClock';
import { translateApiLabel } from '@/i18n/api-labels';
import { formatCount } from '@/i18n/counts';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, typography } from '@/theme/tokens';
import type { Fight, Fighter } from '@/types/mma';
import { formatClock, formatDigits, formatFighterFullName, formatRecord } from '@/utils/formatters';

export function EventMainBoutCard({ fight, redFighter, blueFighter, onPress, divisionLabel, resultLabel, cornerValues, credits }: {
  fight: Fight;
  redFighter: Fighter;
  blueFighter: Fighter;
  divisionLabel?: string | null;
  resultLabel?: string;
  cornerValues?: readonly [string | null, string | null];
  credits?: React.ReactNode;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { locale, formatLocale, t } = useI18n();
  const live = fight.status === 'live';
  const clock = useLiveClock(fight.clockSecondsRemaining, live);
  const division = divisionLabel ?? (fight.division ? t.divisions[fight.division] : translateApiLabel(fight.weightClass, t));
  const result = fight.result;
  const method = result?.method ? t.methods[result.method] : translateApiLabel(result?.methodLabel, t);
  const outcome = result?.winnerCorner === 'red' ? redFighter : result?.winnerCorner === 'blue' ? blueFighter : null;
  const meta = live
    ? [t.common.liveDelayed, fight.currentRound != null ? formatDigits(`R${fight.currentRound}`, formatLocale) : null, formatClock(clock, formatLocale)]
    : result ? [outcome ? `${t.fight.winner} · ${outcome.lastName}` : t.common.final,
      method, result.round != null ? formatDigits(`R${result.round}`, formatLocale) : null, result.time && formatDigits(result.time, formatLocale)]
    : [fight.status === 'cancelled' ? t.common.cancelled : fight.scheduledRounds ? formatCount(fight.scheduledRounds ?? 0, 'rounds', locale, formatLocale, t) : null];

  return (
    <Pressable accessibilityRole="button" accessibilityHint={t.home.viewFight} onPress={onPress}
      style={({ pressed }) => [styles.feature, { backgroundColor: pressed ? colors.surfacePressed : colors.surface, borderColor: colors.border }]}>
      <FightPortraits red={redFighter} blue={blueFighter} />
      <View style={styles.names}>
        {([{ fighter: redFighter, color: colors.redCorner }, { fighter: blueFighter, color: colors.blueCorner }]).map(({ fighter, color }, index) => (
          <View key={index} style={styles.corner}>
            <View style={[styles.cornerMark, { backgroundColor: color }]} />
            <View style={styles.copy}>
              <Text style={[editorial.section, styles.name, { color: colors.textPrimary }]}>{formatFighterFullName(fighter)}</Text>
              {(!cornerValues || cornerValues[index] !== null) ? <Text style={[typography.caption, { color: colors.textSecondary }]}>{cornerValues ? cornerValues[index] : formatRecord(fighter.record, formatLocale)}</Text> : null}
            </View>
          </View>
        ))}
      </View>
      <View style={styles.details}>
        <View style={styles.copy}>
          {division || fight.isTitleFight ? (
            <Text style={[editorial.label, { color: colors.textMuted }]}>{[division, fight.isTitleFight && t.common.titleFight].filter(Boolean).join(' / ')}</Text>
          ) : null}
          {(resultLabel || meta.some(Boolean)) ? <Text style={[typography.caption, { color: live ? colors.redCorner : colors.textSecondary }]}>{resultLabel ?? meta.filter(Boolean).join(' · ')}</Text> : null}
        </View>
        <AppIcon name="arrowUpRight" color={colors.accent} size={18} />
      </View>
      {credits}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  feature: { borderWidth: StyleSheet.hairlineWidth, padding: 8, gap: 8, borderRadius: radii.lg, borderCurve: 'continuous' },
  names: { flexDirection: 'row', gap: 8, paddingHorizontal: 5 },
  corner: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'stretch', gap: 6 },
  cornerMark: { width: 3, borderRadius: radii.xs, marginVertical: 3 },
  name: { fontSize: 16, lineHeight: 21, letterSpacing: -0.25 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 5, paddingBottom: 4 },
  copy: { flex: 1, gap: 3 },
});
