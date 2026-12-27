import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { AppIcon } from '@/components/ui/AppIcon';
import { fighterCountry } from '@/i18n/regions';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, typography } from '@/theme/tokens';
import type { FighterListData } from '@/types/favorites';
import { formatFighterFullName, formatNumber, formatRecord } from '@/utils/formatters';
import { FighterAvatar } from './FighterAvatar';

export const FighterRow = memo(function FighterRow({ fighter, first, last, onPress, subtitle, showRecord = true, credit, title }: {
  fighter: FighterListData;
  first: boolean;
  last: boolean;
  title?: string;
  subtitle?: string;
  showRecord?: boolean;
  credit?: React.ReactNode;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { locale, formatLocale, t } = useI18n();
  const division = fighter.division && t.divisions[fighter.division];
  const place = fighterCountry(fighter, locale);
  const designation = fighter.isChampion ? t.common.champion : fighter.rank ? `#${formatNumber(fighter.rank, formatLocale)}` : null;
  const detail = subtitle ?? [place, division].filter(Boolean).join(' · ');

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [
      styles.item, first && styles.first, last && styles.last,
      { backgroundColor: pressed ? colors.surfacePressed : colors.surface, borderColor: colors.border },
    ]}>
      <FighterAvatar fighter={fighter} size={51} corner={fighter.isChampion ? 'gold' : 'neutral'} />
      <View style={styles.details}>
        <Text style={[typography.fighterName, styles.name, { color: colors.textPrimary }]}>{title ?? formatFighterFullName(fighter)}</Text>
        {fighter.nickname ? <Text style={[typography.caption, { color: colors.textMuted }]}>“{fighter.nickname}”</Text> : null}
        {detail ? <Text style={[typography.caption, { color: colors.textSecondary }]}>{detail}</Text> : null}
        {credit}
      </View>
      <View style={styles.record}>
        {designation ? (
          <Text style={[typography.micro, {
            color: fighter.isChampion ? colors.gold : colors.textMuted,
          }]}>{designation}</Text>
        ) : null}
        {showRecord ? <Text style={[styles.recordValue, { color: colors.textPrimary }]}>{formatRecord(fighter.record, formatLocale)}</Text> : null}
      </View>
      <AppIcon name="chevronRight" color={colors.textMuted} size={15} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  item: {
    minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 9,
    paddingHorizontal: 11, borderLeftWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  first: { borderTopLeftRadius: radii.section, borderTopRightRadius: radii.section },
  last: { borderBottomLeftRadius: radii.section, borderBottomRightRadius: radii.section, borderBottomWidth: StyleSheet.hairlineWidth },
  details: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: 15, lineHeight: 20 },
  record: { alignItems: 'flex-end', maxWidth: '27%', gap: 3 },
  recordValue: { ...typography.tabular, fontFamily: fontFamilies.displayBold, fontSize: 19, lineHeight: 22 },
});
