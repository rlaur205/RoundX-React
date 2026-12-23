import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { motion, radii, spacing } from '@/theme/tokens';

export function BroadcastSkeleton({ showTitle = false }: { showTitle?: boolean }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const reduced = useMotionPreference();
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.set(reduced ? 1 : withRepeat(withTiming(0.5, { duration: motion.pulse }), -1, true));
    return () => cancelAnimation(pulse);
  }, [pulse, reduced]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.get() }));

  return (
    <View accessible accessibilityLabel={t.common.loading} accessibilityState={{ busy: true }}>
      <Animated.View importantForAccessibility="no-hide-descendants" style={[styles.blocks, pulseStyle]}>
        {showTitle ? <View style={[styles.title, { backgroundColor: colors.skeleton }]} /> : null}
        <View style={[styles.metadata, { backgroundColor: colors.skeleton }]} />
        <View style={[styles.poster, { backgroundColor: colors.skeleton }]} />
        <View style={styles.names}>
          <View style={[styles.name, { backgroundColor: colors.skeleton }]} />
          <View style={[styles.name, { backgroundColor: colors.skeleton }]} />
        </View>
        <View style={[styles.action, { backgroundColor: colors.skeleton }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  blocks: { gap: spacing.md },
  title: { width: '46%', height: 50, borderRadius: radii.sm },
  metadata: { width: '30%', height: 14, borderRadius: radii.xs },
  poster: { width: '100%', aspectRatio: 1.65, maxHeight: 360, borderRadius: radii.inner },
  names: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { width: '30%', height: 38, borderRadius: radii.sm },
  action: { width: '58%', height: 48, borderRadius: radii.control },
});
