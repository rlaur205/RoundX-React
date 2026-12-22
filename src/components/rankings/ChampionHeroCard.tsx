import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { AppIcon } from '@/components/ui/AppIcon';
import { StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, spacing, typography } from '@/theme/tokens';
import type { Fighter } from '@/types/mma';
import { formatRecord } from '@/utils/formatters';

interface ChampionHeroCardProps {
  fighter: Fighter;
  divisionLabel: string;
  titleDefenses?: number;
  onPress: () => void;
}

export const ChampionHeroCard = React.memo(function ChampionHeroCard({
  fighter,
  divisionLabel,
  titleDefenses,
  onPress,
}: ChampionHeroCardProps) {
  const { colors } = useTheme();
  const { locale, t } = useI18n();

  return (
    <Card
      onPress={onPress}
      noPadding
      accessibilityLabel={`${t.common.champion} ${fighter.firstName} ${fighter.lastName}`}
    >
      <View style={[styles.goldTopBar, { backgroundColor: colors.gold }]} />

      <View style={styles.mainRow}>
        <FighterAvatar
          fighter={fighter}
          size={86}
          corner="gold"
          variant="portrait"
        />

        <View style={styles.infoCol}>
          <View style={styles.badgeRow}>
            <StatusBadge label={t.common.champion} variant="gold" />
            <Text
              style={[typography.caption, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {divisionLabel}
            </Text>
          </View>

          <View style={styles.nameBlock}>
            <Text
              style={[styles.firstName, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {fighter.firstName}
            </Text>
            <Text
              style={[styles.lastName, { color: colors.textPrimary }]}
              numberOfLines={2}
            >
              {fighter.lastName}
            </Text>
          </View>

          <Text
            style={[typography.caption, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {[fighter.countryName[locale], fighter.countryCode].filter(Boolean).join(' · ') || '—'}
          </Text>
        </View>
      </View>

      <View style={[styles.footerRow, { borderTopColor: colors.separator }]}>
        <View style={styles.metricsGroup}>
          <View style={styles.metricItem}>
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {t.rankings.recordLabel}
            </Text>
            <Text
              style={[
                styles.metricValue,
                { color: colors.textPrimary },
              ]}
            >
              {formatRecord(fighter.record)}
            </Text>
          </View>

          <View style={styles.metricItem}>
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {t.rankings.defensesLabel}
            </Text>
            <Text
              style={[
                styles.metricValue,
                { color: colors.gold },
              ]}
            >
              {titleDefenses ?? '—'}
            </Text>
          </View>
        </View>

        <AppIcon name="chevronRight" size={16} color={colors.gold} />
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  goldTopBar: {
    height: 3,
    width: '100%',
  },
  mainRow: {
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  infoCol: {
    flex: 1,
    gap: spacing.xs + 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  nameBlock: {
    gap: 1,
  },
  firstName: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 13,
    lineHeight: 16,
  },
  lastName: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.4,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metricsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  metricItem: {
    gap: 1,
  },
  metricValue: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 18,
    lineHeight: 22,
    fontVariant: ['tabular-nums'],
  },
});
