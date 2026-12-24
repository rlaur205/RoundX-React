import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OrganizationSelector } from '@/components/navigation/OrganizationSelector';
import { tabContentInsetAdjustment, useTabContentBottomSpacing } from '@/components/navigation/tab-content';
import { AppIcon, type AppIconName } from '@/components/ui/AppIcon';
import { editorialStyles, PageHeading } from '@/components/ui/Editorial';
import { Text } from '@/components/ui/LocalizedText';
import { DataNotice, ErrorStateView, LoadingSkeletonList, StateNotice } from '@/components/ui/StateView';
import { useI18n } from '@/i18n/I18nContext';
import { rafLabels } from '@/i18n/raf';
import type { DataIssue, DataStatus } from '@/services/mmaProvider';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, typography } from '@/theme/tokens';
import type { RafAthleteRef, RafBout, RafEvent, RafHeadshot } from '@/types/raf';
import { formatDigits, formatEventDate, formatHistoryDate, formatNumber } from '@/utils/formatters';

export function RafPage({ children, tab, refresh }: {
  children: ReactNode; tab?: boolean; refresh?: () => Promise<void>;
}) {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const tabBottom = useTabContentBottomSpacing();
  const [refreshing, setRefreshing] = useState(false);
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentInsetAdjustmentBehavior={tab ? tabContentInsetAdjustment : 'automatic'}
      keyboardShouldPersistTaps="handled" refreshControl={refresh ? (
        <RefreshControl refreshing={refreshing} tintColor={colors.accent} colors={[colors.accent]} onRefresh={() => {
          setRefreshing(true);
          void refresh().finally(() => setRefreshing(false));
        }} />
      ) : undefined}
      contentContainerStyle={[editorialStyles.page, styles.page, { paddingBottom: tab ? tabBottom : bottom + 22 }]}>
      {children}
    </ScrollView>
  );
}

export function RafHeading({ title, meta }: { title: string; meta?: string }) {
  return <View style={styles.heading}><View style={styles.grow}><PageHeading title={title} meta={meta} /></View><OrganizationSelector /></View>;
}

export function RafText({ children, tone = 'secondary', kind = 'body' }: {
  children: ReactNode; tone?: 'primary' | 'secondary' | 'accent' | 'gold'; kind?: keyof typeof typography;
}) {
  const { colors } = useTheme();
  return <Text style={[typography[kind], { color: tone === 'primary' ? colors.textPrimary : tone === 'secondary' ? colors.textSecondary : colors[tone] }]}>{children}</Text>;
}

export function RafPanel({ children, accent }: { children: ReactNode; accent?: boolean }) {
  const { colors } = useTheme();
  return <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    {accent ? <View style={[styles.accent, { backgroundColor: colors.accent }]} /> : null}
    {children}
  </View>;
}

export function RafState({ state, empty, emptyIcon = 'events' }: {
  state: { loading: boolean; data: unknown; error: DataIssue | null; status: DataStatus; refresh: () => void };
  empty?: string;
  emptyIcon?: AppIconName;
}) {
  if (state.loading && state.data == null) return <LoadingSkeletonList count={3} />;
  if (state.error) return <ErrorStateView issue={state.error} onRetry={state.refresh} />;
  return <><DataNotice status={state.status} />{empty ? <StateNotice title={empty} icon={emptyIcon} /> : null}</>;
}

export function useRafFormatter() {
  const { locale, formatLocale, t } = useI18n();
  const labels = rafLabels(locale);
  const weightNames: Record<string, string> = {
    heavyweight: t.divisions.heavyweight, 'light-heavyweight': t.divisions.light_heavyweight,
    middleweight: t.divisions.middleweight, welterweight: t.divisions.welterweight, lightweight: t.divisions.lightweight,
    featherweight: t.divisions.featherweight, bantamweight: t.divisions.bantamweight, flyweight: t.divisions.flyweight,
    catchweight: t.api.catchweight,
  };
  return {
    t, labels, locale, formatLocale,
    weight: (id: string | null, label: string | null) => weightNames[id?.replace(/^(men|women)-/, '') ?? ''] ?? label,
    n: (value: number | null) => formatNumber(value, formatLocale),
    date: (event: RafEvent) => event.startsAt ? formatEventDate(event.startsAt, formatLocale, event.timeZone ?? undefined)
      : event.date ? formatHistoryDate(event.date, formatLocale) : null,
    status: (value: string | null) => value === 'completed' ? t.common.final : value === 'live' ? t.common.live
      : value === 'scheduled' ? t.common.upcoming : value === 'cancelled' ? t.common.cancelled : null,
    method: (value: string | null) => {
      if (!value) return null;
      switch (value) {
        case 'tech_fall': return labels.techFall;
        case 'fall': return labels.fall;
        case 'criteria': case 'decision_on_criteria': return labels.criteria;
        case 'decision': return t.fighters.decLabel;
        case 'forfeit': return labels.forfeit;
        case 'disqualification': return t.api.dq;
        default: return value.replace(/_/g, ' ');
      }
    },
  };
}

export function RafPhoto({ athlete, photo, large }: { athlete: RafAthleteRef; photo?: RafHeadshot | null; large?: boolean }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState<string>();
  const url = photo?.url;
  const show = !!url && failed !== url;
  const initials = athlete.name.trim().split(/\s+/).map((part) => [...part][0]).filter(Boolean);
  return (
    <View style={[styles.photoColumn, !large && styles.smallPhoto]}>
      <View style={[styles.photo, large ? styles.largeFrame : styles.smallFrame, { backgroundColor: colors.photoPlate }]}>
        {show ? <Image source={{ uri: url }} cachePolicy="memory-disk" recyclingKey={url}
          contentFit="contain" contentPosition="bottom center" accessible={false} style={styles.image}
          onError={() => setFailed(url)} />
          : <Text accessible={false} style={[large ? editorial.display : editorial.section, { color: colors.textMuted }]}>
            {initials.length > 1 ? initials[0] + initials.at(-1) : initials[0]}
          </Text>}
      </View>
      {show && photo.credit ? <Text style={[typography.micro, { color: colors.textMuted, textAlign: 'center' }]}>{photo.credit}</Text> : null}
    </View>
  );
}

export function RafEventRow({ event, hero, children }: { event: RafEvent; hero?: boolean; children?: ReactNode }) {
  const { colors } = useTheme();
  const fmt = useRafFormatter();
  const place = [event.venue, event.city].filter(Boolean).join(' · ');
  return (
    <RafPanel accent={hero}>
      <Link href={{ pathname: '/raf/event/[id]', params: { id: event.id } }} asChild>
        <Pressable style={styles.link} accessibilityRole="link" testID={'raf-event-' + event.id}>
          <View style={styles.grow}>
            <RafText kind="micro" tone="accent">{[fmt.status(event.status), fmt.date(event)].filter(Boolean).join(' · ')}</RafText>
            <Text style={[hero ? editorial.display : editorial.section, { color: colors.textPrimary }]}>{event.name}</Text>
            {event.headline ? <RafText tone="primary" kind={hero ? 'bodyMedium' : 'caption'}>{event.headline}</RafText> : null}
            {place ? <RafText kind="caption">{place}</RafText> : null}
          </View>
          <AppIcon name="chevronRight" color={colors.accent} />
        </Pressable>
      </Link>
      {children}
    </RafPanel>
  );
}

export function RafBoutRow({ bout }: { bout: RafBout }) {
  const { colors } = useTheme();
  const fmt = useRafFormatter();
  const description = [fmt.weight(bout.weightClass?.id ?? null, bout.weightClass?.label ?? null), fmt.method(bout.result?.method ?? null) ?? fmt.status(bout.status)].filter(Boolean).join(' · ');
  return (
    <Link href={{ pathname: '/raf/bout/[id]', params: { id: bout.id, event: bout.event.id } }} asChild>
      <Pressable testID={'raf-bout-' + bout.id} accessibilityRole="link"
        android_ripple={{ color: colors.surfacePressed }}
        style={{ ...styles.bout, backgroundColor: colors.surface, borderColor: colors.border }}>
        {description ? <RafText kind="micro">{description}</RafText> : null}
        {bout.athletes.map((athlete) => (
          <View key={athlete.id} style={styles.link}>
            <View style={styles.grow}><RafText tone={athlete.id === bout.winner?.id ? 'accent' : 'primary'} kind="bodyMedium">{athlete.name}</RafText></View>
            {athlete.score !== null ? <RafText kind="bodyMedium" tone="primary">{formatDigits(String(athlete.score), fmt.formatLocale)}</RafText> : null}
          </View>
        ))}
      </Pressable>
    </Link>
  );
}

export function RafAthleteRow({ athlete, photo, subtitle }: { athlete: RafAthleteRef; photo?: RafHeadshot | null; subtitle?: string }) {
  const { colors } = useTheme();
  return (
    <Link href={{ pathname: '/raf/athlete/[id]', params: { id: athlete.id } }} asChild>
      <Pressable testID={'raf-athlete-' + athlete.id} accessibilityRole="link"
        android_ripple={{ color: colors.surfacePressed }}
        style={{ ...styles.athleteRow, backgroundColor: colors.surface, borderColor: colors.border }}>
        <RafPhoto athlete={athlete} photo={photo} />
        <View style={styles.grow}>
          <RafText tone="primary" kind="bodyMedium">{athlete.name}</RafText>
          {subtitle ? <RafText kind="caption">{subtitle}</RafText> : null}
        </View>
        <AppIcon name="chevronRight" color={colors.accent} />
      </Pressable>
    </Link>
  );
}

export const styles = StyleSheet.create({
  page: { paddingTop: 10, gap: 14 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  grow: { flex: 1, gap: 4 },
  panel: { gap: 10, borderRadius: radii.section, padding: 14, borderWidth: StyleSheet.hairlineWidth },
  accent: { width: 28, height: 3, borderRadius: 2 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 24 },
  bout: { padding: 13, gap: 5, borderRadius: radii.inner, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  athleteRow: {
    flexDirection: 'row', alignItems: 'center', padding: 10, gap: 12, borderRadius: radii.inner,
    borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden',
  },
  photoColumn: { alignItems: 'stretch', gap: 4, minWidth: 0 },
  smallPhoto: { width: 58 },
  photo: { borderRadius: radii.inner, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  largeFrame: { height: 158 },
  smallFrame: { height: 48 },
});
