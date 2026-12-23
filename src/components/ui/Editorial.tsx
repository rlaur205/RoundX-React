import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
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

export function PageHeading({ title, meta }: { title: string; meta?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={[editorial.display, { color: colors.textPrimary }]}>{title}</Text>
      {meta ? <Text style={[editorial.label, { color: colors.textSecondary }]}>{meta}</Text> : null}
    </View>
  );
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

export function EditorialTabs<T extends string | number>({ options, selected, onSelect, scroll, label }: {
  options: readonly Option<T>[];
  selected: T;
  onSelect: (id: T) => void;
  scroll?: boolean;
  label?: string;
}) {
  const { colors, isDark } = useTheme();
  const tabs = (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={[styles.tabs, scroll ? styles.scrollTabs : { backgroundColor: colors.surfaceRecessed }]}>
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
            style={({ pressed }) => [styles.tab, !scroll && styles.equalTab, {
              backgroundColor: active ? (scroll ? colors.accentSubtle : isDark ? colors.surfaceElevated : colors.surface)
                : pressed ? colors.surfacePressed : scroll ? colors.surface : 'transparent',
            }]}>
            {live ? <View style={[styles.live, { backgroundColor: colors.redCorner }]} /> : null}
            <Text style={[typography.caption, styles.tabLabel, {
              color: active ? scroll ? colors.accent : colors.textPrimary : colors.textMuted,
              fontFamily: active ? fontFamilies.sansBold : fontFamilies.sansMedium,
            }]}>{label}</Text>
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
  return (
    <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <AppIcon name="search" size={19} color={colors.textMuted} />
      <TextInput {...props} accessibilityLabel={props.accessibilityLabel ?? props.placeholder}
        placeholderTextColor={colors.textMuted} returnKeyType="search"
        style={[typography.body, styles.input, { color: colors.textPrimary }]} />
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
  tabs: { flexDirection: 'row', borderRadius: radii.inner, padding: 3, gap: 3 },
  scrollTabs: { paddingHorizontal: 0, paddingVertical: 4, gap: 6 },
  rail: { flexGrow: 1 },
  tab: {
    minHeight: 44, paddingVertical: 7, paddingHorizontal: 12, borderRadius: radii.control,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
  },
  equalTab: { flex: 1, minWidth: 0, paddingHorizontal: 5 },
  tabLabel: { flexShrink: 1, textAlign: 'center' },
  live: { height: 5, width: 5, borderRadius: 3 },
  search: {
    minHeight: 50, borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.inner, paddingStart: 13,
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  input: { flex: 1, paddingVertical: 10, paddingEnd: 8 },
  clear: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
