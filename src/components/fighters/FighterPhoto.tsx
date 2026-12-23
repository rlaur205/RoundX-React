import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii } from '@/theme/tokens';
import type { Fighter } from '@/types/mma';
import { formatFighterFullName, formatInitials } from '@/utils/formatters';
import { portraitInsets, standingPortraitUrl, ufcPortraitCdn } from './portrait-source';

export type PortraitFighter = Pick<Fighter, 'id' | 'name' | 'firstName' | 'lastName' | 'photoUrl' | 'standingPhotoUrl'>;

interface Props {
  fighter?: PortraitFighter;
  style?: StyleProp<ViewStyle>;
  alternate?: boolean;
  small?: boolean;
  emphasizeHeadshot?: boolean;
  preferredPhotoUrl?: string;
  alignTop?: boolean;
  fitStandingWidth?: boolean;
  onAspectRatio?: (ratio: number, original: string) => void;
  priority?: 'low' | 'normal' | 'high';
}

export const FighterPhoto = memo(function FighterPhoto({
  fighter, style, alternate, small, emphasizeHeadshot, preferredPhotoUrl, alignTop, fitStandingWidth, onAspectRatio, priority,
}: Props) {
  const { colors } = useTheme();
  const [failure, setFailure] = useState<{ original: string; attempt: number }>();
  const [unavailablePreferred, setUnavailablePreferred] = useState<string>();
  const [loadedShape, setLoadedShape] = useState<{ uri: string; tall: boolean }>();
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const fallback = fighter?.photoUrl?.trim();
  const preferred = preferredPhotoUrl?.trim();
  const original = (preferred !== unavailablePreferred ? preferred : undefined) || fallback;
  const attempt = original && failure?.original === original ? failure.attempt : 0;
  const cdn = original ? ufcPortraitCdn(original) : undefined;
  const uri = attempt === 0 ? cdn ?? original : attempt === 1 && cdn ? original : undefined;
  const words = fighter && !fighter.firstName ? formatFighterFullName(fighter).trim().split(/\s+/) : [];
  const initials = fighter ? words.length > 1
    ? `${words[0].charAt(0)}${words.at(-1)?.charAt(0) ?? ''}`.toUpperCase()
    : formatInitials(fighter) : '—';
  const tall = uri !== undefined && (loadedShape?.uri === uri
    ? loadedShape.tall : Boolean(fitStandingWidth && standingPortraitUrl(original)));
  const crop = !small && tall && frame.width > 8 && frame.height > 14;
  const focusHeadshot = emphasizeHeadshot && original?.includes('/styles/event_results_athlete_headshot/');
  const cover = small || crop || focusHeadshot;
  const cropInset = fitStandingWidth ? portraitInsets.left
    : Math.max(portraitInsets.left, (frame.width - (frame.height - portraitInsets.top) * 0.96) / 2);

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      onLayout={small ? undefined : ({ nativeEvent: { layout: { width, height } } }) => {
        setFrame((current) => current.width === width && current.height === height ? current : { width, height });
      }}
      style={[styles.frame, small && styles.smallFrame, { backgroundColor: alternate ? colors.photoAlternate : colors.photoPlate }, style]}>
      {uri && original ? (
        <Image key={uri} accessible={false} source={{ uri, cacheKey: original }} recyclingKey={uri}
          cachePolicy="memory-disk" priority={priority}
          contentFit={cover ? 'cover' : 'contain'} contentPosition={cover || alignTop ? 'top center' : 'bottom center'}
          style={[StyleSheet.absoluteFill, small ? tall && styles.smallFullBodyCrop : styles.paperMargin,
            crop && { left: cropInset, right: cropInset }]}
          onLoad={({ source }) => {
            if (source.width <= 0 || source.height <= 0) return;
            const ratio = source.width / source.height;
            const tallImage = ratio < 0.53;
            if (tallImage || fitStandingWidth) {
              setLoadedShape((current) => current?.uri === uri && current.tall === tallImage
                ? current : { uri, tall: tallImage });
            }
            onAspectRatio?.(ratio, original);
          }}
          onError={() => {
            if (original === preferred && fallback && fallback !== original && attempt === (cdn ? 1 : 0)) {
              setUnavailablePreferred(original);
            } else {
              setFailure({ original, attempt: attempt + 1 });
            }
          }} />
      ) : (
        <>
          <View style={[styles.registration, { borderColor: colors.borderStrong }]} />
          <Text allowFontScaling={false} style={[styles.initials, small && styles.smallInitials, { color: colors.textMuted }]}>
            {initials}
          </Text>
        </>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderRadius: radii.inner, borderCurve: 'continuous' },
  smallFrame: { borderRadius: radii.sm },
  paperMargin: portraitInsets,
  smallFullBodyCrop: { top: 1, left: '-12%', right: '-12%' },
  registration: {
    position: 'absolute', width: '65%', height: '63%', borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.control,
    transform: [{ skewX: '-12deg' }],
  },
  initials: { fontFamily: fontFamilies.displayItalic, fontSize: 56, letterSpacing: -1 },
  smallInitials: { fontSize: 25, letterSpacing: 0 },
});
