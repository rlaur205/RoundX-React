import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import { createFavoritesStore } from '@/services/favoritesStore';

export const favoritesStore = createFavoritesStore(AsyncStorage);

export function useFavorites() {
  const state = useSyncExternalStore(favoritesStore.subscribe, favoritesStore.getSnapshot, favoritesStore.getServerSnapshot);
  useEffect(() => {
    void favoritesStore.load();
  }, []);
  return state;
}
