import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { AppIcon } from '@/components/ui/AppIcon';
import { useLiveClock } from '@/hooks/useLiveClock';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, typography } from '@/theme/tokens';
import type { Fight, Fighter } from '@/types/mma';
import { formatClock, formatFighterFullName, formatRecord } from '@/utils/formatters';

export const FightCardRow = memo(function FightCardRow({ fight, redFighter, blueFighter, first, onPress }: {
  fight: Fight;
  redFighter: Fighter;
  blueFighter: Fighter;
  first?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const live = fight.status === 'live';
  const clock = useLiveClock(fight.clockSecondsRemaining, live);
  const division = fight.division ? t.divisions[fight.division] : fight.weightClass;
  const role = fight.isMainEvent ? t.common.mainEvent : fight.isCoMainEvent ? t.common.coMainEvent : null;
  const result = fight.result;
  const method = result?.method ? t.methods[result.method] : result?.methodLabel;
  const roundTime = result ? [result.round != null ? `R${result.round}` : null, result.time].filter(Boolean).join(' · ') : null;
  const status = {
    live: [t.common.liveDelayed, fight.currentRound != null ? `R${fight.currentRound}` : null, formatClock(clock)].filter(Boolean).join(' · '),
    completed: [method || t.common.final, roundTime].filter(Boolean).join(' · '),
    cancelled: t.common.cancelled,
    upcoming: fight.scheduledRounds ? `${fight.scheduledRounds} ${t.home.roundsLower}` : t.common.upcoming,
    unknown: null,
  }[fight.status];

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, !first && styles.separator, {
      borderColor: colors.separator, backgroundColor: pressed ? colors.surfacePressed : 'transparent',
    }]}>
      <View style={styles.meta}>
        <Text style={[editorial.label, styles.division, { color: colors.textSecondary }]}>
          {[role, division, fight.isTitleFight ? t.common.titleFight : null].filter(Boolean).join(' / ')}
        </Text>
        <AppIcon name="chevronRight" size={15} color={colors.textMuted} />
      </View>
      {([{ fighter: redFighter, corner: 'red' }, { fighter: blueFighter, corner: 'blue' }] as const).map(({ fighter, corner }) => {
        const won = result?.winnerCorner === corner;
        return (
          <View key={corner} style={styles.fighter}>
            <FighterAvatar fighter={fighter} size={33} corner={corner} />
            <Text style={[typography.fighterName, styles.name, { color: colors.textPrimary }]}>{formatFighterFullName(fighter)}</Text>
            <Text style={[typography.caption, styles.record, { color: won ? colors.success : colors.textMuted }]}>
              {won ? t.common.win : formatRecord(fighter.record)}
            </Text>
          </View>
        );
      })}
      {status ? <Text style={[typography.caption, { color: live ? colors.redCorner : colors.textSecondary }]}>{status}</Text> : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { paddingVertical: 10, paddingHorizontal: 12, gap: 5 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth },
  meta: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 },
  division: { flexShrink: 1 },
  fighter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1 },
  record: { maxWidth: '35%', textAlign: 'right' },
});
