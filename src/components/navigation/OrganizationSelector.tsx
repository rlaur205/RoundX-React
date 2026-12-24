import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
import { Text } from '@/components/ui/LocalizedText';
import { useSettings } from '@/hooks/useSettings';
import { useI18n } from '@/i18n/I18nContext';
import { rafLabels } from '@/i18n/raf';
import { useTheme } from '@/theme/ThemeContext';
import { radii, typography } from '@/theme/tokens';
import { organizations } from '@/types/organization';
import { haptics } from '@/utils/haptics';

export function OrganizationSelector() {
  const { settings, setOrganization } = useSettings();
  const { colors } = useTheme();
  const { direction, locale } = useI18n();
  const labels = rafLabels(locale);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Pressable testID="organization-select" accessibilityRole="button" accessibilityState={{ expanded: open }}
        accessibilityLabel={labels.organization + ': ' + settings.organization.toUpperCase()} onPress={() => setOpen(true)}
        style={styles.trigger}>
        <View style={[styles.pill, { backgroundColor: colors.signal }]}>
          <Text style={[typography.caption, { color: colors.signalInk }]}>{settings.organization.toUpperCase()}</Text>
          <AppIcon name="down" size={15} color={colors.signalInk} />
        </View>
      </Pressable>
      <Modal transparent visible={open} onRequestClose={close}>
        <View style={[styles.overlay, { direction }]} accessibilityViewIsModal>
          <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill} />
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={[typography.bodyMedium, { color: colors.textPrimary }]}>{labels.organization}</Text>
              <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={labels.close} style={styles.close}>
                <AppIcon name="close" color={colors.textPrimary} />
              </Pressable>
            </View>
            {organizations.map(({ id, name }) => {
              const selected = id === settings.organization;
              return (
                <Pressable key={id} testID={'organization-' + id} accessibilityRole="radio" accessibilityState={{ checked: selected }}
                  onPress={() => { if (!selected) haptics.tabSelection(); setOrganization(id); close(); }}
                  style={[styles.option, { backgroundColor: selected ? colors.accentSubtle : colors.surfaceElevated }]}>
                  <Text style={[typography.bodyMedium, { color: selected ? colors.accent : colors.textPrimary, flex: 1 }]}>{name}</Text>
                  {selected ? <AppIcon name="check" size={17} color={colors.accent} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { minHeight: 44, minWidth: 60, justifyContent: 'center' },
  pill: { flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill, paddingHorizontal: 11, paddingVertical: 7 },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 22, backgroundColor: '#00000080' },
  panel: { width: '100%', maxWidth: 380, padding: 14, borderRadius: radii.section, borderWidth: StyleSheet.hairlineWidth, gap: 7 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingStart: 8 },
  close: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 53, padding: 13, gap: 10, borderRadius: radii.inner },
});
