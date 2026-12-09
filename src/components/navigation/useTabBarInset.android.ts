import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme/tokens';
import { FLOATING_BAR } from './tabBarMetrics';

/** Espacio inferior reservado en Android para que el contenido nunca quede bajo la barra flotante. */
export function useTabBarInset(): number {
  const insets = useSafeAreaInsets();
  return (
    Math.max(insets.bottom, 16) +
    FLOATING_BAR.bottomGap +
    FLOATING_BAR.height +
    spacing.xxxl +
    spacing.md
  );
}
