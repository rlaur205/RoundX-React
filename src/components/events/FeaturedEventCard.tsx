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
import type { Fight, Fighter, MmaEvent } from '@/types/mma';
import {
  formatClock,
  formatEventDate,
  formatEventTime,
  formatRecord,
} from '@/utils/formatters';

interface FeaturedEventCardProps {
  event: MmaEvent;
  mainFight?: Fight;
  redFighter?: Fighter;
  blueFighter?: Fighter;
  onPress: () => void;
}

export function FeaturedEventCard({
  event,
  mainFight,
  redFighter,
  blueFighter,
  onPress,
}: FeaturedEventCardProps) {
  const { colors } = useTheme();
  const { locale, t } = useI18n();
  const isLive = event.status === 'live';
  const liveClock = useLiveClock(
    mainFight?.clockSecondsRemaining,
    Boolean(isLive && mainFight?.status === 'live')
  );

  return (
    <Card onPress={onPress} accessibilityLabel={event.name} noPadding>
      <View style={styles.inner}>
        <View style={styles.topBar}>
          <View style={styles.eventMeta}>
            <Text style={[styles.eventCode, { color: colors.textPrimary }]}>
              {event.shortName}
            </Text>
            {mainFight?.isTitleFight ? (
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
          ) : event.status === 'upcoming' ? (
            <StatusBadge label={t.common.upcoming} variant="upcoming" />
          ) : event.status === 'completed' || event.status === 'cancelled' ? (
            <StatusBadge label={event.status === 'completed' ? t.common.final : t.common.cancelled} variant="final" />
          ) : null}
        </View>

        {mainFight && redFighter && blueFighter ? (
          <View style={styles.stageRow}>
            <View style={styles.fighterCol}>
              <FighterAvatar
                fighter={redFighter}
                size={68}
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
            </View>

            <View style={styles.centerCol}>
              {isLive && mainFight.status === 'live' ? (
                <>
                  <Text style={[styles.roundTag, { color: colors.accent }]}>
                    {mainFight.currentRound == null ? '—' : `R${mainFight.currentRound}`}
                  </Text>
                  <Text style={[styles.clockVal, { color: colors.textPrimary }]}>
                    {formatClock(liveClock)}
                  </Text>
                </>
              ) : (
                <>
                  <Text style={[styles.dateTop, { color: colors.textPrimary }]}>
                    {formatEventDate(event.dateIso, locale, event.eventTimeZone)}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      typography.tabular,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {formatEventTime(event.dateIso, locale, event.eventTimeZone)}
                  </Text>
                  <Text style={[typography.micro, { color: colors.textMuted }]}>
                    {(mainFight.division ? t.divisions[mainFight.division] : mainFight.weightClass ?? '—')}
                  </Text>
                </>
              )}
            </View>

            <View style={styles.fighterCol}>
              <FighterAvatar
                fighter={blueFighter}
                size={68}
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
            </View>
          </View>
        ) : null}

        <View style={[styles.footerRow, { borderTopColor: colors.separator }]}>
          <View style={styles.locationBlock}>
            <View style={styles.locationIcon}>
              <AppIcon name="location" size={13} color={colors.textMuted} />
            </View>
            <Text
              style={[typography.caption, { color: colors.textSecondary, flex: 1 }]}
            >
              {event.venue} · {event.city} · {event.fights.length} {t.events.boutsCount}
            </Text>
          </View>

          <View style={styles.cta}>
            <Text style={[typography.caption, { color: colors.accent }]}>
              {t.common.viewCard}
            </Text>
            <AppIcon name="chevronRight" size={14} color={colors.accent} />
          </View>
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
  eventMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    flexShrink: 1,
  },
  eventCode: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 20,
    lineHeight: 22,
    letterSpacing: 0.4,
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
  nameBlock: {
    alignItems: 'center',
    gap: 1,
  },
  fighterLast: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  centerCol: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 88,
    gap: 2,
  },
  roundTag: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 14,
    lineHeight: 16,
  },
  clockVal: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 30,
    lineHeight: 32,
    fontVariant: ['tabular-nums'],
  },
  dateTop: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 13,
    lineHeight: 16,
    textAlign: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  locationBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs + 2,
    flex: 1,
  },
  locationIcon: {
    paddingTop: 2,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 0,
  },
});
