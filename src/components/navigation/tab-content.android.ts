import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { androidDock } from './dock-metrics';

export const tabContentInsetAdjustment = 'never' as const;
export const tabContentTopSpacing = 16;

export function useTabContentBottomSpacing(): number {
  const { bottom } = useSafeAreaInsets();
  return bottom + androidDock.offset + androidDock.height + androidDock.contentGap;
}
