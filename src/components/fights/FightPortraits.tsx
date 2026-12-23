import { memo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { FighterPhoto, largePhotoInsets, type PortraitFighter } from '@/components/fighters/FighterPhoto';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii } from '@/theme/tokens';

interface Props {
  red?: PortraitFighter;
  blue?: PortraitFighter;
  size?: 'cover' | 'feature' | 'detail';
  onOpenFighter?: (id: string) => void;
}

const portraitGap = 3;

interface PhotoAspect {
  url: string | undefined;
  ratio: number;
}

export const FightPortraits = memo(function FightPortraits({ red, blue, size = 'feature', onOpenFighter }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const [stageWidth, setStageWidth] = useState(0);
  const [redAspect, setRedAspect] = useState<PhotoAspect>();
  const [blueAspect, setBlueAspect] = useState<PhotoAspect>();
  const standardHeight = Math.min(size === 'cover' ? 240 : size === 'detail' ? 226 : 170,
    width * (size === 'cover' ? 0.54 : size === 'detail' ? 0.54 : 0.41));
  const widest = Math.max(
    redAspect?.url === red?.photoUrl ? redAspect?.ratio ?? 0 : 0,
    blueAspect?.url === blue?.photoUrl ? blueAspect?.ratio ?? 0 : 0,
  );
  const imageWidth = (stageWidth - portraitGap) / 2 - largePhotoInsets.left - largePhotoInsets.right;
  // Let a short bust determine the shared lower edge so the standing photo ends at the same level.
  const height = widest >= 1.2 && imageWidth > 0
    ? Math.min(standardHeight, Math.max(standardHeight / 2, largePhotoInsets.top + imageWidth / widest))
    : standardHeight;

  return (
    <View onLayout={({ nativeEvent }) => setStageWidth(nativeEvent.layout.width)}
      style={[styles.stage, size === 'feature' && styles.feature, { height, backgroundColor: colors.photoGutter }]}>
      {([
        { fighter: red, corner: t.fight.redCorner, setAspect: setRedAspect },
        { fighter: blue, corner: t.fight.blueCorner, setAspect: setBlueAspect },
      ]).map(({ fighter, corner, setAspect }, index) => {
        const art = <FighterPhoto fighter={fighter} alternate={index === 1} priority={size === 'cover' ? 'high' : 'normal'}
          fitStandingWidth={height < standardHeight} style={styles.portrait}
          onAspectRatio={(ratio) => setAspect((current) => current?.url === fighter?.photoUrl && current?.ratio === ratio
            ? current : { url: fighter?.photoUrl, ratio })} />;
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
  stage: { flexDirection: 'row', gap: portraitGap, borderRadius: radii.section, borderCurve: 'continuous', overflow: 'hidden' },
  feature: { borderRadius: radii.inner },
  portrait: { flex: 1, minWidth: 0, borderRadius: 0 },
  mark: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 11 },
  cross: { width: 31, lineHeight: 30, borderRadius: 15, overflow: 'hidden', textAlign: 'center', fontFamily: fontFamilies.displayItalic, fontSize: 19 },
});
