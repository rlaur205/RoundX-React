import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { LivePulseDot, StatusBadge } from '@/components/ui/Badge';
import { GroupedRow } from '@/components/ui/GroupedSection';
import { useLiveClock } from '@/hooks/useLiveClock';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import type { Fight, Fighter } from '@/types/mma';
import {
  formatClock,
  formatFighterFullName,
  formatRecord,
} from '@/utils/formatters';

interface FightCardRowProps {
  fight: Fight;
  redFighter: Fighter;
  blueFighter: Fighter;
  onPress: () => void;
  showDivider?: boolean;
}

export const FightCardRow = React.memo(function FightCardRow({
  fight,
  redFighter,
  blueFighter,
  onPress,
  showDivider = false,
}: FightCardRowProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const liveClock = useLiveClock(
    fight.clockSecondsRemaining,
    fight.status === 'live'
  );

  const redWon = fight.result?.winnerCorner === 'red';
  const blueWon = fight.result?.winnerCorner === 'blue';

  return (
    <GroupedRow
      onPress={onPress}
      showDivider={showDivider}
      dividerInset={spacing.lg}
      style={styles.rowCompact}
      accessibilityLabel={`${formatFighterFullName(redFighter)} ${t.common.vs} ${formatFighterFullName(blueFighter)}`}
    >
      <View style={styles.metaRow}>
        <Text style={[typography.micro, { color: colors.textMuted }]}>
          {(fight.division ? t.divisions[fight.division] : fight.weightClass ?? '—')}
        </Text>
        {fight.isMainEvent || fight.isCoMainEvent ? (
          <Text style={[typography.micro, { color: colors.accent }]}>
            {fight.isMainEvent ? t.common.mainEvent : t.common.coMainEvent}
          </Text>
        ) : null}
        {fight.isTitleFight ? <StatusBadge label={t.common.titleFight} variant="gold" /> : null}
      </View>

      <View style={styles.bodyRow}>
        <View style={styles.fightersCol}>
          <View style={styles.fighterLine}>
            <View style={[styles.cornerBar, { backgroundColor: colors.redCorner }]} />
            <View style={blueWon ? styles.dimAvatar : undefined}>
              <FighterAvatar fighter={redFighter} size={26} corner="red" />
            </View>
            <Text
              style={[
                typography.fighterName,
                {
                  color: blueWon ? colors.textMuted : colors.textPrimary,
                  flex: 1,
                },
              ]}
              numberOfLines={1}
            >
              {formatFighterFullName(redFighter)}
            </Text>
            {redWon ? (
              <View style={[styles.winPill, { backgroundColor: colors.successSubtle }]}>
                <Text style={[typography.micro, { color: colors.success }]}>
                  {t.common.win}
                </Text>
              </View>
            ) : (
              <Text
                style={[
                  typography.micro,
                  typography.tabular,
                  { color: colors.textMuted },
                ]}
              >
                {formatRecord(redFighter.record)}
              </Text>
            )}
          </View>

          <View style={styles.fighterLine}>
            <View style={[styles.cornerBar, { backgroundColor: colors.blueCorner }]} />
            <View style={redWon ? styles.dimAvatar : undefined}>
              <FighterAvatar fighter={blueFighter} size={26} corner="blue" />
            </View>
            <Text
              style={[
                typography.fighterName,
                {
                  color: redWon ? colors.textMuted : colors.textPrimary,
                  flex: 1,
                },
              ]}
              numberOfLines={1}
            >
              {formatFighterFullName(blueFighter)}
            </Text>
            {blueWon ? (
              <View style={[styles.winPill, { backgroundColor: colors.successSubtle }]}>
                <Text style={[typography.micro, { color: colors.success }]}>
                  {t.common.win}
                </Text>
              </View>
            ) : (
              <Text
                style={[
                  typography.micro,
                  typography.tabular,
                  { color: colors.textMuted },
                ]}
              >
                {formatRecord(blueFighter.record)}
              </Text>
            )}
          </View>
        </View>

        <View style={[styles.statusCol, { borderLeftColor: colors.separator }]}>
          {fight.status === 'live' ? (
            <>
              <View style={styles.liveInline}>
                <LivePulseDot size={6} />
                <Text style={[typography.micro, { color: colors.accent }]}>
                  {t.common.liveDelayed}{fight.currentRound == null ? '' : ` · R${fight.currentRound}`}
                </Text>
              </View>
              <Text style={[styles.statusDigits, { color: colors.textPrimary }]}>
                {formatClock(liveClock)}
              </Text>
            </>
          ) : fight.status === 'completed' && fight.result ? (
            <>
              <Text
                style={[typography.micro, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {fight.result.method ?? fight.result.methodLabel ?? '—'}
              </Text>
              <Text style={[styles.statusDigits, { color: colors.textPrimary }]}>
                {fight.result.round == null ? '—' : `R${fight.result.round}`}
              </Text>
              <Text
                style={[
                  typography.micro,
                  typography.tabular,
                  { color: colors.textMuted },
                ]}
              >
                {fight.result.time ?? '—'}
              </Text>
            </>
          ) : (
            <>
              <Text style={[styles.statusDigits, { color: colors.textPrimary }]}>
                {fight.scheduledRounds == null ? '—' : `${fight.scheduledRounds}R`}
              </Text>
              <Text
                style={[typography.micro, { color: colors.textMuted }]}
                numberOfLines={1}
              >
                {fight.status === 'upcoming' ? t.common.upcoming : fight.status === 'cancelled' ? t.common.cancelled : fight.status === 'completed' ? t.common.final : '—'}
              </Text>
            </>
          )}
        </View>
      </View>
    </GroupedRow>
  );
});

const styles = StyleSheet.create({
  rowCompact: {
    paddingVertical: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  fightersCol: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  fighterLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cornerBar: {
    width: 3,
    height: 18,
    borderRadius: radii.pill,
  },
  dimAvatar: {
    opacity: 0.62,
  },
  winPill: {
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 1,
    borderRadius: radii.xs,
  },
  statusCol: {
    minWidth: 80,
    flexShrink: 0,
    paddingLeft: spacing.md,
    borderLeftWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  liveInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statusDigits: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 18,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
});
