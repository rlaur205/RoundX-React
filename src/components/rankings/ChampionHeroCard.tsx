import { memo } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { FighterPhoto } from '@/components/fighters/FighterPhoto';
import { AppIcon } from '@/components/ui/AppIcon';
import { fighterCountry } from '@/i18n/regions';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, fontFamilies, radii, typography } from '@/theme/tokens';
import type { Fighter, RankingEntry } from '@/types/mma';
import { formatDigits, formatFighterFullName, formatRecord } from '@/utils/formatters';

export const ChampionHeroCard = memo(function ChampionHeroCard({ fighter, divisionLabel, titleDefenses, entry, onPress, compact, credit, recordText }: {
  fighter: Fighter;
  divisionLabel: string;
  titleDefenses?: number;
  entry?: RankingEntry;
  compact?: boolean;
  credit?: React.ReactNode;
  recordText?: string;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const { locale, formatLocale, t } = useI18n();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 300;
  const delta = entry?.delta ?? 0;
  const rank = entry ? formatDigits(String(entry.rank).padStart(2, '0'), formatLocale) : t.common.champion;
  const country = fighterCountry(fighter, locale);
  return (
    <Pressable accessibilityRole={onPress ? "button" : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => [
      styles.feature, compact && styles.compact, stacked && styles.stack, { backgroundColor: pressed ? colors.surfacePressed : colors.surface, borderColor: colors.border },
    ]}>
      <View style={[styles.photo, compact && styles.compactPhoto, stacked && styles.stackedPhoto]}>
        <FighterPhoto emphasizeHeadshot fighter={fighter} style={StyleSheet.absoluteFill} priority="high" />
        <View style={[styles.rank, { backgroundColor: colors.accentSurface }]}>
          <Text style={[entry ? styles.rankNumber : editorial.label, { color: colors.accent }]}>{rank}</Text>
        </View>
      </View>
      <View style={styles.identity}>
        <Text style={[editorial.label, { color: colors.accent }]}>{divisionLabel}</Text>
        <Text style={[editorial.headline, styles.name, { color: colors.textPrimary }]}>
          {formatFighterFullName(fighter)}
        </Text>
        {country ? <Text style={[typography.caption, { color: colors.textSecondary }]}>{country}</Text> : null}
        <View style={styles.metrics}>
          {(!compact || fighter.record.wins != null || fighter.record.losses != null) ? <View>
            <Text style={[editorial.label, { color: colors.textMuted }]}>{t.rankings.recordLabel}</Text>
            <Text style={[editorial.number, { color: colors.textPrimary }]}>{recordText ?? formatRecord(fighter.record, formatLocale)}</Text>
          </View> : null}
          {!entry && !compact ? (
            <View>
              <Text style={[editorial.label, { color: colors.textMuted }]}>{t.rankings.defensesLabel}</Text>
              <Text style={[editorial.number, { color: colors.textPrimary }]}>{titleDefenses ?? '—'}</Text>
            </View>
          ) : delta !== 0 ? (
            <Text style={[typography.caption, { color: delta > 0 ? colors.success : colors.danger }]}>{delta > 0 ? '+' : ''}{delta}</Text>
          ) : null}
          {onPress ? <View style={styles.arrow}><AppIcon name="arrowUpRight" color={colors.textMuted} size={18} /></View> : null}
        </View>
        {credit}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  feature: { flexDirection: 'row', minHeight: 148, borderRadius: radii.lg, borderCurve: 'continuous', padding: 7, borderWidth: StyleSheet.hairlineWidth },
  compact: { minHeight: 105 },
  compactPhoto: { width: '32%', minHeight: 96 },
  stack: { flexDirection: 'column' },
  photo: { width: '39%', minHeight: 136 },
  stackedPhoto: { width: '100%', minHeight: 150 },
  rank: { alignSelf: 'flex-start', margin: 5, borderRadius: radii.sm, paddingHorizontal: 8, paddingVertical: 3 },
  rankNumber: { fontFamily: fontFamilies.displayHeavy, fontSize: 28, lineHeight: 29 },
  identity: { flex: 1, minWidth: 0, padding: 12, justifyContent: 'center', gap: 5 },
  name: { fontSize: 23, lineHeight: 28, letterSpacing: -0.45 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 9, marginTop: 3 },
  arrow: { marginStart: 'auto', alignSelf: 'flex-end' },
});
