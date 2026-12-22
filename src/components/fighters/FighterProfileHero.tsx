import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, spacing, typography } from '@/theme/tokens';
import type { Fighter } from '@/types/mma';
import { formatRecord } from '@/utils/formatters';

interface FighterProfileHeroProps {
  fighter: Fighter;
}

export const FighterProfileHero = React.memo(function FighterProfileHero({
  fighter,
}: FighterProfileHeroProps) {
  const { colors } = useTheme();
  const { locale, t } = useI18n();

  return (
    <Card noPadding>
      {fighter.isChampion ? (
        <View style={[styles.goldTopBar, { backgroundColor: colors.gold }]} />
      ) : null}

      <View style={styles.topStage}>
        <FighterAvatar
          fighter={fighter}
          size={102}
          corner={fighter.isChampion ? 'gold' : 'neutral'}
          variant="portrait"
        />

        <View style={styles.identityCol}>
          {fighter.isChampion || fighter.rank || fighter.p4pRank ? (
            <View style={styles.badgesRow}>
              {fighter.isChampion ? (
                <StatusBadge label={t.common.champion} variant="gold" />
              ) : fighter.rank ? (
                <StatusBadge label={`#${fighter.rank}`} variant="neutral" />
              ) : null}
              {fighter.p4pRank ? (
                <StatusBadge
                  label={`#${fighter.p4pRank} ${t.rankings.p4p}`}
                  variant="neutral"
                />
              ) : null}
            </View>
          ) : null}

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

          {fighter.nickname ? (
            <Text
              style={[
                styles.nickname,
                { color: fighter.isChampion ? colors.gold : colors.accent },
              ]}
              numberOfLines={1}
            >
              “{fighter.nickname}”
            </Text>
          ) : null}

          <Text
            style={[typography.caption, { color: colors.textSecondary }]}
            numberOfLines={2}
          >
            {[fighter.division && t.divisions[fighter.division], fighter.countryName[locale],
              fighter.countryCode && `(${fighter.countryCode})`].filter(Boolean).join(' · ') || '—'}
          </Text>
        </View>
      </View>

      <View style={[styles.recordFooter, { borderTopColor: colors.separator }]}>
        <View style={styles.mainRecordCol}>
          <Text style={[styles.recordHeroNum, { color: colors.textPrimary }]}>
            {formatRecord(fighter.record)}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t.fight.record}
          </Text>
        </View>

        <View style={styles.wldGroup}>
          <View style={styles.wldCell}>
            <Text style={[styles.wldNum, { color: colors.success }]}>
              {fighter.record.wins}
            </Text>
            <Text style={[typography.micro, { color: colors.textSecondary }]}>
              {t.common.win}
            </Text>
          </View>

          <View
            style={[styles.wldDivider, { backgroundColor: colors.separator }]}
          />

          <View style={styles.wldCell}>
            <Text style={[styles.wldNum, { color: colors.danger }]}>
              {fighter.record.losses}
            </Text>
            <Text style={[typography.micro, { color: colors.textSecondary }]}>
              {t.common.loss}
            </Text>
          </View>

          <View
            style={[styles.wldDivider, { backgroundColor: colors.separator }]}
          />

          <View style={styles.wldCell}>
            <Text style={[styles.wldNum, { color: colors.textSecondary }]}>
              {fighter.record.draws}
            </Text>
            <Text style={[typography.micro, { color: colors.textSecondary }]}>
              {t.common.draw}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  goldTopBar: {
    height: 3,
    width: '100%',
  },
  topStage: {
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  identityCol: {
    flex: 1,
    gap: spacing.xs + 1,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  nameBlock: {
    gap: 1,
  },
  firstName: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 14,
    lineHeight: 17,
  },
  lastName: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 25,
    lineHeight: 29,
    letterSpacing: -0.5,
  },
  nickname: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 13,
    lineHeight: 17,
  },
  recordFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  mainRecordCol: {
    gap: 1,
  },
  recordHeroNum: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 28,
    lineHeight: 30,
    fontVariant: ['tabular-nums'],
  },
  wldGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  wldCell: {
    alignItems: 'center',
    minWidth: 28,
    gap: 1,
  },
  wldNum: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 20,
    lineHeight: 22,
    fontVariant: ['tabular-nums'],
  },
  wldDivider: {
    width: StyleSheet.hairlineWidth,
    height: 26,
  },
});
