import { memo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { fighterCountry } from '@/i18n/regions';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import type { Fighter } from '@/types/mma';
import { formatFighterFullName, formatNumber, formatRecord } from '@/utils/formatters';
import { FighterPhoto } from './FighterPhoto';

export const FighterProfileHero = memo(function FighterProfileHero({ fighter, divisionLabel, credit, recordText, action }: { fighter: Fighter; divisionLabel?: string | null; credit?: React.ReactNode; recordText?: string; action?: React.ReactNode }) {
  const { colors } = useTheme();
  const { locale, formatLocale, t } = useI18n();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 315;
  const division = divisionLabel ?? (fighter.division && t.divisions[fighter.division]);
  const origin = fighterCountry(fighter, locale);
  const seed = fighter.isChampion ? t.common.champion : fighter.rank ? `#${formatNumber(fighter.rank, formatLocale)}` : null;
  const designation = [seed, fighter.p4pRank && `#${formatNumber(fighter.p4pRank, formatLocale)} ${t.rankings.p4p}`].filter(Boolean).join(' · ');
  const metrics = [
    { label: t.common.win, value: fighter.record.wins, ink: colors.success },
    { label: t.common.loss, value: fighter.record.losses, ink: colors.accent },
    { label: t.common.draw, value: fighter.record.draws, ink: colors.textSecondary },
  ];

  return (
    <View style={[styles.profile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.hero, stacked && styles.stack]}>
        <FighterPhoto emphasizeHeadshot fighter={fighter} priority="high" style={[styles.photo, stacked && styles.widePhoto]} />
        <View style={styles.bio}>
          {action || designation ? (
            <View style={action ? styles.controls : undefined}>
              {designation ? (
                <Text style={[typography.micro, styles.designation, {
                  color: fighter.isChampion ? colors.gold : colors.accent,
                  backgroundColor: fighter.isChampion ? colors.goldSurface : colors.accentSubtle,
                }]}>{designation}</Text>
              ) : null}
              {action ? <View style={styles.action}>{action}</View> : null}
            </View>
          ) : null}
          <View accessible accessibilityRole="header" accessibilityLabel={formatFighterFullName(fighter)}>
            {fighter.firstName ? <Text style={[typography.bodyMedium, { color: colors.textSecondary }]}>{fighter.firstName}</Text> : null}
            <Text style={[editorial.display, styles.lastName, { color: colors.textPrimary }]}>{fighter.lastName || fighter.name}</Text>
          </View>
          {fighter.nickname ? <Text style={[typography.caption, { color: colors.textSecondary }]}>“{fighter.nickname}”</Text> : null}
          {division || origin ? <Text style={[typography.caption, { color: colors.textMuted }]}>{[division, origin].filter(Boolean).join(' · ')}</Text> : null}
        </View>
      </View>
      {credit}
      <View style={[styles.score, { backgroundColor: colors.surfaceElevated }, stacked && styles.stackedScore]}>
        <View style={[styles.record, !stacked && { borderEndWidth: StyleSheet.hairlineWidth, borderColor: colors.borderStrong }]}>
          <Text style={[styles.recordValue, { color: colors.textPrimary }]}>{recordText ?? formatRecord(fighter.record, formatLocale)}</Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>{t.fight.record}</Text>
        </View>
        <View style={[styles.metrics, stacked && styles.stackedMetrics]}>
          {metrics.map(({ label, value, ink }) => (
            <View key={label} style={styles.metric}>
              <Text style={[editorial.number, styles.metricValue, { color: ink }]}>{formatNumber(value, formatLocale)}</Text>
              <Text style={[typography.micro, { color: colors.textMuted }]}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  profile: { padding: 10, gap: 10, borderRadius: radii.lg, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth },
  hero: { flexDirection: 'row', alignItems: 'stretch', gap: 13 },
  stack: { flexDirection: 'column' },
  photo: { width: '44%', minHeight: 145 },
  widePhoto: { width: '100%', height: 154 },
  bio: { flex: 1, minWidth: 0, justifyContent: 'center', gap: 6, paddingVertical: 6 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  action: { marginStart: 'auto' },
  designation: { alignSelf: 'flex-start', flexShrink: 1, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radii.sm, overflow: 'hidden' },
  lastName: { fontSize: 28, lineHeight: 32, letterSpacing: -0.65 },
  score: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 11, borderRadius: radii.inner },
  stackedScore: { flexDirection: 'column', alignItems: 'stretch' },
  record: { paddingEnd: 11 },
  recordValue: { ...typography.tabular, fontFamily: fontFamilies.displayBold, fontSize: 34, lineHeight: 35 },
  metrics: { marginStart: 'auto', flexShrink: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  stackedMetrics: { marginStart: 0, justifyContent: 'space-between' },
  metric: { minWidth: 32, alignItems: 'center', gap: 2 },
  metricValue: { fontSize: 26, lineHeight: 29 },
});
