import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** iOS y web: NativeTabs gestiona la barra del sistema; se conserva el margen previo. */
export function useTabBarInset(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom + 100;
}
