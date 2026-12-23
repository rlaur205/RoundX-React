import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { AppIcon } from '@/components/ui/AppIcon';
import { fighterCountry } from '@/i18n/regions';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, typography } from '@/theme/tokens';
import type { Fighter, RankingEntry } from '@/types/mma';
import { formatDigits, formatFighterFullName, formatRecord } from '@/utils/formatters';

export const RankingRow = memo(function RankingRow({ entry, fighter, isP4p, first, onPress }: {
  entry: RankingEntry;
  fighter: Fighter;
  isP4p: boolean;
  first: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { locale, formatLocale, t } = useI18n();
  const delta = entry.delta ?? 0;
  const detail = isP4p && fighter.division ? t.divisions[fighter.division] : fighterCountry(fighter, locale);
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, !first && styles.separator, {
      borderColor: colors.separator, backgroundColor: pressed ? colors.surfacePressed : 'transparent',
    }]}>
      <View style={[styles.rank, entry.rank <= 3 && { backgroundColor: colors.surfaceElevated }]}>
        <Text style={[editorial.number, styles.rankNumber, { color: entry.rank <= 3 ? colors.textPrimary : colors.textMuted }]}>{formatDigits(String(entry.rank).padStart(2, '0'), formatLocale)}</Text>
      </View>
      <FighterAvatar fighter={fighter} size={43} corner={isP4p && fighter.isChampion ? 'gold' : 'neutral'} />
      <View style={styles.identity}>
        <Text style={[typography.fighterName, { color: colors.textPrimary }]}>{formatFighterFullName(fighter)}</Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {[isP4p && fighter.isChampion ? t.rankings.championShort : null, detail, formatRecord(fighter.record, formatLocale)].filter(Boolean).join(' · ')}
        </Text>
      </View>
      {delta ? <Text style={[typography.caption, styles.delta, { color: delta > 0 ? colors.success : colors.danger }]}>{formatDigits(delta > 0 ? `+${delta}` : String(delta), formatLocale)}</Text> : null}
      <AppIcon name="chevronRight" color={colors.textMuted} size={15} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { minHeight: 62, flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 11, gap: 9 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth },
  rank: { minWidth: 30, maxWidth: '20%', borderRadius: radii.sm, alignItems: 'center', paddingHorizontal: 4 },
  rankNumber: { fontSize: 24, lineHeight: 29 },
  identity: { flex: 1, minWidth: 0, gap: 2 },
  delta: { maxWidth: '13%' },
});
