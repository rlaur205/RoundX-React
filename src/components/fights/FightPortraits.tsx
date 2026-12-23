import { memo } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { FighterPhoto, type PortraitFighter } from '@/components/fighters/FighterPhoto';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii } from '@/theme/tokens';

interface Props {
  red?: PortraitFighter;
  blue?: PortraitFighter;
  size?: 'cover' | 'feature' | 'detail';
  onOpenFighter?: (id: string) => void;
}

export const FightPortraits = memo(function FightPortraits({ red, blue, size = 'feature', onOpenFighter }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const height = Math.min(size === 'cover' ? 240 : size === 'detail' ? 226 : 170,
    width * (size === 'cover' ? 0.54 : size === 'detail' ? 0.54 : 0.41));

  return (
    <View style={[styles.stage, size === 'feature' && styles.feature, { height, backgroundColor: colors.background }]}>
      {([{ fighter: red, corner: t.fight.redCorner }, { fighter: blue, corner: t.fight.blueCorner }]).map(({ fighter, corner }, index) => {
        const art = <FighterPhoto fighter={fighter} alternate={index === 1} priority={size === 'cover' ? 'high' : 'normal'} style={styles.portrait} />;
        return onOpenFighter && fighter?.id ? (
          <Pressable key={corner} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
            onPress={() => onOpenFighter(fighter.id)} style={({ pressed }) => [styles.portrait, { opacity: pressed ? 0.7 : 1 }]}>
            {art}
          </Pressable>
        ) : <View key={corner} style={styles.portrait}>{art}</View>;
      })}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={styles.mark}>
        <Text allowFontScaling={false} style={[styles.cross, { backgroundColor: colors.surface, color: colors.accent }]}>X</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  stage: { flexDirection: 'row', gap: 3, borderRadius: radii.section, borderCurve: 'continuous', overflow: 'hidden' },
  feature: { borderRadius: radii.inner },
  portrait: { flex: 1, minWidth: 0, borderRadius: 0 },
  mark: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 11 },
  cross: { width: 31, lineHeight: 30, borderRadius: 15, overflow: 'hidden', textAlign: 'center', fontFamily: fontFamilies.displayItalic, fontSize: 19 },
});
