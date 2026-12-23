import { memo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { FighterPhoto, type PortraitFighter } from '@/components/fighters/FighterPhoto';
import { bustAspectRatio, pairedPortraitHeight, preferredStandingPortrait } from '@/components/fighters/portrait-source';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii } from '@/theme/tokens';

interface Props {
  red?: PortraitFighter;
  blue?: PortraitFighter;
  size?: 'cover' | 'feature' | 'detail';
  onOpenFighter?: (id: string) => void;
}

interface PhotoAspect {
  requested: string | undefined;
  original: string;
  ratio: number;
}

const portraitGap = 3;

function currentBustRatio(requested: string | undefined, aspect: PhotoAspect | undefined) {
  return aspect && aspect.requested === requested
    ? bustAspectRatio(aspect.original, aspect.ratio) : bustAspectRatio(requested);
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
  const redPreferred = preferredStandingPortrait(red);
  const bluePreferred = preferredStandingPortrait(blue);
  const redUrl = redPreferred ?? red?.photoUrl;
  const blueUrl = bluePreferred ?? blue?.photoUrl;
  const bustRatio = Math.max(currentBustRatio(redUrl, redAspect), currentBustRatio(blueUrl, blueAspect));
  const height = pairedPortraitHeight(standardHeight, (stageWidth - portraitGap) / 2, bustRatio);
  const compact = height < standardHeight;

  return (
    <View onLayout={({ nativeEvent }) => setStageWidth(nativeEvent.layout.width)}
      style={[styles.stage, size === 'feature' && styles.feature, { height, backgroundColor: colors.photoGutter }]}>
      {([
        { fighter: red, corner: t.fight.redCorner, setAspect: setRedAspect, preferred: redPreferred, url: redUrl },
        { fighter: blue, corner: t.fight.blueCorner, setAspect: setBlueAspect, preferred: bluePreferred, url: blueUrl },
      ]).map(({ fighter, corner, setAspect, preferred, url }, index) => {
        const art = <FighterPhoto fighter={fighter} alternate={index === 1} priority={size === 'cover' ? 'high' : 'normal'}
          preferredPhotoUrl={preferred} alignTop={compact} fitStandingWidth={compact} style={styles.portrait}
          onAspectRatio={(ratio, original) => setAspect((current) =>
            current?.requested === url && current?.original === original && current?.ratio === ratio
              ? current : { requested: url, original, ratio })} />;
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
