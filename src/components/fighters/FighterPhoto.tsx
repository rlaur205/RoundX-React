import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii } from '@/theme/tokens';
import type { Fighter } from '@/types/mma';
import { formatFighterFullName, formatInitials } from '@/utils/formatters';
import { ufcPortraitCdn } from './portrait-source';

export type PortraitFighter = Pick<Fighter, 'id' | 'name' | 'firstName' | 'lastName' | 'photoUrl'>;

interface Props {
  fighter?: PortraitFighter;
  style?: StyleProp<ViewStyle>;
  alternate?: boolean;
  small?: boolean;
  emphasizeHeadshot?: boolean;
  priority?: 'low' | 'normal' | 'high';
}

export const FighterPhoto = memo(function FighterPhoto({ fighter, style, alternate, small, emphasizeHeadshot, priority }: Props) {
  const { colors } = useTheme();
  const [failure, setFailure] = useState<{ original: string; attempt: number }>();
  const [tallUrl, setTallUrl] = useState<string>();
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const original = fighter?.photoUrl?.trim();
  const attempt = original && failure?.original === original ? failure.attempt : 0;
  const cdn = original ? ufcPortraitCdn(original) : undefined;
  const uri = attempt === 0 ? cdn ?? original : attempt === 1 && cdn ? original : undefined;
  const words = fighter && !fighter.firstName ? formatFighterFullName(fighter).trim().split(/\s+/) : [];
  const initials = fighter ? words.length > 1
    ? `${words[0].charAt(0)}${words.at(-1)?.charAt(0) ?? ''}`.toUpperCase()
    : formatInitials(fighter) : '—';
  const tall = uri !== undefined && uri === tallUrl;
  // Full-body cutouts need a closer crop in small spaces than the dedicated headshots.
  const crop = tall && frame.width > 8 && frame.height > 14;
  const focusHeadshot = emphasizeHeadshot && original?.includes('/styles/event_results_athlete_headshot/');
  const cover = small || crop || focusHeadshot;
  const cropInset = Math.max(4, (frame.width - (frame.height - 7) * 0.96) / 2);

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      onLayout={small ? undefined : ({ nativeEvent: { layout: { width, height } } }) => {
        setFrame((current) => current.width === width && current.height === height ? current : { width, height });
      }}
      style={[styles.frame, small && styles.smallFrame, { backgroundColor: alternate ? colors.photoAlternate : colors.photoPlate }, style]}>
      {uri && original ? (
        <Image key={uri} accessible={false} source={{ uri, cacheKey: original }} recyclingKey={uri}
          cachePolicy="memory-disk" priority={priority}
          contentFit={cover ? 'cover' : 'contain'} contentPosition={cover ? 'top center' : 'bottom center'}
          style={[StyleSheet.absoluteFill, small ? tall && styles.smallFullBodyCrop : styles.paperMargin,
            crop && { left: cropInset, right: cropInset }]}
          onLoad={({ source }) => {
            if (source.height > 0 && source.width / source.height < 0.53) setTallUrl(uri);
          }}
          onError={() => setFailure({ original, attempt: attempt + 1 })} />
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
  paperMargin: { top: 7, left: 4, right: 4 },
  smallFullBodyCrop: { top: 1, left: '-12%', right: '-12%' },
  registration: {
    position: 'absolute', width: '65%', height: '63%', borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.control,
    transform: [{ skewX: '-12deg' }],
  },
  initials: { fontFamily: fontFamilies.displayItalic, fontSize: 56, letterSpacing: -1 },
  smallInitials: { fontSize: 25, letterSpacing: 0 },
});
