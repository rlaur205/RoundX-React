import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
import { StatusBadge } from '@/components/ui/Badge';
import { GroupedRow } from '@/components/ui/GroupedSection';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import type { Fighter } from '@/types/mma';
import { formatFighterFullName, formatRecord } from '@/utils/formatters';
import { FighterAvatar } from './FighterAvatar';

interface FighterRowProps {
  fighter: Fighter;
  onPress: () => void;
  showDivider?: boolean;
}

export const FighterRow = React.memo(function FighterRow({
  fighter,
  onPress,
  showDivider = false,
}: FighterRowProps) {
  const { colors } = useTheme();
  const { t, locale } = useI18n();

  return (
    <GroupedRow
      onPress={onPress}
      showDivider={showDivider}
      dividerInset={spacing.lg + 46 + spacing.md}
      accessibilityLabel={formatFighterFullName(fighter)}
    >
      <View style={styles.row}>
        <FighterAvatar
          fighter={fighter}
          size={46}
          corner={fighter.isChampion ? 'gold' : 'neutral'}
        />

        <View style={styles.infoCol}>
          <Text
            style={[typography.fighterName, { color: colors.textPrimary }]}
            numberOfLines={2}
          >
            {formatFighterFullName(fighter)}
          </Text>

          {fighter.nickname ? (
            <Text
              style={[styles.nickname, { color: colors.textMuted }]}
              numberOfLines={1}
            >
              “{fighter.nickname}”
            </Text>
          ) : null}

          <Text
            style={[typography.caption, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {[fighter.countryCode ?? fighter.countryName[locale], fighter.division && t.divisions[fighter.division]].filter(Boolean).join(' · ') || '—'}
          </Text>
        </View>

        <View style={styles.rightCol}>
          {fighter.isChampion ? (
            <StatusBadge label={t.common.champion} variant="gold" />
          ) : fighter.rank ? (
            <View
              style={[
                styles.rankPill,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Text style={[styles.rankText, { color: colors.textPrimary }]}>
                #{fighter.rank}
              </Text>
            </View>
          ) : null}

          <Text style={[styles.recordText, { color: colors.textPrimary }]}>
            {formatRecord(fighter.record)}
          </Text>
        </View>

        <AppIcon name="chevronRight" size={14} color={colors.textMuted} />
      </View>
    </GroupedRow>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  nickname: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 15,
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  rankPill: {
    borderRadius: radii.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  rankText: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 13,
    lineHeight: 15,
    fontVariant: ['tabular-nums'],
  },
  recordText: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 16,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
  },
});
