import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { AppIcon } from '@/components/ui/AppIcon';
import { GroupedRow } from '@/components/ui/GroupedSection';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import type { Fighter, RankingEntry } from '@/types/mma';
import { formatFighterFullName, formatRecord } from '@/utils/formatters';

interface RankingRowProps {
  entry: RankingEntry;
  fighter: Fighter;
  isP4p: boolean;
  showDivider: boolean;
  onPress: () => void;
}

export const RankingRow = React.memo(function RankingRow({
  entry,
  fighter,
  isP4p,
  showDivider,
  onPress,
}: RankingRowProps) {
  const { colors } = useTheme();
  const { locale, t } = useI18n();

  const isTop1 = entry.rank === 1;
  const isTop3 = entry.rank <= 3;
  const deltaUp = entry.delta !== null && entry.delta > 0;
  const deltaColor = deltaUp ? colors.success : colors.danger;

  return (
    <GroupedRow
      showDivider={showDivider}
      dividerInset={spacing.lg + 32 + spacing.md + 42 + spacing.md}
      onPress={onPress}
    >
      <View style={styles.row}>
        <View style={styles.rankCol}>
          {isTop3 ? (
            <View
              style={[
                styles.topRankBadge,
                {
                  backgroundColor: isTop1
                    ? colors.accentSubtle
                    : colors.surfaceElevated,
                },
              ]}
            >
              <Text
                style={[
                  styles.rankText,
                  { color: isTop1 ? colors.accent : colors.textPrimary },
                ]}
              >
                {entry.rank}
              </Text>
            </View>
          ) : (
            <Text style={[styles.rankText, { color: colors.textSecondary }]}>
              {entry.rank}
            </Text>
          )}
        </View>

        <FighterAvatar
          fighter={fighter}
          size={42}
          corner={isP4p && fighter.isChampion ? 'gold' : 'neutral'}
        />

        <View style={styles.infoCol}>
          <Text
            style={[typography.fighterName, { color: colors.textPrimary }]}
            numberOfLines={2}
          >
            {formatFighterFullName(fighter)}
          </Text>

          <View style={styles.metaRow}>
            {isP4p && fighter.isChampion ? (
              <View
                style={[
                  styles.champPill,
                  { backgroundColor: colors.goldSurface },
                ]}
              >
                <Text style={[styles.champPillText, { color: colors.gold }]}>
                  {t.rankings.championShort}
                </Text>
              </View>
            ) : null}

            <Text
              style={[
                typography.caption,
                typography.tabular,
                styles.metaText,
                { color: colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {isP4p
                ? `${fighter.division ? t.divisions[fighter.division] : '—'} · ${formatRecord(fighter.record)}`
                : `${fighter.countryName[locale] ?? '—'} · ${formatRecord(fighter.record)}`}
            </Text>
          </View>
        </View>

        <View style={styles.rightCol}>
          {entry.delta !== null && entry.delta !== 0 ? (
            <View
              style={[
                styles.deltaPill,
                {
                  backgroundColor: deltaUp
                    ? colors.successSubtle
                    : colors.dangerSubtle,
                },
              ]}
            >
              <AppIcon
                name={deltaUp ? 'up' : 'down'}
                size={10}
                color={deltaColor}
              />
              <Text
                style={[
                  typography.micro,
                  typography.tabular,
                  { color: deltaColor },
                ]}
              >
                {Math.abs(entry.delta)}
              </Text>
            </View>
          ) : null}

          <AppIcon name="chevronRight" size={14} color={colors.textMuted} />
        </View>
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
  rankCol: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRankBadge: {
    width: 28,
    height: 28,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 18,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  metaText: {
    flexShrink: 1,
  },
  champPill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: radii.xs,
  },
  champPillText: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 10,
    lineHeight: 13,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  deltaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: radii.xs,
  },
});
