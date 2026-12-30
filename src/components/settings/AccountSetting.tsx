import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { SectionHeading } from '@/components/ui/Editorial';
import { Text } from '@/components/ui/LocalizedText';
import { useAccount } from '@/features/accounts/AccountContext';
import { isMobileAccountPlatform } from '@/features/accounts/config';
import { accountLabels } from '@/i18n/account';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { radii, typography } from '@/theme/tokens';

function AccountAvatar({ photoUrl, initial }: { photoUrl?: string | null; initial: string }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  return (
    <View accessible={false} style={[styles.avatar, { backgroundColor: colors.surfacePressed }]}>
      {photoUrl?.startsWith('https://') && !failed
        ? <Image source={photoUrl} style={styles.avatarImage} cachePolicy="memory" onError={() => setFailed(true)} />
        : <Text style={[typography.bodyMedium, { color: colors.textSecondary }]}>{initial}</Text>}
    </View>
  );
}

function AccountAction({ label, run, disabled, danger }: {
  label: string; run: () => void; disabled: boolean; danger?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} onPress={run} disabled={disabled}
      style={({ pressed }) => [styles.action, { borderTopColor: colors.separator,
        backgroundColor: pressed ? colors.surfacePressed : colors.surface, opacity: disabled ? 0.55 : 1 }]}>
      <Text style={[typography.bodyMedium, { color: danger ? colors.danger : colors.textPrimary }]}>{label}</Text>
    </Pressable>
  );
}

export function AccountSetting() {
  const state = useAccount();
  const { colors, isDark } = useTheme();
  const { locale } = useI18n();
  const labels = accountLabels[locale];

  if (!isMobileAccountPlatform) return null;

  const { user, account } = state;
  const busy = state.pending !== null || state.restoring;
  const loading = busy || state.syncing;
  const error = state.issue ?? state.syncIssue ?? (!state.available && !state.restoring ? 'unavailable' : null);
  const name = account?.name ?? user?.displayName;
  const email = account?.email ?? user?.email;
  const photoUrl = account?.photoUrl ?? user?.photoURL;
  const initial = Array.from(name || email || '•')[0].toLocaleUpperCase();

  function confirmDeletion() {
    Alert.alert(labels.delete, labels.deleteMessage, [
      { text: labels.cancel, style: 'cancel' },
      { text: labels.delete, style: 'destructive', onPress: () => void state.deleteCurrentAccount() },
    ]);
  }

  return (
    <View style={styles.section}>
      <SectionHeading title={labels.title} />
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {user ? (
          <View style={styles.profile}>
            <AccountAvatar key={photoUrl} photoUrl={photoUrl} initial={initial} />
            <View style={styles.details}>
              <Text selectable style={[typography.bodyMedium, { color: colors.textPrimary }]}>{name || labels.title}</Text>
              {email ? <Text selectable style={[typography.caption, { color: colors.textSecondary }]}>{email}</Text> : null}
            </View>
          </View>
        ) : (
          <View style={styles.guest}>
            <Text style={[typography.body, { color: colors.textSecondary }]}>{labels.guest}</Text>
            {state.available ? (
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy, busy }}
                onPress={() => void state.signInWithGoogle()} disabled={busy}
                style={({ pressed }) => [styles.google, {
                  backgroundColor: isDark ? '#131314' : '#FFFFFF',
                  borderColor: isDark ? '#8E918F' : '#747775',
                  opacity: busy || pressed ? 0.7 : 1,
                }]}>
                <Image source={require('@/assets/images/google-g.png')} style={styles.logo} contentFit="contain" />
                <Text style={[typography.bodyMedium, styles.googleText, { color: isDark ? '#E3E3E3' : '#1F1F1F' }]}>
                  {labels.google}
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}
        {loading ? (
          <View style={styles.status}>
            <ActivityIndicator accessible accessibilityLabel={labels.loading} color={colors.accent} />
            <Text style={[typography.caption, { color: colors.textSecondary }]}>{labels.loading}</Text>
          </View>
        ) : null}
        {error ? (
          <Text accessibilityRole="alert" accessibilityLiveRegion="polite"
            style={[typography.caption, styles.error, { color: colors.textPrimary }]}>{labels[error]}</Text>
        ) : null}
        {user && state.syncIssue && ['network', 'unavailable', 'generic'].includes(state.syncIssue) ? (
          <AccountAction label={labels.retry} run={state.retry} disabled={loading || state.waitingToRetry} />
        ) : null}
        {user ? (
          <>
            <AccountAction label={labels.signOut} run={() => void state.endSession()} disabled={busy} />
            <AccountAction label={labels.delete} run={confirmDeletion} disabled={loading || state.waitingToRetry} danger />
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 6 },
  card: { borderRadius: radii.section, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  guest: { padding: 12, gap: 12, alignItems: 'flex-start' },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  details: { flex: 1, minWidth: 0, gap: 3 },
  avatar: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: '100%', height: '100%' },
  action: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 9, justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  google: { minHeight: 48, maxWidth: '100%', paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1,
    borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 10 },
  googleText: { flexShrink: 1 },
  logo: { width: 20, height: 20 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 10 },
  error: { paddingHorizontal: 12, paddingBottom: 12 },
});
