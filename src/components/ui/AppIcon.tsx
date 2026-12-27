import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';

import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';

export type AppIconName =
  | 'home'
  | 'events'
  | 'rankings'
  | 'fighters'
  | 'heart'
  | 'heartFilled'
  | 'settings'
  | 'search'
  | 'close'
  | 'chevronRight'
  | 'chevronLeft'
  | 'arrowUpRight'
  | 'podium'
  | 'sliders'
  | 'clock'
  | 'timer'
  | 'location'
  | 'trophy'
  | 'bell'
  | 'moon'
  | 'sun'
  | 'system'
  | 'dataSaver'
  | 'language'
  | 'info'
  | 'refresh'
  | 'error'
  | 'up'
  | 'down'
  | 'ruler'
  | 'scale'
  | 'shield'
  | 'bolt'
  | 'check'
  | 'mma';

const ICON_MAP: Record<
  AppIconName,
  { ios: SFSymbol; android: AndroidSymbol }
> = {
  home: { ios: 'house.fill', android: 'home' },
  events: { ios: 'calendar', android: 'calendar_month' },
  rankings: { ios: 'trophy.fill', android: 'emoji_events' },
  fighters: { ios: 'person.2.fill', android: 'group' },
  heart: { ios: 'heart', android: 'favorite_border' },
  heartFilled: { ios: 'heart.fill', android: 'favorite' },
  settings: { ios: 'gearshape.fill', android: 'settings' },
  search: { ios: 'magnifyingglass', android: 'search' },
  close: { ios: 'xmark.circle.fill', android: 'close' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right' },
  chevronLeft: { ios: 'chevron.left', android: 'chevron_left' },
  arrowUpRight: { ios: 'arrow.up.right', android: 'north_east' },
  podium: { ios: 'chart.bar.xaxis', android: 'leaderboard' },
  sliders: { ios: 'slider.horizontal.3', android: 'tune' },
  clock: { ios: 'clock', android: 'schedule' },
  timer: { ios: 'timer', android: 'timer' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on' },
  trophy: { ios: 'trophy.fill', android: 'emoji_events' },
  bell: { ios: 'bell.fill', android: 'notifications' },
  moon: { ios: 'moon', android: 'dark_mode' },
  sun: { ios: 'sun.max', android: 'light_mode' },
  system: { ios: 'circle.lefthalf.filled', android: 'contrast' },
  dataSaver: { ios: 'antenna.radiowaves.left.and.right', android: 'data_saver_on' },
  language: { ios: 'globe', android: 'language' },
  info: { ios: 'info.circle', android: 'info' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh' },
  error: { ios: 'exclamationmark.triangle', android: 'error_outline' },
  up: { ios: 'arrow.up', android: 'arrow_upward' },
  down: { ios: 'arrow.down', android: 'arrow_downward' },
  ruler: { ios: 'ruler', android: 'straighten' },
  scale: { ios: 'scalemass', android: 'scale' },
  shield: { ios: 'shield.fill', android: 'shield' },
  bolt: { ios: 'bolt.fill', android: 'bolt' },
  check: { ios: 'checkmark', android: 'check' },
  mma: { ios: 'figure.boxing', android: 'sports_mma' },
};

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export function AppIcon({ name, size = 18, color, style }: AppIconProps) {
  const { colors } = useTheme();
  const { direction } = useI18n();
  const icon = direction === 'rtl' && name === 'chevronRight' ? 'chevronLeft'
    : direction === 'rtl' && name === 'chevronLeft' ? 'chevronRight' : name;
  const entry = ICON_MAP[icon];

  return (
    <SymbolView
      name={{
        ios: entry.ios,
        android: entry.android,
        web: entry.android,
      }}
      size={size}
      tintColor={color ?? colors.textSecondary}
      style={style}
    />
  );
}
