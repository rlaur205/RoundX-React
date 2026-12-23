import { Image } from 'expo-image';
import { memo, useCallback, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { homeMotion, homeShape } from '@/theme/home';
import type { Fighter } from '@/types/mma';
import { formatFighterFullName } from '@/utils/formatters';

const portraits: Record<string, number> = {
  'ilia topuria': require('../../../assets/images/topuria-portrait.webp'),
  'movsar evloev': require('../../../assets/images/evloev-portrait.webp'),
};

export type PortraitFighter = Pick<Fighter, 'id' | 'name' | 'firstName' | 'lastName' | 'photoUrl'>;
type Source = string | number;
type Corner = 'red' | 'blue';
type Pair = Record<Corner, Source>;

function sourceFor(fighter?: PortraitFighter): Source | undefined {
  if (!fighter) return undefined;
  return portraits[formatFighterFullName(fighter).toLowerCase()] ?? (fighter.photoUrl?.trim() || undefined);
}

export function useFightPortraits(red?: PortraitFighter, blue?: PortraitFighter) {
  const [failed, setFailed] = useState<Partial<Pair>>({});
  const redSource = sourceFor(red);
  const blueSource = sourceFor(blue);
  const photos = redSource && redSource !== failed.red && blueSource && blueSource !== failed.blue
    ? { red: redSource, blue: blueSource }
    : undefined;
  const onPhotoError = useCallback((corner: Corner, source: Source) => {
    setFailed((previous) => previous[corner] === source ? previous : { ...previous, [corner]: source });
  }, []);
  return { photos, onPhotoError };
}

interface Props {
  photos: Pair;
  height: number;
  scroll?: SharedValue<number>;
  squareBottom?: boolean;
  onPhotoError: (corner: Corner, source: Source) => void;
  children?: ReactNode;
}

const redPosition = { left: '48%', top: '8%' } as const;
const bluePosition = { left: '55%', top: '17%' } as const;
const bleed = homeMotion.parallax;

function PortraitMotion({ scroll, height, children }: { scroll: SharedValue<number>; height: number; children: ReactNode }) {
  const parallax = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(scroll.get(), [0, height], [0, bleed], 'clamp') }],
  }));
  return <Animated.View style={[styles.photos, styles.bleed, parallax]}>{children}</Animated.View>;
}

export const FightPortraits = memo(function FightPortraits({ photos, height, scroll, squareBottom, onPhotoError, children }: Props) {
  const halfLean = Math.tan(9 * Math.PI / 180) * height / 2;
  const images = (
    <>
      <Image accessible={false} source={photos.red} recyclingKey={String(photos.red)}
        cachePolicy="memory-disk" contentFit="cover" contentPosition={redPosition}
        style={styles.left} onError={() => onPhotoError('red', photos.red)} />
      <View style={styles.rightMask}>
        <Image accessible={false} source={photos.blue} recyclingKey={String(photos.blue)}
          cachePolicy="memory-disk" contentFit="cover" contentPosition={bluePosition}
          style={[styles.rightImage, { left: -halfLean }]} onError={() => onPhotoError('blue', photos.blue)} />
      </View>
    </>
  );
  return (
    <View style={[styles.poster, squareBottom && styles.squareBottom, { height }]}>
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.photos}>
        {scroll ? <PortraitMotion scroll={scroll} height={height}>{images}</PortraitMotion> : images}
      </View>
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  poster: {
    backgroundColor: '#202024', overflow: 'hidden', borderRadius: homeShape.portraitRadius,
    borderCurve: 'continuous',
  },
  squareBottom: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  photos: StyleSheet.absoluteFill,
  bleed: { top: -bleed },
  left: { position: 'absolute', width: '61%', top: 0, bottom: 0 },
  rightMask: {
    position: 'absolute', top: -36, bottom: -36, left: '52%', right: -42, overflow: 'hidden',
    transform: [{ rotate: '9deg' }], transformOrigin: 'left center',
  },
  rightImage: {
    position: 'absolute', top: 36, bottom: 36, right: 42, transform: [{ rotate: '-9deg' }],
    transformOrigin: 'left center',
  },
});
