import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { useMockMmaData } from '@/services/apiConfig';
import type { DataIssue, DataStatus } from '@/services/mmaProvider';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, spacing, typography } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';
import { AppIcon, type AppIconName } from './AppIcon';

export function LoadingSkeletonList({ count = 4 }: { count?: number }) {
  const { colors } = useTheme();
  const { t } = useI18n();

  return (
    <View accessible accessibilityLabel={t.common.loading} accessibilityState={{ busy: true }} style={styles.skeletonList}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[styles.skeletonCard, { backgroundColor: colors.surface }]}
        >
          <View
            style={[styles.skeletonLineShort, { backgroundColor: colors.skeleton }]}
          />
          <View
            style={[styles.skeletonLineLong, { backgroundColor: colors.skeleton }]}
          />
          <View
            style={[styles.skeletonLineMed, { backgroundColor: colors.skeleton }]}
          />
        </View>
      ))}
    </View>
  );
}

interface StateNoticeProps {
  icon: AppIconName;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function StateNotice({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: StateNoticeProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.noticeBox, { backgroundColor: colors.surface }]}>
      <AppIcon name={icon} size={21} color={colors.accent} />
      <Text
        style={[
          editorial.section,
          { color: colors.textPrimary },
        ]}
      >
        {title}
      </Text>
      {description ? (
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary },
          ]}
        >
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            haptics.light();
            onAction();
          }}
          accessibilityRole="button"
          style={[styles.retryBtn, { backgroundColor: colors.signal }]}
        >
          <AppIcon name="refresh" size={14} color={colors.signalInk} />
          <Text style={[typography.caption, { color: colors.signalInk }]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ErrorStateView({ onRetry, issue }: { onRetry: () => void; issue?: DataIssue | null }) {
  const { t } = useI18n();
  return (
    <StateNotice
      icon="error"
      title={issue === 'network' ? t.common.offline : t.common.errorTitle}
      description={issue === 'network' ? undefined : t.common.errorDescription}
      actionLabel={t.common.retry}
      onAction={onRetry}
    />
  );
}

export function DataNotice({ status }: { status: DataStatus }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  if (!status.stale) return null;
  return (
    <Text accessibilityLiveRegion="polite" style={[typography.caption, { color: colors.textSecondary }]}>
      {status.issue === 'network' ? t.common.offlineCache : t.common.staleData}
    </Text>
  );
}

export function DemoFooter() {
  const { colors } = useTheme();
  const { t } = useI18n();
  if (!useMockMmaData) return null;

  return (
    <View style={styles.demoFooter}>
      <View style={[styles.demoPill, { backgroundColor: colors.surfaceElevated }]}>
        <Text style={[typography.micro, { color: colors.textMuted }]}>
          {t.common.demoTag}
        </Text>
      </View>
      <Text style={[typography.caption, { color: colors.textMuted, flex: 1 }]}>
        {t.common.demoNotice}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  skeletonList: {
    gap: spacing.md,
  },
  skeletonCard: {
    padding: spacing.lg,
    borderRadius: radii.section,
    gap: spacing.sm,
  },
  skeletonLineShort: {
    height: 12,
    width: '32%',
  },
  skeletonLineLong: {
    height: 18,
    width: '82%',
  },
  skeletonLineMed: {
    height: 14,
    width: '56%',
  },
  noticeBox: {
    borderRadius: radii.section,
    padding: spacing.lg,
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  retryBtn: {
    minHeight: 48,
    borderRadius: radii.control,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    marginTop: spacing.xs,
  },
  demoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  demoPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
});
