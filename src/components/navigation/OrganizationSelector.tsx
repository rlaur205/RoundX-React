import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { AppIcon } from '@/components/ui/AppIcon';
import { Text } from '@/components/ui/LocalizedText';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useSettings } from '@/hooks/useSettings';
import { useI18n } from '@/i18n/I18nContext';
import { rafLabels } from '@/i18n/raf';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, spacing, typography } from '@/theme/tokens';
import { organizations, type OrganizationId } from '@/types/organization';
import { haptics } from '@/utils/haptics';

type Scope = 'home' | 'events' | 'rankings' | 'fighters';
type Selection = { scope: Scope; id: OrganizationId };
const SelectorContext = createContext<{
  scope: Scope | null;
  pending: Selection | null;
  open: (scope: Scope) => void;
  complete: (selection: Selection) => void;
}>({ scope: null, pending: null, open: () => {}, complete: () => {} });
const PrepareContext = createContext<(() => void) | null>(null);
const sheetCurve = Easing.bezier(0.32, 0.72, 0, 1);

export function useOrganizationReady(ready: boolean) {
  const complete = use(PrepareContext);
  useEffect(() => {
    if (ready) complete?.();
  }, [ready, complete]);
}

export function OrganizationContent({ scope, ufc, raf }: { scope: Scope; ufc: ReactNode; raf: ReactNode }) {
  const { settings } = useSettings();
  const { pending, complete } = use(SelectorContext);
  const active = settings.organization;
  const selection = pending?.scope === scope ? pending : null;
  const finish = useCallback(() => {
    if (selection) complete(selection);
  }, [complete, selection]);

  return <View style={styles.content}>
    {organizations.map(({ id }) => {
      const visible = id === active;
      if (!visible && id !== selection?.id) return null;
      return <View key={id} style={visible ? styles.content : styles.preview}
        pointerEvents={visible ? 'auto' : 'none'} accessibilityElementsHidden={!visible}
        importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}>
        <PrepareContext value={visible ? null : finish}>{id === 'ufc' ? ufc : raf}</PrepareContext>
      </View>;
    })}
  </View>;
}

export function OrganizationSelector({ scope = 'home' }: { scope?: Scope }) {
  const { settings } = useSettings();
  const { colors } = useTheme();
  const { locale } = useI18n();
  const { scope: opened, open } = use(SelectorContext);
  const labels = rafLabels(locale);
  const mark = settings.organization.toUpperCase();

  return (
    <Pressable testID="organization-select" accessibilityRole="button" accessibilityState={{ expanded: opened === scope }}
      accessibilityLabel={labels.organization + ': ' + mark} onPress={() => open(scope)}
      style={({ pressed }) => [styles.trigger, { backgroundColor: pressed ? colors.surfacePressed : colors.surfaceElevated, borderColor: colors.border }]}>
      <View style={[styles.indicator, { backgroundColor: colors.accent }]} />
      <Text style={[editorial.label, { color: colors.textPrimary }]}>{mark}</Text>
      <AppIcon name="down" size={14} color={colors.textMuted} />
    </Pressable>
  );
}

export function OrganizationSelectorProvider({ children }: { children: ReactNode }) {
  const { settings, setOrganization } = useSettings();
  const { colors } = useTheme();
  const { direction, locale } = useI18n();
  const { bottom, top } = useSafeAreaInsets();
  const reduced = useMotionPreference();
  const labels = rafLabels(locale);
  const [scope, setScope] = useState<Scope | null>(null);
  const [pending, setPending] = useState<Selection | null>(null);
  const request = useRef<Selection | null>(null);
  const progress = useSharedValue(0);
  const shade = useAnimatedStyle(() => ({ opacity: progress.value }));
  const slide = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: interpolate(progress.value, [0, 1], [64, 0]) }],
  }));

  const hide = useCallback(() => setScope(null), []);
  const close = useCallback(() => {
    request.current = null;
    setPending(null);
    if (reduced) {
      hide();
    } else {
      progress.set(withTiming(0, { duration: 185, easing: sheetCurve }, (finished) => {
        if (finished) scheduleOnRN(hide);
      }));
    }
  }, [hide, progress, reduced]);
  const open = useCallback((nextScope: Scope) => {
    progress.set(0);
    setScope(nextScope);
  }, [progress]);

  const complete = useCallback((selection: Selection) => {
    if (selection !== request.current) return;
    setOrganization(selection.id);
  }, [setOrganization]);

  useEffect(() => {
    if (!pending || settings.organization !== pending.id) return;
    // Let the prepared screen paint under the scrim before the sheet reveals it.
    const frame = requestAnimationFrame(close);
    return () => cancelAnimationFrame(frame);
  }, [close, pending, settings.organization]);

  return <SelectorContext value={{ scope, pending, open, complete }}>
    {children}
    <Modal transparent visible={scope !== null} animationType="none" onRequestClose={close} onShow={() => {
      progress.set(withTiming(1, { duration: reduced ? 0 : 260, easing: sheetCurve }));
    }}>
      <View style={[styles.overlay, { direction, paddingTop: top + spacing.sm }]} accessibilityViewIsModal>
        <Animated.View style={[styles.scrim, shade]}>
          <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View style={[styles.sheet, slide, {
          backgroundColor: colors.surface, borderColor: colors.borderStrong, paddingBottom: bottom + spacing.md,
        }]}>
          <View accessible={false} style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={[editorial.headline, styles.title, { color: colors.textPrimary }]}>{labels.organization}</Text>
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={labels.close}
              style={[styles.close, { backgroundColor: colors.surfaceElevated }]}>
              <AppIcon name="close" size={20} color={colors.textPrimary} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.options}>
            {organizations.map(({ id, name }) => {
              const selected = id === settings.organization;
              const loading = pending?.id === id;
              return (
                <Pressable key={id} testID={'organization-' + id} accessibilityRole="radio"
                  accessibilityState={{ checked: selected, busy: loading, disabled: pending !== null && !loading }}
                  accessibilityLabel={name} disabled={pending !== null}
                  onPress={() => {
                    if (selected) { close(); return; }
                    if (!scope || request.current) return;
                    haptics.tabSelection();
                    const next = { scope, id };
                    request.current = next;
                    setPending(next);
                  }}
                  style={({ pressed }) => [styles.option, {
                    backgroundColor: selected ? colors.accentSubtle : pressed ? colors.surfacePressed : colors.surfaceElevated,
                    borderColor: selected ? colors.accent : colors.border,
                  }]}>
                  <View style={[styles.monogram, { backgroundColor: id === 'raf' ? colors.accent : colors.signal }]}>
                    <Text style={[editorial.section, { color: id === 'raf' ? colors.accentText : colors.signalInk }]}>{id.toUpperCase()}</Text>
                  </View>
                  <View style={styles.copy}>
                    <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>{name}</Text>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>{id === 'raf' ? labels.wrestling : 'MMA'}</Text>
                  </View>
                  {loading ? <ActivityIndicator size="small" color={colors.accent} />
                    : selected ? <View style={[styles.radio, { backgroundColor: colors.accent }]}>
                      <AppIcon name="check" size={15} color={colors.accentText} />
                    </View> : <View style={[styles.radio, { borderWidth: 1, borderColor: colors.borderStrong }]} />}
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  </SelectorContext>;
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  preview: { ...StyleSheet.absoluteFill, opacity: 0 },
  trigger: { minHeight: 44, paddingHorizontal: 11, gap: 6, flexDirection: 'row', alignItems: 'center',
    borderRadius: radii.control, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth },
  indicator: { width: 5, height: 5, borderRadius: radii.pill },
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.53)' },
  sheet: { width: '100%', maxWidth: 540, maxHeight: '100%', paddingHorizontal: 16, paddingTop: 8, gap: 12,
    borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.lg, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth },
  handle: { width: 32, height: 3, borderRadius: radii.pill, alignSelf: 'center' },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingStart: 3, gap: 10 },
  title: { flexShrink: 1 },
  close: { width: 44, height: 44, borderRadius: radii.pill, justifyContent: 'center', alignItems: 'center' },
  options: { gap: 8, paddingBottom: 2 },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 72, padding: 10, gap: 11, borderRadius: radii.inner,
    borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth },
  monogram: { minWidth: 52, minHeight: 46, paddingHorizontal: 6, justifyContent: 'center', alignItems: 'center', borderRadius: radii.sm },
  radio: { width: 22, height: 22, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 3 },
});
