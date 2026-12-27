import { Link } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EventCard } from '@/components/events/EventCard';
import { EventMainBoutCard } from '@/components/events/EventMainBoutCard';
import { FeaturedEventCard } from '@/components/events/FeaturedEventCard';
import { FighterRow } from '@/components/fighters/FighterRow';
import { FightCardRow } from '@/components/fights/FightCardRow';
import { OrganizationSelector } from '@/components/navigation/OrganizationSelector';
import { tabContentInsetAdjustment, useTabContentBottomSpacing } from '@/components/navigation/tab-content';
import { type AppIconName } from '@/components/ui/AppIcon';
import { EditorialAction, editorialStyles, PageHeading } from '@/components/ui/Editorial';
import { Text } from '@/components/ui/LocalizedText';
import { DataNotice, ErrorStateView, LoadingSkeletonList, StateNotice } from '@/components/ui/StateView';
import { useI18n } from '@/i18n/I18nContext';
import { rafLabels } from '@/i18n/raf';
import type { DataIssue, DataStatus } from '@/services/mmaProvider';
import { useTheme } from '@/theme/ThemeContext';
import { radii, typography } from '@/theme/tokens';
import type { RafAthlete, RafAthleteRef, RafBout, RafEvent, RafHeadshot } from '@/types/raf';
import { formatDigits, formatEventDate, formatHistoryDate, formatNumber } from '@/utils/formatters';

import { athletePortrait, boutPresentation, eventPresentation, featuredBout, openRafAthlete, openRafBout, openRafEvent } from './raf-presentation';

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

export function RafHeading({ title, meta, scope, action }: { title: string; meta?: string; scope: 'events' | 'rankings' | 'fighters'; action?: ReactNode }) {
  return <View style={styles.heading}><View style={styles.grow}><PageHeading title={title} meta={meta} action={action} /></View><OrganizationSelector scope={scope} /></View>;
}

export function RafText({ children, tone = 'secondary', kind = 'body' }: {
  children: ReactNode; tone?: 'primary' | 'secondary' | 'accent' | 'gold'; kind?: keyof typeof typography;
}) {
  const { colors } = useTheme();
  return <Text style={[typography[kind], { color: tone === 'primary' ? colors.textPrimary : tone === 'secondary' ? colors.textSecondary : colors[tone] }]}>{children}</Text>;
}

export function RafPanel({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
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

function isPhotoLink(value: string | null): value is `http://${string}` | `https://${string}` {
  return !!value && /^https?:\/\//.test(value);
}

export function RafCredits({ photos, details }: { photos: (RafHeadshot | null | undefined)[]; details?: boolean }) {
  const { colors } = useTheme();
  const credits = new Map(photos.flatMap((photo) => photo
    ? [[JSON.stringify([photo.credit, photo.license, photo.attributionUrl, photo.licenseUrl]), photo] as const] : []));
  return [...credits].map(([key, photo]) => {
    const attribution = details && isPhotoLink(photo.attributionUrl) ? photo.attributionUrl : null;
    const license = details && isPhotoLink(photo.licenseUrl) ? photo.licenseUrl : null;
    const author = photo.credit ?? attribution;
    const terms = details || !photo.credit ? photo.license ?? license : null;
    if (!author && !terms) return null;
    return <Text key={key} style={[typography.micro, styles.credit, { color: colors.textSecondary }]}>
      {attribution && author ? <Link href={attribution} style={{ color: colors.accent }}>{author}</Link> : author}
      {author && terms ? ' · ' : null}
      {license && terms ? <Link href={license} style={{ color: colors.accent }}>{terms}</Link> : terms}
    </Text>;
  });
}

export function RafEventRow({ event, bout, feature, first, schedule }: {
  event: RafEvent; bout?: RafBout; feature?: boolean; first?: boolean; schedule?: boolean;
}) {
  const fmt = useRafFormatter();
  const [red, blue] = bout?.athletes ?? [];
  const presentation = eventPresentation(event, bout);
  return feature ? (
    <FeaturedEventCard event={presentation} redFighter={red && athletePortrait(red)} blueFighter={blue && athletePortrait(blue)}
      credits={<RafCredits photos={[red?.headshot, blue?.headshot]} />} onPress={() => openRafEvent(event.id)} />
  ) : <EventCard event={presentation} first={first} schedule={schedule} resultLabel={fmt.method(bout?.result?.method ?? null)}
    onPress={() => openRafEvent(event.id)} />;
}

export function useRafBoutLabels(bout: RafBout) {
  const fmt = useRafFormatter();
  const [red, blue] = bout.athletes;
  const scores = [red?.score, blue?.score] as const;
  const values = [scores[0] == null ? null : fmt.n(scores[0]), scores[1] == null ? null : fmt.n(scores[1])] as const;
  return {
    division: fmt.weight(bout.weightClass?.id ?? null, bout.weightClass?.label ?? null),
    method: fmt.method(bout.result?.method ?? null),
    score: values[0] !== null && values[1] !== null ? values.join('–') : null,
    values,
    points: fmt.labels.points,
    period: bout.result?.endPeriod != null ? fmt.labels.period + ' ' + fmt.n(bout.result.endPeriod) : null,
    clock: bout.result?.endClock ? formatDigits(bout.result.endClock, fmt.formatLocale) : null,
  };
}

export function RafBoutRow({ bout, first, feature }: { bout: RafBout; first?: boolean; feature?: boolean }) {
  const fmt = useRafFormatter();
  const labels = useRafBoutLabels(bout);
  const fight = boutPresentation(bout, feature || featuredBout([bout]) === bout);
  const [red, blue] = bout.athletes;
  const credits = <RafCredits photos={[red?.headshot, blue?.headshot]} />;
  if (!red || !blue) {
    return <RafPanel>
      <RafText tone="primary" kind="bodyMedium">{[...bout.athletes.map(({ name }) => name), labels.division].filter(Boolean).join(' · ') || fmt.t.common.unavailable}</RafText>
      <EditorialAction label={fmt.t.home.viewFight} onPress={() => openRafBout(bout)} />
    </RafPanel>;
  }
  const props = { fight, redFighter: athletePortrait(red), blueFighter: athletePortrait(blue), onPress: () => openRafBout(bout), credits };
  if (feature) {
    const summary = [labels.method ?? fmt.status(bout.status), labels.score, labels.period, labels.clock].filter(Boolean).join(' · ');
    return <EventMainBoutCard {...props} divisionLabel={labels.division} resultLabel={summary} cornerValues={labels.values} />;
  }
  return <FightCardRow {...props} first={first} wrestling={labels} />;
}

export function RafAthleteRow({ athlete, first, last, subtitle }: {
  athlete: RafAthleteRef & Partial<RafAthlete>; first: boolean; last: boolean; subtitle?: string;
}) {
  return <FighterRow fighter={athletePortrait(athlete)} first={first} last={last} subtitle={subtitle}
    showRecord={!!athlete.record} credit={<RafCredits photos={[athlete.headshot]} />} onPress={() => openRafAthlete(athlete.id)} />;
}

export const styles = StyleSheet.create({
  page: { paddingTop: 16, gap: 14 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  grow: { flex: 1, minWidth: 0, gap: 4 },
  panel: { gap: 12, borderRadius: radii.section, borderCurve: 'continuous', padding: 14, borderWidth: StyleSheet.hairlineWidth },
  credit: { lineHeight: 14 },
});
