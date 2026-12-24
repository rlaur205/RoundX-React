import { useLocales } from 'expo-localization';
import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EditorialTabs, PageHeading, SectionHeading } from '@/components/ui/Editorial';
import { Text } from '@/components/ui/LocalizedText';
import { useRafCard, useRafLive, useRafQuery } from '@/hooks/useRafData';
import { localizeRegion } from '@/i18n/regions';
import type { HttpRafProvider } from '@/services/httpRafProvider';
import type { QueryOptions } from '@/services/mmaProvider';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, typography } from '@/theme/tokens';
import type { RafAthlete, RafBout } from '@/types/raf';
import { formatComparisonHeight } from '@/utils/fighter-comparison';
import { formatDigits, formatHistoryDate } from '@/utils/formatters';
import { RafBoutRow, RafPage, RafPanel, RafPhoto, RafState, RafText, styles, useRafFormatter } from './RafUI';

export function RafCardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useRafCard(id);
  const live = useRafLive(query.data ?? undefined, query.visible);
  const card = live?.event ?? query.data;
  const fmt = useRafFormatter();
  const upcoming = card?.bouts.filter(({ result }) => !result) ?? [];
  const results = card?.bouts.filter(({ result }) => result) ?? [];
  return (
    <RafPage refresh={query.refresh}>
      <Stack.Screen options={{ title: card?.name ?? fmt.t.events.title }} />
      <RafState state={query} />
      {card ? (
        <>
          <RafPanel accent>
            <RafText tone="accent" kind="micro">{[fmt.status(card.status), fmt.date(card)].filter(Boolean).join(' · ')}</RafText>
            <PageHeading title={card.headline ?? card.name} />
            {card.venue || card.city ? <RafText>{[card.venue, card.city].filter(Boolean).join(' · ')}</RafText> : null}
          </RafPanel>
          {upcoming.length > 0 ? <SectionHeading title={fmt.t.events.upcoming} /> : null}
          {upcoming.map((bout) => <RafBoutRow key={bout.id} bout={bout} />)}
          {results.length > 0 ? <SectionHeading title={fmt.t.home.recentResults} /> : null}
          {results.map((bout) => <RafBoutRow key={bout.id} bout={bout} />)}
          {!card.bouts.length ? <RafText>{fmt.t.common.emptyTitle}</RafText> : null}
        </>
      ) : null}
    </RafPage>
  );
}

export function RafBoutScreen() {
  const { id, event } = useLocalSearchParams<{ id: string; event?: string }>();
  const fmt = useRafFormatter();
  const load = useCallback((provider: HttpRafProvider, options: QueryOptions) => provider.bout(id, event, options), [id, event]);
  const query = useRafQuery(load, !!id);
  const bout = query.data;
  return (
    <RafPage refresh={query.refresh}>
      <Stack.Screen options={{ title: bout?.event.name ?? fmt.t.fight.title }} />
      <RafState state={query} />
      {bout ? <RafBoutContent bout={bout} key={bout.id} /> : null}
    </RafPage>
  );
}

function RafBoutContent({ bout }: { bout: RafBout }) {
  const fmt = useRafFormatter();
  const { colors } = useTheme();
  const [{ measurementSystem }] = useLocales();
  const [physical, setPhysical] = useState(false);
  const [left, right] = bout.athletes;
  const periodRows = bout.periodScoresReliable === false ? []
    : (bout.periods ?? []).filter(({ scores }) => scores?.some((score) => score !== null));
  const loadProfiles = useCallback(async (provider: HttpRafProvider, options: QueryOptions) => {
    const results = await Promise.allSettled([left, right].map((athlete) => provider.athlete(athlete.id, options)));
    const profiles = results.map((result) => result.status === 'fulfilled' ? result.value : undefined);
    if (results[0]?.status === 'rejected' && results[1]?.status === 'rejected') throw results[0].reason;
    return profiles;
  }, [left, right]);
  const profiles = useRafQuery(loadProfiles, physical && !!left && !!right);
  const method = fmt.method(bout.result?.method ?? null);
  return (
    <>
      <RafPanel accent>
        <RafText kind="micro" tone="accent">{[fmt.status(bout.status), fmt.weight(bout.weightClass?.id ?? null, bout.weightClass?.label ?? null)].filter(Boolean).join(' · ')}</RafText>
        <View style={detail.pair}>
          {bout.athletes.map((athlete) => (
            <Link key={athlete.id} href={{ pathname: '/raf/athlete/[id]', params: { id: athlete.id } }} asChild>
              <Pressable accessibilityRole="link" style={detail.corner}>
                <RafPhoto athlete={athlete} photo={athlete.headshot} large />
                <Text style={[editorial.section, detail.center, { color: athlete.id === bout.winner?.id ? colors.accent : colors.textPrimary }]}>
                  {athlete.name}
                </Text>
                {athlete.score != null ? <Text style={[typography.displayClock, detail.center, { color: colors.textPrimary }]}>
                  {fmt.n(athlete.score)}
                </Text> : null}
              </Pressable>
            </Link>
          ))}
        </View>
        {method ? <Text style={[typography.bodyMedium, detail.center, { color: colors.textPrimary }]}>{method}</Text> : null}
      </RafPanel>
      {left && right && periodRows.length ? (
        <RafPanel>
          <SectionHeading title={fmt.labels.points + ' · ' + fmt.labels.period} />
          {periodRows.map(({ period, scores }) => <ComparisonRow key={period} label={fmt.labels.period + ' ' + fmt.n(period)}
            first={scores?.[0] ?? null} second={scores?.[1] ?? null} bars />)}
        </RafPanel>
      ) : null}
      {left && right && [left.score, right.score, left.takedowns, right.takedowns].some((value) => value != null) ? (
        <RafPanel>
          <SectionHeading title={fmt.t.fight.statsTitle} />
          <ComparisonRow label={fmt.labels.points} first={left.score} second={right.score} />
          <ComparisonRow label={fmt.t.fight.takedowns} first={left.takedowns} second={right.takedowns} />
        </RafPanel>
      ) : null}
      {left && right ? (
        <RafPanel>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: physical }} onPress={() => setPhysical(!physical)}
            testID="raf-physical" style={detail.control}>
            <RafText kind="bodyMedium" tone="accent">{fmt.t.fight.taleOfTheTape}</RafText>
          </Pressable>
          {physical ? <RafState state={profiles} /> : null}
          {physical && profiles.data ? (
            <>
              <ComparisonRow label={fmt.t.fight.age} first={profiles.data[0]?.age ?? null} second={profiles.data[1]?.age ?? null} />
              <ComparisonRow label={fmt.t.fight.height} first={formatComparisonHeight(profiles.data[0]?.heightCm, fmt.formatLocale, measurementSystem)} second={formatComparisonHeight(profiles.data[1]?.heightCm, fmt.formatLocale, measurementSystem)} />
              <ComparisonRow label={fmt.t.fight.record} first={record(profiles.data[0], fmt.formatLocale)} second={record(profiles.data[1], fmt.formatLocale)} />
            </>
          ) : null}
        </RafPanel>
      ) : null}
    </>
  );
}

function ComparisonRow({ label, first, second, bars }: { label: string; first: number | string | null; second: number | string | null; bars?: boolean }) {
  const fmt = useRafFormatter();
  const { colors } = useTheme();
  if (first == null && second == null) return null;
  const total = (typeof first === 'number' ? first : 0) + (typeof second === 'number' ? second : 0);
  const value = (entry: typeof first) => typeof entry === 'number' ? fmt.n(entry) : entry;
  return (
    <View style={detail.stat}>
      <View style={detail.pair}>
        <Text style={[typography.bodyMedium, detail.cell, { color: colors.textPrimary }]}>{value(first)}</Text>
        <Text style={[typography.caption, detail.statLabel, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[typography.bodyMedium, detail.cell, { color: colors.textPrimary }]}>{value(second)}</Text>
      </View>
      {bars && total > 0 && first !== null && second !== null ? (
        <View style={[detail.bar, { backgroundColor: colors.surfaceElevated }]}>
          {typeof first === 'number' && first > 0 ? <View style={{ flex: first, backgroundColor: colors.redCorner }} /> : null}
          {typeof second === 'number' && second > 0 ? <View style={{ flex: second, backgroundColor: colors.blueCorner }} /> : null}
        </View>
      ) : null}
    </View>
  );
}

function record(athlete: RafAthlete | undefined, locale: string) {
  const value = athlete?.record;
  if (!value || value.wins === null || value.losses === null) return null;
  return formatDigits([value.wins, value.losses, value.draws].filter((item) => item !== null).join('-'), locale);
}

export function RafAthleteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RafAthleteContent id={id} key={id} />;
}

function RafAthleteContent({ id }: { id: string }) {
  const fmt = useRafFormatter();
  const { colors } = useTheme();
  const [{ measurementSystem }] = useLocales();
  const [section, setSection] = useState<'bio' | 'history'>('bio');
  const [page, setPage] = useState(1);
  const profileLoader = useCallback((provider: HttpRafProvider, options: QueryOptions) => provider.athlete(id, options), [id]);
  const historyLoader = useCallback((provider: HttpRafProvider, options: QueryOptions) => provider.history(id, page, options), [id, page]);
  const profile = useRafQuery(profileLoader, !!id);
  const history = useRafQuery(historyLoader, !!id && section === 'history');
  const athlete = profile.data;
  const attributes = athlete ? [
    { label: fmt.t.fight.record, value: record(athlete, fmt.formatLocale) },
    { label: fmt.t.fighters.age, value: athlete.age === null ? null : fmt.n(athlete.age) },
    { label: fmt.t.fighters.height, value: formatComparisonHeight(athlete.heightCm, fmt.formatLocale, measurementSystem) },
    { label: fmt.t.fighters.team, value: athlete.club },
  ].filter(({ value }) => value !== null) : [];
  return (
    <RafPage refresh={section === 'history' ? history.refresh : profile.refresh}>
      <Stack.Screen options={{ title: fmt.labels.athletes }} />
      <RafState state={profile} />
      {athlete ? (
        <>
          <RafPanel accent>
            <View style={detail.pair}>
              <View style={detail.profilePhoto}><RafPhoto athlete={athlete} photo={athlete.headshot} large /></View>
              <View style={styles.grow}>
                <PageHeading title={athlete.name} />
                {athlete.countryName || athlete.country ? <RafText>{localizeRegion(athlete.country, athlete.countryName, fmt.locale)}</RafText> : null}
                {athlete.hometown ? <RafText kind="caption">{athlete.hometown}</RafText> : null}
                {athlete.division ? <RafText kind="caption">{athlete.division}</RafText> : null}
              </View>
            </View>
          </RafPanel>
          <EditorialTabs options={[{ id: 'bio', label: fmt.t.fighters.physicalAttributes }, { id: 'history', label: fmt.t.fighters.fightHistory }]}
            selected={section} onSelect={setSection} />
          {section === 'bio' ? (
            <>
              {attributes.length ? <RafPanel>
                {attributes.map(({ label, value }) => (
                  <View key={label} style={styles.heading}>
                    <RafText kind="caption">{label}</RafText>
                    <Text style={[typography.bodyMedium, { color: colors.textPrimary, flexShrink: 1 }]}>{value}</Text>
                  </View>
                ))}
              </RafPanel> : null}
              {athlete.titles?.length ? <RafPanel>
                <SectionHeading title={fmt.labels.titles} />
                {athlete.titles.map((title) => title.name ? <RafText tone="gold" key={title.id}>{fmt.weight(title.id, title.name)}</RafText> : null)}
              </RafPanel> : null}
            </>
          ) : (
            <>
              <RafState state={history} empty={history.data?.bouts.length === 0 ? fmt.t.fighters.noHistory : undefined} />
              {history.data?.bouts.map((bout) => <View key={bout.id} style={detail.stat}>
                {bout.event.date ? <RafText kind="caption">{formatHistoryDate(bout.event.date, fmt.formatLocale)}</RafText> : null}
                <RafBoutRow bout={bout} />
              </View>)}
              {history.data && (page > 1 || history.data.nextPage) ? (
                <View style={styles.heading}>
                  {page > 1 ? <Pressable style={detail.control} onPress={() => setPage(page - 1)}><RafText tone="accent">{fmt.t.common.loadPrevious}</RafText></Pressable> : null}
                  {history.data.nextPage ? <Pressable style={detail.control} onPress={() => setPage(history.data?.nextPage ?? 1)}><RafText tone="accent">{fmt.t.common.loadNext}</RafText></Pressable> : null}
                </View>
              ) : null}
            </>
          )}
        </>
      ) : null}
    </RafPage>
  );
}

const detail = StyleSheet.create({
  pair: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  corner: { flex: 1, gap: 7 },
  center: { textAlign: 'center' },
  cell: { flex: 1, textAlign: 'center' },
  statLabel: { flex: 2, textAlign: 'center' },
  stat: { gap: 5 },
  bar: { flexDirection: 'row', height: 5, borderRadius: radii.pill, overflow: 'hidden' },
  control: { minHeight: 44, justifyContent: 'center' },
  profilePhoto: { flex: 0.92 },
});
