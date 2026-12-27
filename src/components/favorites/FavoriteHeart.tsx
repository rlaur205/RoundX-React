import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AppIcon } from '@/components/ui/AppIcon';
import { favoritesStore, useFavorites } from '@/hooks/useFavorites';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { favoriteLabels } from '@/i18n/favorites';
import { useI18n } from '@/i18n/I18nContext';
import { isSameFavorite } from '@/services/favoritesStore';
import { useTheme } from '@/theme/ThemeContext';
import { radii } from '@/theme/tokens';
import type { FavoriteAthlete } from '@/types/favorites';

function HeartButton({ label, selected, disabled, animate, onPress }: {
  label: string; selected?: boolean; disabled?: boolean; animate?: boolean; onPress: () => void;
}) {
  const { colors } = useTheme();
  const transition = animate ? { transitionProperty: 'opacity', transitionDuration: 120 } as const : undefined;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, {
        backgroundColor: pressed ? colors.surfacePressed : selected ? colors.accentSubtle : colors.surfaceElevated,
        borderColor: colors.border,
        opacity: disabled ? 0.55 : 1,
      }]}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.icon}>
        <Animated.View style={[styles.layer, transition, { opacity: selected ? 0 : 1 }]}>
          <AppIcon name="heart" color={colors.textSecondary} size={21} />
        </Animated.View>
        {selected !== undefined ? (
          <Animated.View style={[styles.layer, transition, { opacity: selected ? 1 : 0 }]}>
            <AppIcon name="heartFilled" color={colors.accent} size={21} />
          </Animated.View>
        ) : null}
      </View>
    </Pressable>
  );
}

export function OpenFavoritesButton() {
  const { locale } = useI18n();
  return <HeartButton label={favoriteLabels[locale].title} onPress={() => router.push('/favorites')} />;
}

export function ToggleFavoriteButton({ athlete }: { athlete: FavoriteAthlete }) {
  const { locale } = useI18n();
  const { status, entries } = useFavorites();
  const reduced = useMotionPreference();
  const labels = favoriteLabels[locale];
  const selected = entries.some((entry) => isSameFavorite(entry, athlete));

  return <HeartButton label={selected ? labels.remove : labels.add} selected={selected}
    disabled={status !== 'ready'} animate={!reduced} onPress={() => favoritesStore.toggle(athlete)} />;
}

const target = Platform.OS === 'android' ? 48 : 44;
const styles = StyleSheet.create({
  button: { width: target, height: target, borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 21, height: 21 },
  layer: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
