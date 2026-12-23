import { Easing, ReduceMotion } from 'react-native-reanimated';

import { darkColors, fontFamilies, lightColors, type ThemeColors } from './tokens';

function homePalette(colors: ThemeColors) {
  return {
    text: colors.textPrimary, secondary: colors.textSecondary, muted: colors.textMuted,
    line: colors.separator, plate: colors.surfaceElevated,
    red: colors.redCorner, blue: colors.blueCorner, gold: colors.gold,
    winInk: colors.background, highlight: colors.surfacePressed,
  };
}

export const homeColors = { dark: homePalette(darkColors), light: homePalette(lightColors) };

export type HomeColors = ReturnType<typeof homePalette>;

export const homeShape = { touchTarget: 48 } as const;

export const homeType = {
  heading: { fontFamily: fontFamilies.sansBold, fontSize: 16, lineHeight: 22, letterSpacing: -0.38 },
  name: { fontFamily: fontFamilies.sansSemiBold, fontSize: 23, lineHeight: 28, letterSpacing: -0.7 },
  mainClock: { fontFamily: fontFamilies.sansSemiBold, fontSize: 32, lineHeight: 36, letterSpacing: -1.35 },
  date: { fontFamily: fontFamilies.sansSemiBold, fontSize: 22, lineHeight: 29, letterSpacing: -0.55 },
  control: { fontFamily: fontFamilies.sansBold, fontSize: 13, lineHeight: 18 },
  row: { fontFamily: fontFamilies.sansBold, fontSize: 12, lineHeight: 17 },
  meta: { fontFamily: fontFamilies.sansSemiBold, fontSize: 11, lineHeight: 16 },
  small: { fontFamily: fontFamilies.sansMedium, fontSize: 10, lineHeight: 14 },
} as const;

const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

export const homeMotion = {
  easeOut,
  press: { duration: 120, easing: easeOut, reduceMotion: ReduceMotion.System },
  release: { duration: 150, easing: easeOut, reduceMotion: ReduceMotion.System },
  refresh: { duration: 220, easing: easeOut, reduceMotion: ReduceMotion.System },
} as const;
