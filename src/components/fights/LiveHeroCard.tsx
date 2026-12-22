import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { AppIcon } from '@/components/ui/AppIcon';
import { LivePulseDot } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { useLiveClock } from '@/hooks/useLiveClock';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import type { Fight, Fighter, MmaEvent } from '@/types/mma';
import {
  formatClock,
  formatPct,
  formatValue,
  formatRecord,
  sumRoundStats,
} from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

interface LiveHeroCardProps {
  event: MmaEvent;
  mainFight: Fight;
  redFighter: Fighter;
  blueFighter: Fighter;
  onPressFight: () => void;
  onPressEvent: () => void;
}

export function LiveHeroCard({
  event,
  mainFight,
  redFighter,
  blueFighter,
  onPressFight,
  onPressEvent,
}: LiveHeroCardProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const liveClock = useLiveClock(
    mainFight.clockSecondsRemaining,
    mainFight.status === 'live'
  );

  const isLive = mainFight.status === 'live';
  const totals =
    mainFight.roundStats.length > 0 ? sumRoundStats(mainFight.roundStats) : null;

  const redSig = totals?.red.sigStrikesLanded ?? null;
  const redAtt = totals?.red.sigStrikesAttempted ?? null;
  const blueSig = totals?.blue.sigStrikesLanded ?? null;
  const blueAtt = totals?.blue.sigStrikesAttempted ?? null;
  const totalSig = redSig !== null && blueSig !== null ? Math.max(1, redSig + blueSig) : 1;

  return (
    <Card onPress={onPressFight} noPadding>
      <View style={styles.inner}>
        <View style={styles.topBar}>
          <View style={styles.eventLeft}>
            <Text style={[styles.eventCode, { color: colors.textPrimary }]}>
              {event.shortName}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              ·
            </Text>
            <Text
              style={[typography.caption, { color: colors.textSecondary, flexShrink: 1 }]}
              numberOfLines={1}
            >
              {(mainFight.division ? t.divisions[mainFight.division] : mainFight.weightClass ?? '—')}
            </Text>
            {mainFight.isTitleFight ? (
              <View style={[styles.titleTag, { backgroundColor: colors.goldSurface }]}>
                <Text style={[typography.micro, { color: colors.gold }]}>
                  {t.common.titleFight}
                </Text>
              </View>
            ) : null}
          </View>

          {isLive ? (
            <View style={[styles.livePill, { backgroundColor: colors.accent }]}>
              <LivePulseDot size={6} color={colors.accentText} />
              <Text style={[typography.micro, { color: colors.accentText }]}>
                {t.common.liveDelayed}
              </Text>
            </View>
          ) : mainFight.status !== 'unknown' ? (
            <View
              style={[styles.upcomingPill, { backgroundColor: colors.surfaceElevated }]}
            >
              <Text
                style={[typography.micro, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {mainFight.status === 'completed' ? t.common.final
                  : mainFight.status === 'cancelled' ? t.common.cancelled : t.common.upcoming}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.stageRow}>
          <View style={styles.fighterCol}>
            <FighterAvatar
              fighter={redFighter}
              size={84}
              corner="red"
              variant="portrait"
            />
            <View style={styles.nameStack}>
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {redFighter.firstName}
              </Text>
              <Text
                style={[styles.fighterLast, { color: colors.textPrimary }]}
                numberOfLines={1}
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
          </View>

          <View style={styles.clockColumn}>
            {isLive ? (
              <>
                <Text style={[styles.roundTag, { color: colors.accent }]}>
                  {mainFight.currentRound == null ? '—' : `R${mainFight.currentRound}`}
                </Text>
                <Text style={[styles.clockBig, { color: colors.textPrimary }]}>
                  {formatClock(liveClock)}
                </Text>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  / {mainFight.scheduledRounds == null ? '—' : `${mainFight.scheduledRounds}R`}
                </Text>
              </>
            ) : (
              <>
                <Text style={[styles.vsDisplay, { color: colors.textSecondary }]}>
                  {t.common.vs}
                </Text>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  {mainFight.scheduledRounds ?? '—'} {t.common.rounds}
                </Text>
              </>
            )}
          </View>

          <View style={styles.fighterCol}>
            <FighterAvatar
              fighter={blueFighter}
              size={84}
              corner="blue"
              variant="portrait"
            />
            <View style={styles.nameStack}>
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {blueFighter.firstName}
              </Text>
              <Text
                style={[styles.fighterLast, { color: colors.textPrimary }]}
                numberOfLines={1}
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
          </View>
        </View>

        {isLive && totals ? (
          <View style={styles.strikesCompare}>
            <View style={styles.strikesHeader}>
              <View style={styles.strikeSideLeft}>
                <Text style={[styles.strikeNum, { color: colors.redCorner }]}>
                  {formatValue(redSig)}
                </Text>
                <Text
                  style={[
                    typography.micro,
                    typography.tabular,
                    { color: colors.textMuted },
                  ]}
                >
                  {formatValue(formatPct(redSig, redAtt), '%')}
                </Text>
              </View>

              <Text style={[typography.micro, { color: colors.textSecondary }]}>
                {t.fight.sigStrikes}
              </Text>

              <View style={styles.strikeSideRight}>
                <Text
                  style={[
                    typography.micro,
                    typography.tabular,
                    { color: colors.textMuted },
                  ]}
                >
                  {formatValue(formatPct(blueSig, blueAtt), '%')}
                </Text>
                <Text style={[styles.strikeNum, { color: colors.blueCorner }]}>
                  {formatValue(blueSig)}
                </Text>
              </View>
            </View>

            {redSig !== null && blueSig !== null ? (
            <View style={[styles.dualTrack, { backgroundColor: colors.surfaceRecessed }]}>
              <View
                style={[
                  styles.dualHalf,
                  {
                    flex: redSig / totalSig,
                    backgroundColor: colors.redCorner,
                  },
                ]}
              />
              <View
                style={[
                  styles.dualHalf,
                  {
                    flex: blueSig / totalSig,
                    backgroundColor: colors.blueCorner,
                  },
                ]}
              />
            </View>
            ) : null}
          </View>
        ) : null}

        <View style={[styles.bottomStrip, { borderTopColor: colors.separator }]}>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t.home.openMatchup}
          </Text>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              haptics.light();
              onPressEvent();
            }}
            hitSlop={10}
            style={styles.cardLink}
          >
            <Text style={[typography.caption, { color: colors.accent }]}>
              {t.common.viewCard}
            </Text>
            <AppIcon name="chevronRight" size={14} color={colors.accent} />
          </Pressable>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  inner: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md + 2,
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  eventLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    flex: 1,
    flexShrink: 1,
  },
  eventCode: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 18,
    lineHeight: 20,
    letterSpacing: 0.4,
  },
  titleTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: spacing.xs + 1,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  upcomingPill: {
    flexShrink: 0,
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
    gap: spacing.sm,
  },
  nameStack: {
    alignItems: 'center',
    gap: 1,
  },
  fighterLast: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: -0.3,
  },
  clockColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 82,
    gap: 1,
  },
  roundTag: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 15,
    lineHeight: 17,
    letterSpacing: 0.6,
  },
  clockBig: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 36,
    lineHeight: 38,
    fontVariant: ['tabular-nums'],
  },
  vsDisplay: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 24,
    lineHeight: 26,
  },
  strikesCompare: {
    gap: spacing.xs + 2,
  },
  strikesHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  strikeSideLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs + 2,
    minWidth: 68,
  },
  strikeSideRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'flex-end',
    gap: spacing.xs + 2,
    minWidth: 68,
  },
  strikeNum: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 21,
    lineHeight: 23,
    fontVariant: ['tabular-nums'],
  },
  dualTrack: {
    height: 6,
    borderRadius: radii.pill,
    flexDirection: 'row',
    gap: 3,
    overflow: 'hidden',
  },
  dualHalf: {
    height: '100%',
    borderRadius: radii.pill,
  },
  bottomStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cardLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
