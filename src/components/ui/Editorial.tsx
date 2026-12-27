import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { AppIcon } from '@/components/ui/AppIcon';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, fontFamilies, radii, typography } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

export const editorialStyles = StyleSheet.create({
  page: { alignSelf: 'center', width: '100%', maxWidth: editorial.maxWidth, paddingHorizontal: editorial.gutter },
});

export function Wordmark() {
  const { colors } = useTheme();
  return (
    <Text accessibilityRole="header" accessibilityLabel="RoundX" style={[styles.wordmark, { color: colors.textPrimary }]}>
      ROUND<Text style={{ color: colors.accent }}>X</Text>
    </Text>
  );
}

export function PageHeading({ title, meta, action }: { title: string; meta?: string; action?: ReactNode }) {
  const { colors } = useTheme();
  const heading = (
    <View style={[styles.heading, action ? styles.headingText : undefined]}>
      <Text accessibilityRole="header" style={[editorial.display, { color: colors.textPrimary }]}>{title}</Text>
      {meta ? <Text style={[editorial.label, { color: colors.textSecondary }]}>{meta}</Text> : null}
    </View>
  );
  return action ? <View style={styles.headingWithAction}>{heading}{action}</View> : heading;
}

export function SectionHeading({ title, action }: { title: string; action?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[editorial.section, styles.sectionText, { color: colors.textPrimary }]}>{title}</Text>
      {action}
    </View>
  );
}

export function EditorialAction({ label, onPress, primary, back }: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  back?: boolean;
}) {
  const { colors } = useTheme();
  const color = primary ? colors.signalInk : colors.textPrimary;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.action, primary && styles.primary,
        { backgroundColor: primary ? colors.signal : 'transparent', opacity: pressed ? 0.72 : 1 }]}>
      {back ? <AppIcon name="chevronLeft" color={color} size={16} /> : null}
      <Text style={[typography.bodyMedium, styles.actionText, { color }]}>{label}</Text>
      {back ? null : <AppIcon name={primary ? 'arrowUpRight' : 'chevronRight'} color={color} size={16} />}
    </Pressable>
  );
}

interface Option<T extends string | number> {
  id: T;
  label: string;
  spoken?: string;
  live?: boolean;
}

export function EditorialTabs<T extends string | number>({ options, selected, onSelect, scroll, label, rounded }: {
  options: readonly Option<T>[];
  selected: T;
  onSelect: (id: T) => void;
  scroll?: boolean;
  rounded?: boolean;
  label?: string;
}) {
  const { colors } = useTheme();
  const tabs = (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={[styles.tabs, scroll ? styles.scrollTabs : { backgroundColor: colors.surfaceRecessed }, rounded && !scroll && styles.roundedTrack]}>
      {options.map(({ id, label, spoken, live }) => {
        const active = id === selected;
        return (
          <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: active }}
            accessibilityLabel={spoken ?? label}
            onPress={() => {
              if (active) return;
              haptics.tabSelection();
              onSelect(id);
            }}
            style={[styles.tab, !scroll && styles.equalTab]}>
            {({ pressed }) => (
              <View style={[styles.tabSurface, rounded && styles.roundedTab, {
                backgroundColor: active ? colors.signal
                  : pressed ? colors.surfacePressed : scroll ? colors.surface : 'transparent',
              }]}>
                {live ? <View style={[styles.live, {
                  backgroundColor: colors.redCorner,
                  borderColor: active ? colors.signalInk : colors.redCorner,
                }]} /> : null}
                <Text style={[typography.caption, styles.tabLabel, {
                  color: active ? colors.signalInk : colors.textMuted,
                  fontFamily: active ? fontFamilies.sansBold : fontFamilies.sansMedium,
                }]}>{label}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
  return scroll ? <ScrollView horizontal showsHorizontalScrollIndicator={false}
    keyboardShouldPersistTaps="handled" contentContainerStyle={styles.rail}>{tabs}</ScrollView> : tabs;
}

export function EditorialSearch({ clearLabel, ...props }: TextInputProps & { clearLabel: string }) {
  const { colors } = useTheme();
  const { direction } = useI18n();
  return (
    <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <AppIcon name="search" size={19} color={colors.textMuted} />
      <TextInput {...props} accessibilityLabel={props.accessibilityLabel ?? props.placeholder}
        placeholderTextColor={colors.textMuted} returnKeyType="search"
        style={[styles.input, { color: colors.textPrimary, writingDirection: direction, textAlign: direction === 'rtl' ? 'right' : 'left' }]} />
      {props.value ? (
        <Pressable accessibilityRole="button" accessibilityLabel={clearLabel} onPress={() => props.onChangeText?.('')}
          style={styles.clear}>
          <AppIcon name="close" size={17} color={colors.textPrimary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  headingWithAction: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headingText: { flex: 1, minWidth: 0 },
  wordmark: { fontFamily: fontFamilies.displayItalic, fontSize: 33, lineHeight: 36, letterSpacing: -0.4 },
  heading: { paddingBottom: 4, gap: 2 },
  section: {
    paddingVertical: 2, flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'space-between', alignItems: 'center', gap: 4,
  },
  sectionText: { flexShrink: 1 },
  action: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  primary: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: radii.inner, borderCurve: 'continuous' },
  actionText: { flexShrink: 1 },
  tabs: { flexDirection: 'row', borderRadius: radii.inner, paddingHorizontal: 3, gap: 3 },
  roundedTrack: { borderRadius: radii.control, overflow: 'hidden' },
  roundedTab: { borderRadius: radii.control, overflow: 'hidden' },
  scrollTabs: { paddingHorizontal: 0, paddingVertical: 4, gap: 6 },
  rail: { flexGrow: 1 },
  tab: {
    minWidth: 44, minHeight: 44, justifyContent: 'center',
  },
  tabSurface: {
    minHeight: 33, paddingVertical: 4, paddingHorizontal: 12, borderRadius: radii.control,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
  },
  equalTab: { flex: 1, minWidth: 0 },
  tabLabel: { flexShrink: 1, textAlign: 'center' },
  live: { height: 6, width: 6, borderRadius: 3, borderWidth: StyleSheet.hairlineWidth },
  search: {
    minHeight: 50, borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.inner, paddingStart: 13,
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  input: { flex: 1, paddingVertical: 10, paddingEnd: 8 },
  clear: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
