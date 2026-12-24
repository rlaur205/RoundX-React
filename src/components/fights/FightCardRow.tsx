import { memo } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { useLiveClock } from '@/hooks/useLiveClock';
import { translateApiLabel } from '@/i18n/api-labels';
import { formatCount } from '@/i18n/counts';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { radii, spacing, typography } from '@/theme/tokens';
import type { Fight, Fighter } from '@/types/mma';
import { formatClock, formatDigits, formatNumber, formatFighterFullName, formatRecord } from '@/utils/formatters';

import { WinnerBadge } from './FightMarks';

export const FightCardRow = memo(function FightCardRow({ fight, redFighter, blueFighter, first, onPress, wrestling, credits }: {
  fight: Fight;
  redFighter: Fighter;
  blueFighter: Fighter;
  first?: boolean;
  wrestling?: { division: string | null; method: string | null; score: string | null; period: string | null; clock: string | null };
  credits?: React.ReactNode;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { locale, formatLocale, t } = useI18n();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 235;
  const recordWidth = Math.max(44, Math.ceil(28 * fontScale + 8));
  const live = fight.status === 'live';
  const clock = useLiveClock(fight.clockSecondsRemaining, live);
  const division = wrestling ? wrestling.division : fight.division ? t.divisions[fight.division] : translateApiLabel(fight.weightClass, t);
  const role = fight.isMainEvent ? t.common.mainEvent : fight.isCoMainEvent ? t.common.coMainEvent : null;
  const result = fight.result;
  const completed = fight.status === 'completed';
  const method = result?.method ? t.methods[result.method] : translateApiLabel(result?.methodLabel, t);
  const round = live ? fight.currentRound : completed ? result?.round : null;
  const digits = wrestling ? wrestling.score : live ? formatClock(clock, formatLocale)
    : round != null ? formatDigits(`R${round}`, formatLocale)
    : fight.status === 'upcoming' && fight.scheduledRounds != null ? formatDigits(`${fight.scheduledRounds}R`, formatLocale) : null;
  const status = {
    live: t.common.liveDelayed,
    completed: wrestling?.method || method || t.common.final,
    cancelled: t.common.cancelled,
    upcoming: t.common.upcoming,
    unknown: null,
  }[fight.status];
  const detail = wrestling ? [wrestling.period, wrestling.clock].filter(Boolean).join(' · ') : live && round != null ? formatDigits(`R${round}`, formatLocale) : completed && result?.time ? formatDigits(result.time, formatLocale) : null;
  const hasOutcome = Boolean(status || digits || detail);
  const corners = [
    { fighter: redFighter, corner: 'red', color: colors.redCorner },
    { fighter: blueFighter, corner: 'blue', color: colors.blueCorner },
  ] as const;
  const winner = corners.find(({ corner }) => corner === result?.winnerCorner)?.fighter;
  const title = fight.isTitleFight ? t.common.titleFight : null;
  const roundLabel = round != null ? `${t.home.round} ${formatNumber(round, formatLocale)}`
    : digits && !live ? formatCount(fight.scheduledRounds ?? 0, 'rounds', locale, formatLocale, t) : null;
  const accessibilityLabel = [
    `${formatFighterFullName(redFighter)} ${t.common.vs} ${formatFighterFullName(blueFighter)}`,
    division, role, title, winner && `${t.fight.winner}: ${formatFighterFullName(winner)}`,
    status, roundLabel, live ? digits : detail,
  ].filter(Boolean).join(', ');

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel}
      accessibilityHint={t.home.viewFight} onPress={onPress}
      style={({ pressed }) => [styles.row, !first && styles.separator, {
        borderColor: colors.separator, backgroundColor: pressed ? colors.surfacePressed : 'transparent',
      }]}>
      {division || role || title ? (
        <View style={styles.meta}>
          {division ? <Text style={[typography.micro, styles.division, { color: colors.textMuted }]}>{division}</Text> : null}
          {role ? <Text style={[typography.micro, styles.tag, { color: colors.accent }]}>{role}</Text> : null}
          {title ? (
            <Text style={[typography.micro, styles.tag, styles.title, { backgroundColor: colors.goldSurface, color: colors.gold }]}>
              {title}
            </Text>
          ) : null}
        </View>
      ) : null}
      <View style={[styles.body, stacked && styles.stackedBody]}>
        <View style={styles.fighters}>
          {corners.map(({ fighter, corner, color }) => {
            const won = result?.winnerCorner === corner;
            return (
              <View key={corner} style={styles.fighter}>
                <View style={[styles.corner, { backgroundColor: color }]} />
                <FighterAvatar fighter={fighter} size={28} />
                <Text style={[typography.fighterName, styles.name,
                  { color: winner && !won ? colors.textSecondary : colors.textPrimary }]}>
                  {formatFighterFullName(fighter)}
                </Text>
                <View style={[styles.recordColumn, { width: recordWidth }]}>
                  {won ? <WinnerBadge /> : (
                    <Text style={[typography.micro, typography.tabular, styles.record, { color: colors.textMuted }]}>
                      {wrestling ? null : formatRecord(fighter.record, formatLocale)}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
        {!stacked || hasOutcome ? (
          <View style={[styles.outcome, stacked && styles.stackedOutcome,
            hasOutcome && { borderColor: colors.separator, borderStartWidth: stacked ? 0 : StyleSheet.hairlineWidth }]}>
            {completed || live ? (
              <Text style={[typography.micro, styles.outcomeText, { color: live ? colors.redCorner : colors.textSecondary }]}>{status}</Text>
            ) : null}
            {digits ? <Text style={[typography.displayRank, styles.outcomeText, { color: colors.textPrimary }]}>{digits}</Text> : null}
            {detail || (!completed && !live && status) ? (
              <Text style={[typography.micro, typography.tabular, styles.outcomeText, { color: colors.textMuted }]}>{detail || status}</Text>
            ) : null}
          </View>
        ) : null}
      </View>
      {credits}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { paddingVertical: spacing.md, paddingHorizontal: spacing.md, gap: spacing.sm },
  separator: { borderTopWidth: StyleSheet.hairlineWidth },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm, rowGap: spacing.xs },
  division: { flexGrow: 1, flexShrink: 1 },
  tag: { flexShrink: 1 },
  title: { paddingHorizontal: spacing.xs + 2, paddingVertical: spacing.xxs, borderRadius: radii.xs, overflow: 'hidden' },
  body: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stackedBody: { flexDirection: 'column', alignItems: 'stretch' },
  fighters: { flexGrow: 1, flexShrink: 1, minWidth: 0, gap: spacing.xs + 2 },
  fighter: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  corner: { width: 3, height: 20, borderRadius: radii.xs },
  name: { flex: 1, minWidth: 0 },
  recordColumn: { alignItems: 'flex-end' },
  record: { width: '100%', textAlign: 'right' },
  outcome: { width: '31%', paddingStart: spacing.sm, alignItems: 'center', gap: spacing.xxs },
  stackedOutcome: { width: '100%', paddingStart: 0 },
  outcomeText: { width: '100%', textAlign: 'center' },
});
