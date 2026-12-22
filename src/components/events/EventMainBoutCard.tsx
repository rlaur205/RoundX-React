import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { AppIcon } from '@/components/ui/AppIcon';
import { LivePulseDot, StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { useLiveClock } from '@/hooks/useLiveClock';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import type { Fight, Fighter } from '@/types/mma';
import { formatClock, formatRecord, formatValue, sumRoundStats } from '@/utils/formatters';

interface EventMainBoutCardProps {
  fight: Fight;
  redFighter: Fighter;
  blueFighter: Fighter;
  onPress: () => void;
}

export function EventMainBoutCard({
  fight,
  redFighter,
  blueFighter,
  onPress,
}: EventMainBoutCardProps) {
  const { colors } = useTheme();
  const { locale, t } = useI18n();
  const liveClock = useLiveClock(
    fight.clockSecondsRemaining,
    fight.status === 'live'
  );

  const isLive = fight.status === 'live';
  const redWon = fight.result?.winnerCorner === 'red';
  const blueWon = fight.result?.winnerCorner === 'blue';

  const liveTotals =
    isLive && fight.roundStats.length > 0
      ? sumRoundStats(fight.roundStats)
      : null;

  const liveSigSummary = liveTotals
    ? `${t.fight.sigStrikes}: ${formatValue(liveTotals.red.sigStrikesLanded)} – ${formatValue(liveTotals.blue.sigStrikesLanded)}`
    : `${formatValue(fight.scheduledRounds)} ${t.common.rounds} · ${(fight.division ? t.divisions[fight.division] : fight.weightClass ?? '—')}`;

  return (
    <Card onPress={onPress} noPadding>
      {fight.isTitleFight ? (
        <View style={[styles.titleAccentBar, { backgroundColor: colors.gold }]} />
      ) : null}
      <View style={styles.inner}>
        <View style={styles.topRow}>
          <View style={styles.metaLeft}>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {(fight.division ? t.divisions[fight.division] : fight.weightClass ?? '—')} · {fight.scheduledRounds ?? '—'} {t.common.rounds}
            </Text>
            {fight.isTitleFight ? (
              <StatusBadge label={t.common.titleFight} variant="gold" />
            ) : null}
          </View>

          {isLive ? (
            <View style={[styles.livePill, { backgroundColor: colors.accent }]}>
              <LivePulseDot size={6} color={colors.accentText} />
              <Text style={[typography.micro, { color: colors.accentText }]}>
                {t.common.liveDelayed}
              </Text>
            </View>
          ) : fight.status === 'completed' ? (
            <StatusBadge label={t.common.final} variant="final" />
          ) : fight.status === 'upcoming' ? (
            <StatusBadge label={t.common.upcoming} variant="upcoming" />
          ) : fight.status === 'cancelled' ? (
            <StatusBadge label={t.common.cancelled} variant="final" />
          ) : null}
        </View>

        <View style={styles.stageRow}>
          <View style={[styles.fighterCol, blueWon && styles.dimFighter]}>
            <FighterAvatar
              fighter={redFighter}
              size={76}
              corner="red"
              variant="portrait"
            />
            <View style={styles.nameBlock}>
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {redFighter.firstName}
              </Text>
              <Text
                style={[styles.fighterLast, { color: colors.textPrimary }]}
                numberOfLines={2}
              >
                {redFighter.lastName}
              </Text>
              <Text
                style={[
                  typography.micro,
                  typography.tabular,
                  { color: colors.textMuted },
                ]}
              >
                {formatRecord(redFighter.record)}
              </Text>
            </View>
            {redWon ? (
              <View style={[styles.winPill, { backgroundColor: colors.successSubtle }]}>
                <Text style={[typography.micro, { color: colors.success }]}>
                  {t.common.win}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.centerCol}>
            {isLive ? (
              <>
                <Text style={[styles.roundTag, { color: colors.accent }]}>
                  {fight.currentRound == null ? '—' : `R${fight.currentRound}`}
                </Text>
                <Text style={[styles.clockBig, { color: colors.textPrimary }]}>
                  {formatClock(liveClock)}
                </Text>
              </>
            ) : fight.result ? (
              <>
                <Text style={[typography.micro, { color: colors.textSecondary }]}>
                  {fight.result.method ?? fight.result.methodLabel ?? '—'}
                </Text>
                <Text style={[styles.clockBig, { color: colors.textPrimary }]}>
                  {fight.result.round == null ? '—' : `R${fight.result.round}`}
                </Text>
                <Text
                  style={[
                    typography.micro,
                    typography.tabular,
                    { color: colors.textMuted },
                  ]}
                >
                  {fight.result.time}
                </Text>
              </>
            ) : (
              <>
                <Text style={[styles.vsBig, { color: colors.textSecondary }]}>
                  {t.common.vs}
                </Text>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  {fight.scheduledRounds == null ? '—' : `${formatValue(fight.scheduledRounds)}R`}
                </Text>
              </>
            )}
          </View>

          <View style={[styles.fighterCol, redWon && styles.dimFighter]}>
            <FighterAvatar
              fighter={blueFighter}
              size={76}
              corner="blue"
              variant="portrait"
            />
            <View style={styles.nameBlock}>
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {blueFighter.firstName}
              </Text>
              <Text
                style={[styles.fighterLast, { color: colors.textPrimary }]}
                numberOfLines={2}
              >
                {blueFighter.lastName}
              </Text>
              <Text
                style={[
                  typography.micro,
                  typography.tabular,
                  { color: colors.textMuted },
                ]}
              >
                {formatRecord(blueFighter.record)}
              </Text>
            </View>
            {blueWon ? (
              <View style={[styles.winPill, { backgroundColor: colors.successSubtle }]}>
                <Text style={[typography.micro, { color: colors.success }]}>
                  {t.common.win}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={[styles.footerRow, { borderTopColor: colors.separator }]}>
          <Text
            style={[typography.caption, { color: colors.textSecondary, flex: 1 }]}
            numberOfLines={1}
          >
            {fight.result
              ? `${(fight.result.method ? t.methods[fight.result.method] : fight.result.methodLabel ?? '—')} · ${fight.result.methodDetail[locale]}`
              : liveSigSummary}
          </Text>

          <View style={styles.cta}>
            <Text style={[typography.caption, { color: colors.accent }]}>
              {t.home.openMatchup}
            </Text>
            <AppIcon name="chevronRight" size={14} color={colors.accent} />
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  titleAccentBar: {
    height: 3,
    width: '100%',
  },
  inner: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md + 2,
    gap: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    flex: 1,
    flexShrink: 1,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 1,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  fighterCol: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  dimFighter: {
    opacity: 0.65,
  },
  nameBlock: {
    alignItems: 'center',
    gap: 1,
  },
  fighterLast: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 17,
    lineHeight: 21,
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  winPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: radii.xs,
  },
  centerCol: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 74,
    gap: 2,
  },
  roundTag: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 15,
    lineHeight: 17,
  },
  clockBig: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 32,
    lineHeight: 34,
    fontVariant: ['tabular-nums'],
  },
  vsBig: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 24,
    lineHeight: 26,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 0,
  },
});
