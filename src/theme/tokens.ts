import { Platform } from 'react-native';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceRecessed: string;
  surfaceMuted: string;
  surfacePressed: string;
  separator: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  accentSurface: string;
  accentSubtle: string;
  redCorner: string;
  redCornerSubtle: string;
  blueCorner: string;
  blueCornerSubtle: string;
  gold: string;
  goldSurface: string;
  goldSubtle: string;
  success: string;
  successSubtle: string;
  warning: string;
  warningSubtle: string;
  danger: string;
  dangerSubtle: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabBarInactive: string;
  skeleton: string;
}

export const darkColors: ThemeColors = {
  background: '#0D0D0D',
  surface: '#171717',
  surfaceElevated: '#222222',
  surfaceRecessed: '#0A0A0A',
  surfaceMuted: '#262626',
  surfacePressed: '#262626',
  separator: '#242424',
  border: '#262626',
  borderStrong: '#343434',
  textPrimary: '#F5F5F5',
  textSecondary: '#B8B8B8',
  textMuted: '#8E8E8E',
  accent: '#E5323E',
  accentText: '#FFFFFF',
  accentSurface: '#261316',
  accentSubtle: '#261316',
  redCorner: '#E5323E',
  redCornerSubtle: '#261316',
  blueCorner: '#3B82F6',
  blueCornerSubtle: '#131B2E',
  gold: '#DFB352',
  goldSurface: '#241E11',
  goldSubtle: '#241E11',
  success: '#22C55E',
  successSubtle: '#12261A',
  warning: '#F59E0B',
  warningSubtle: '#2A2111',
  danger: '#EF4444',
  dangerSubtle: '#2B1517',
  tabBarBg: '#171717',
  tabBarBorder: '#2A2A2A',
  tabBarInactive: '#A0A0A0',
  skeleton: '#222222',
};

export const lightColors: ThemeColors = {
  background: '#F6F6F6',
  surface: '#FFFFFF',
  surfaceElevated: '#EEEEEE',
  surfaceRecessed: '#E5E5E5',
  surfaceMuted: '#E6E6E6',
  surfacePressed: '#ECECEC',
  separator: '#E6E6E6',
  border: '#E0E0E0',
  borderStrong: '#CCCCCC',
  textPrimary: '#111111',
  textSecondary: '#3D3D3D',
  textMuted: '#595959',
  accent: '#C91D2A',
  accentText: '#FFFFFF',
  accentSurface: '#FDECEF',
  accentSubtle: '#FDECEF',
  redCorner: '#C91D2A',
  redCornerSubtle: '#FDECEF',
  blueCorner: '#1E56D9',
  blueCornerSubtle: '#EBF2FE',
  gold: '#A87B18',
  goldSurface: '#FBF4E2',
  goldSubtle: '#FBF4E2',
  success: '#15803D',
  successSubtle: '#E9F8EF',
  warning: '#D97706',
  warningSubtle: '#FEF5E7',
  danger: '#C91D2A',
  dangerSubtle: '#FDECEF',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#E0E0E0',
  tabBarInactive: '#525252',
  skeleton: '#EAEAEA',
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  xs: 4,
  sm: 8,
  control: 10,
  inner: 12,
  section: 18,
  card: 20,
  lg: 22,
  pill: 999,
} as const;

export const fontFamilies = {
  displaySemiBold: 'BarlowCondensed_600SemiBold',
  displayBold: 'BarlowCondensed_700Bold',
  sansRegular: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemiBold: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
  mono: Platform.select({
    ios: 'ui-monospace',
    android: 'monospace',
    default: 'monospace',
  }),
} as const;

export const typography = {
  displayClock: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 30,
    lineHeight: 32,
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
  displayNumber: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 24,
    lineHeight: 26,
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
  displayRank: {
    fontFamily: fontFamilies.displaySemiBold,
    fontSize: 20,
    lineHeight: 22,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
  screenTitle: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
  },
  sectionTitle: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  heroTitle: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.4,
  },
  fighterName: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  cardTitle: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  body: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  bodyMedium: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  micro: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11,
    lineHeight: 14,
  },
  tabular: {
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
} as const;

export const broadcastColors = {
  dark: { dock: 'rgba(25,25,25,0.80)', header: 'rgba(13,13,13,0.94)', liveLabel: '#FF6870', titleLabel: '#DFB352' },
  light: { dock: 'rgba(255,255,255,0.83)', header: 'rgba(246,246,246,0.95)', liveLabel: '#AB1825', titleLabel: '#77560F' },
  photo: '#242424',
  photoAlternate: '#303030',
  photoInk: '#FFFFFF',
  photoMuted: '#CCCCCC',
  photoWash: 'rgba(0,0,0,0.13)',
  clock: '#141414',
} as const;

export const broadcastType = {
  event: { fontFamily: fontFamilies.displayBold, fontSize: 54, letterSpacing: -0.8 },
  name: { fontFamily: fontFamilies.displayBold, fontSize: 33 },
  section: { fontFamily: fontFamilies.displayBold, fontSize: 29 },
  initial: { fontFamily: fontFamilies.displayBold, fontSize: 70, letterSpacing: -2 },
  label: { ...typography.micro, letterSpacing: 1.1 },
  clock: { ...typography.displayClock, fontSize: 32 },
} as const;

export const motion = {
  press: 115,
  release: 155,
  reveal: 230,
  pulse: 850,
} as const;
