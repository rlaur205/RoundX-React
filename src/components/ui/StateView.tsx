import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useMockMmaData } from '@/services/apiConfig';
import type { DataIssue, DataStatus } from '@/services/mmaProvider';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { radii, spacing, typography } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';
import { AppIcon, type AppIconName } from './AppIcon';

export function LoadingSkeletonList({ count = 4 }: { count?: number }) {
  const { colors } = useTheme();

  return (
    <View style={styles.skeletonList}>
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
      <View style={[styles.iconCircle, { backgroundColor: colors.surfaceElevated }]}>
        <AppIcon name={icon} size={22} color={colors.textSecondary} />
      </View>
      <Text
        style={[
          typography.cardTitle,
          { color: colors.textPrimary, textAlign: 'center' },
        ]}
      >
        {title}
      </Text>
      {description ? (
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, textAlign: 'center' },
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
          style={[styles.retryBtn, { backgroundColor: colors.accent }]}
        >
          <AppIcon name="refresh" size={14} color={colors.accentText} />
          <Text style={[typography.caption, { color: colors.accentText }]}>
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
    <Text accessibilityRole="text" style={[typography.caption, { color: colors.warning }]}>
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
    borderRadius: radii.section,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  skeletonLineShort: {
    height: 12,
    width: '32%',
    borderRadius: radii.xs,
  },
  skeletonLineLong: {
    height: 18,
    width: '82%',
    borderRadius: radii.xs,
  },
  skeletonLineMed: {
    height: 14,
    width: '56%',
    borderRadius: radii.xs,
  },
  noticeBox: {
    borderRadius: radii.section,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.control,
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
    borderRadius: radii.xs,
  },
});
