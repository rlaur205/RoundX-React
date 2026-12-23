import { Easing, ReduceMotion } from 'react-native-reanimated';

import { fontFamilies } from './tokens';

export const homeColors = {
  dark: {
    base: '#0c0c0e', panel: '#1c1c1f', text: '#f7f6f3', secondary: '#bebdc2', muted: '#9f9fa6',
    line: '#343437', plate: '#252528', plateLine: '#39393d',
    red: '#ff6572', blue: '#77a8ff', gold: '#e2b859',
    button: '#eae9e5', buttonText: '#17171a',
    glassEdge: 'rgba(244,244,246,0.20)', header: 'rgba(12,12,14,0.86)', rim: 'rgba(255,255,255,0.13)', dockMaterial: 'rgba(32,32,35,0.96)', winInk: '#101013', selected: 'rgba(255,255,255,0.12)',
    highlight: 'rgba(255,255,255,0.06)', shadow: 'rgba(0,0,0,0.50)',
  },
  light: {
    base: '#f2f1ee', panel: '#fdfcf9', text: '#16161a', secondary: '#45454b', muted: '#5c5c66',
    line: '#dddbd8', plate: '#e9e7e3', plateLine: '#dedbd7',
    red: '#b71f31', blue: '#2358b9', gold: '#785817',
    button: '#1b1b1e', buttonText: '#fffefa',
    glassEdge: 'rgba(255,255,255,0.93)', header: 'rgba(242,241,238,0.88)', rim: 'rgba(255,255,255,0.72)', dockMaterial: 'rgba(251,250,247,0.96)', winInk: '#fffefa', selected: 'rgba(36,36,42,0.085)',
    highlight: 'rgba(22,22,26,0.06)', shadow: 'rgba(35,32,29,0.14)',
  },
} as const;

export type HomeColors = Record<keyof typeof homeColors.dark, string>;

export const homeShape = {
  edge: 20,
  maxWidth: 620,
  portraitHeight: 236,
  portraitRadius: 26,
  portraitInset: 9,
  panelRadius: 24,
  panelInset: 14,
  panelOverlap: 16,
  headerHeight: 47,
  touchTarget: 48,
} as const;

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
  dockSpring: { duration: 330, dampingRatio: 0.78, reduceMotion: ReduceMotion.System },
  parallax: 9,
} as const;
