import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { AppIcon } from '@/components/ui/AppIcon';
import { LivePulseDot } from '@/components/ui/Badge';
import { GroupedRow } from '@/components/ui/GroupedSection';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, spacing, typography } from '@/theme/tokens';
import type { Fighter, MmaEvent } from '@/types/mma';
import { formatEventTime, formatFighterFullName } from '@/utils/formatters';

interface EventCardProps {
  event: MmaEvent;
  fighters: Record<string, Fighter>;
  onPress: () => void;
  showDivider?: boolean;
}

export const EventCard = React.memo(function EventCard({
  event,
  fighters,
  onPress,
  showDivider = false,
}: EventCardProps) {
  const { colors } = useTheme();
  const { locale, t } = useI18n();

  const date = event.dateIso ? new Date(event.dateIso) : null;
  const weekday = date ? new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    weekday: 'short',
    timeZone: event.eventTimeZone,
  })
    .format(date)
    .replace('.', '')
    .toUpperCase() : '';
  const day = date ? new Intl.DateTimeFormat('en-US', { day: '2-digit', timeZone: event.eventTimeZone }).format(date) : '—';

  const mainFight = event.fights.find((f) => f.isMainEvent);
  const red = mainFight ? fighters[mainFight.redFighterId] : undefined;
  const blue = mainFight ? fighters[mainFight.blueFighterId] : undefined;

  const isLive = event.status === 'live';
  const isCompleted = event.status === 'completed';

  return (
    <GroupedRow
      onPress={onPress}
      showDivider={showDivider}
      dividerInset={spacing.lg + 44 + spacing.md}
      accessibilityLabel={event.name}
      style={styles.rowPad}
    >
      <View style={styles.row}>
        <View style={styles.dateCol}>
          <Text
            style={[
              styles.dayNum,
              {
                color: isLive
                  ? colors.accent
                  : isCompleted
                    ? colors.textSecondary
                    : colors.textPrimary,
              },
            ]}
          >
            {day}
          </Text>
          <Text style={[typography.micro, { color: colors.textMuted }]}>
            {weekday}
          </Text>
        </View>

        <View style={styles.infoCol}>
          <View style={styles.titleRow}>
            <Text
              style={[styles.eventTitle, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              {event.shortName}
            </Text>

            {isLive ? (
              <View style={styles.liveTag}>
                <LivePulseDot size={6} />
                <Text style={[typography.micro, { color: colors.accent }]}>
                  {t.common.liveDelayed}
                </Text>
              </View>
            ) : isCompleted ? (
              <Text style={[typography.micro, { color: colors.textMuted }]}>
                {mainFight?.result
                  ? `${mainFight.result.method ?? mainFight.result.methodLabel ?? t.common.final}${mainFight.result.round == null ? '' : ` · R${mainFight.result.round}`}`
                  : t.common.final}
              </Text>
            ) : (
              <Text
                style={[
                  typography.caption,
                  typography.tabular,
                  { color: colors.textSecondary },
                ]}
              >
                {event.status === 'cancelled' ? t.common.cancelled : formatEventTime(event.dateIso, locale, event.eventTimeZone)}
              </Text>
            )}
          </View>

          {red && blue ? (
            <Text
              style={[
                typography.fighterName,
                {
                  color: isCompleted ? colors.textSecondary : colors.textPrimary,
                },
              ]}
              numberOfLines={2}
            >
              {formatFighterFullName(red)} {t.common.vs.toLowerCase()}{' '}
              {formatFighterFullName(blue)}
            </Text>
          ) : (
            <Text
              style={[typography.body, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {event.subtitle}
            </Text>
          )}

          <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
            {event.venue} · {event.city}
          </Text>
        </View>

        {red && blue ? (
          <View style={styles.avatarPair}>
            <FighterAvatar fighter={red} size={32} corner="red" />
            <View style={styles.secondAvatar}>
              <FighterAvatar fighter={blue} size={32} corner="blue" />
            </View>
          </View>
        ) : null}

        <AppIcon name="chevronRight" size={14} color={colors.textMuted} />
      </View>
    </GroupedRow>
  );
});

const styles = StyleSheet.create({
  rowPad: {
    paddingVertical: spacing.md + 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  dateCol: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  dayNum: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 24,
    lineHeight: 26,
    fontVariant: ['tabular-nums'],
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  eventTitle: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 17,
    lineHeight: 20,
    letterSpacing: 0.3,
    flexShrink: 1,
  },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  avatarPair: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondAvatar: {
    marginLeft: -10,
  },
});
