import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export const haptics = {
  selection(): void {
    if (Platform.OS === 'web') return;
    Haptics.selectionAsync().catch(() => {});
  },
  light(): void {
    if (Platform.OS === 'web') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  medium(): void {
    if (Platform.OS === 'web') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
};
