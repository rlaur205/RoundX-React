import { memo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { FighterPhoto, type PortraitFighter } from '@/components/fighters/FighterPhoto';
import { isHeadshotPortrait, standingPortraitUrl } from '@/components/fighters/portrait-source';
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
  url: string | undefined;
  ratio: number;
}

function matchingStandingPhoto(fighter?: PortraitFighter, opponent?: PortraitFighter) {
  if (isHeadshotPortrait(fighter?.photoUrl) && standingPortraitUrl(opponent?.photoUrl)) {
    return fighter?.standingPhotoUrl;
  }
}

export const FightPortraits = memo(function FightPortraits({ red, blue, size = 'feature', onOpenFighter }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const [redAspect, setRedAspect] = useState<PhotoAspect>();
  const [blueAspect, setBlueAspect] = useState<PhotoAspect>();
  const height = Math.min(size === 'cover' ? 240 : size === 'detail' ? 226 : 170,
    width * (size === 'cover' ? 0.54 : size === 'detail' ? 0.54 : 0.41));
  const redPreferred = matchingStandingPhoto(red, blue);
  const bluePreferred = matchingStandingPhoto(blue, red);
  const redUrl = redPreferred ?? red?.photoUrl;
  const blueUrl = bluePreferred ?? blue?.photoUrl;
  const redStanding = redAspect && redAspect.url === redUrl ? redAspect.ratio < 0.53 : Boolean(standingPortraitUrl(redUrl));
  const blueStanding = blueAspect && blueAspect.url === blueUrl ? blueAspect.ratio < 0.53 : Boolean(standingPortraitUrl(blueUrl));

  return (
    <View style={[styles.stage, size === 'feature' && styles.feature, { height, backgroundColor: colors.photoGutter }]}>
      {([
        { fighter: red, corner: t.fight.redCorner, setAspect: setRedAspect, preferred: redPreferred, url: redUrl, alignTop: blueStanding },
        { fighter: blue, corner: t.fight.blueCorner, setAspect: setBlueAspect, preferred: bluePreferred, url: blueUrl, alignTop: redStanding },
      ]).map(({ fighter, corner, setAspect, preferred, url, alignTop }, index) => {
        const art = <FighterPhoto fighter={fighter} alternate={index === 1} priority={size === 'cover' ? 'high' : 'normal'}
          preferredPhotoUrl={preferred} alignTop={alignTop} style={styles.portrait}
          onAspectRatio={(ratio) => setAspect((current) => current?.url === url && current?.ratio === ratio
            ? current : { url, ratio })} />;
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
