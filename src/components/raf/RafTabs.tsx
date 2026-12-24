import { Link, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { EventCountdown } from '@/components/home/EventCountdown';
import { OrganizationSelector } from '@/components/navigation/OrganizationSelector';
import { tabContentInsetAdjustment, useTabContentBottomSpacing } from '@/components/navigation/tab-content';
import { EditorialSearch, EditorialTabs, SectionHeading, Wordmark, editorialStyles } from '@/components/ui/Editorial';
import { DemoFooter } from '@/components/ui/StateView';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useRafCard, useRafLive, useRafQuery } from '@/hooks/useRafData';
import { isSearchable, normalizeMmaQuery } from '@/services/httpMmaProvider';
import type { HttpRafProvider } from '@/services/httpRafProvider';
import type { QueryOptions } from '@/services/mmaProvider';
import { useTheme } from '@/theme/ThemeContext';
import { homeColors } from '@/theme/home';
import type { RafAthleteRef } from '@/types/raf';
import { formatNumber } from '@/utils/formatters';
import {
  RafAthleteRow, RafBoutRow, RafEventRow, RafHeading, RafPage, RafPanel, RafState, RafText, styles, useRafFormatter,
} from './RafUI';

const allEvents = (provider: HttpRafProvider, options: QueryOptions) => provider.events('all', options);
const champions = (provider: HttpRafProvider, options: QueryOptions) => provider.champions(options);
const divisions = (provider: HttpRafProvider, options: QueryOptions) => provider.divisions(options);

export function RafHomeScreen() {
  const fmt = useRafFormatter();
  const { isDark } = useTheme();
  const reduced = useMotionPreference();
  const events = useRafQuery(allEvents);
  const next = events.data?.find(({ status }) => status === 'live') ?? events.data?.find(({ status }) => status === 'scheduled');
  const previous = events.data?.find(({ status }) => status === 'completed');
  const recent = useRafCard(previous?.id ?? '');
  const live = useRafLive(next, events.visible);
  const liveResults = live?.event.bouts.filter(({ result }) => result) ?? [];
  const results = liveResults.length ? liveResults : recent.data?.bouts.filter(({ result }) => result) ?? [];
  return (
    <RafPage tab refresh={async () => { await Promise.all([events.refresh(), recent.refresh()]); }}>
      <View style={styles.heading}>
        <Wordmark />
        <OrganizationSelector />
      </View>
      <RafState state={events} empty={events.data?.length === 0 ? fmt.t.events.noEvents : undefined} />
      {next ? (
        <>
          <SectionHeading title={next.status === 'live' || live?.event.status === 'live' ? fmt.t.events.liveSpotlight : fmt.t.home.nextEvent} />
          <RafEventRow event={live?.event ?? next} hero>
            {!live && next.status === 'scheduled' && next.startsAt
              ? <EventCountdown dateIso={next.startsAt} prominent palette={isDark ? homeColors.dark : homeColors.light} reduced={reduced} />
              : null}
          </RafEventRow>
        </>
      ) : null}
      {previous || results.length ? (
        <>
          <SectionHeading title={fmt.t.home.recentResults} action={(
            <Link href={{ pathname: '/events', params: { history: '1' } }} asChild>
              <Pressable accessibilityRole="link" style={local.action}>
                <RafText kind="caption" tone="accent">{fmt.t.home.allResults}</RafText>
              </Pressable>
            </Link>
          )} />
          {!liveResults.length ? <RafState state={recent} empty={recent.data && !results.length ? fmt.t.common.emptyTitle : undefined} /> : null}
          {results.slice(0, 4).map((bout) => <RafBoutRow key={bout.id} bout={bout} />)}
        </>
      ) : null}
      <DemoFooter />
    </RafPage>
  );
}

export function RafEventsScreen() {
  const { history } = useLocalSearchParams<{ history?: string }>();
  return <RafEventList key={history ?? ''} initial={history === '1' ? 'past' : 'upcoming'} />;
}

function RafEventList({ initial }: { initial: 'upcoming' | 'past' }) {
  const [filter, setFilter] = useState(initial);
  const fmt = useRafFormatter();
  const load = useCallback((provider: HttpRafProvider, options: QueryOptions) => provider.events(filter, options), [filter]);
  const events = useRafQuery(load);
  const live = useRafLive(events.data?.find((event) => event.status === 'live' || event.status === 'scheduled'), events.visible && filter === 'upcoming');
  return (
    <RafPage tab refresh={events.refresh}>
      <RafHeading title={fmt.t.events.title} meta={fmt.labels.wrestling} />
      <EditorialTabs options={[{ id: 'upcoming', label: fmt.t.events.upcoming }, { id: 'past', label: fmt.t.events.past }]}
        selected={filter} onSelect={setFilter} />
      <RafState state={events} empty={events.data?.length === 0 ? fmt.t.events.noEvents : undefined} />
      {events.data?.map((event) => <RafEventRow key={event.id} event={live?.event.id === event.id ? live.event : event} />)}
      <DemoFooter />
    </RafPage>
  );
}

export function RafRankingsScreen() {
  const fmt = useRafFormatter();
  const [selection, setSelection] = useState<'champions' | 'divisions'>('champions');
  const titleList = useRafQuery(champions, selection === 'champions');
  const divisionList = useRafQuery(divisions, selection === 'divisions');
  const state = selection === 'champions' ? titleList : divisionList;
  return (
    <RafPage tab refresh={state.refresh}>
      <RafHeading title={selection === 'champions' ? fmt.labels.champions : fmt.labels.divisions} meta={fmt.labels.wrestling} />
      <EditorialTabs options={[{ id: 'champions', label: fmt.labels.champions }, { id: 'divisions', label: fmt.labels.divisions }]}
        selected={selection} onSelect={setSelection} />
      <RafState state={state} empty={state.data?.length === 0 ? fmt.t.common.emptyTitle : undefined} emptyIcon="trophy" />
      {selection === 'champions' ? titleList.data?.map((title) => (
        <RafPanel key={title.id}>
          <RafText kind="micro" tone={title.champion ? 'gold' : 'secondary'}>
            {title.champion ? fmt.t.rankings.reigningChampion : title.vacant ? fmt.t.rankings.vacant : fmt.labels.titles}
          </RafText>
          <SectionHeading title={fmt.weight(title.id, title.name ?? title.division) ?? ''} />
          {title.champion ? <Link href={{ pathname: '/raf/athlete/[id]', params: { id: title.champion.id } }} asChild>
            <Pressable accessibilityRole="link" style={local.action}>
              <RafText tone="accent" kind="bodyMedium">{title.champion.name}</RafText>
            </Pressable>
          </Link> : null}
        </RafPanel>
      )) : divisionList.data?.map((division) => (
        <RafPanel key={division.id}>
          <RafText kind="micro">{[division.gender === 'male' ? fmt.t.rankings.men : division.gender === 'female' ? fmt.t.rankings.women : null,
            division.limitLb !== null ? formatNumber(division.limitLb, fmt.formatLocale) + ' lb' : null].filter(Boolean).join(' · ')}</RafText>
          <SectionHeading title={fmt.weight(division.id, division.name) ?? ''} />
          {division.champion ? <RafText>{division.champion.name}</RafText> : division.vacant ? <RafText>{fmt.t.rankings.vacant}</RafText> : null}
        </RafPanel>
      ))}
      <DemoFooter />
    </RafPage>
  );
}

type DirectoryRow = RafAthleteRef & { subtitle?: string; headshot?: Parameters<typeof RafAthleteRow>[0]['photo'] };

export function RafDirectoryScreen() {
  const fmt = useRafFormatter();
  const { colors } = useTheme();
  const bottom = useTabContentBottomSpacing();
  const [raw, setRaw] = useState('');
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<'all' | 'male' | 'female'>('all');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [showDivisions, setShowDivisions] = useState(false);
  const query = normalizeMmaQuery(raw);
  const searchEnabled = isSearchable(query);
  const load = useCallback((provider: HttpRafProvider, options: QueryOptions) => provider.directory(page, options), [page]);
  const search = useCallback((provider: HttpRafProvider, options: QueryOptions) => provider.search(query, options), [query]);
  const loadDivision = useCallback((provider: HttpRafProvider, options: QueryOptions) => provider.division(divisionFilter, options), [divisionFilter]);
  const directory = useRafQuery(load, !query && !divisionFilter);
  const results = useRafQuery(search, searchEnabled, 450);
  const classes = useRafQuery(divisions, !query && showDivisions);
  const membership = useRafQuery(loadDivision, !query && !!divisionFilter);
  const state = query ? results : divisionFilter ? membership : directory;
  const rows: DirectoryRow[] = query ? results.data?.filter(({ type }) => type === 'athlete') ?? []
    : divisionFilter ? membership.data?.athletes ?? []
    : directory.data?.athletes.filter(({ gender }) => filter === 'all' || gender === filter)
      .map((athlete) => ({ ...athlete, subtitle: [athlete.countryName ?? athlete.country, athlete.division].filter(Boolean).join(' · ') })) ?? [];
  const empty = state.data && !rows.length ? !query && membership.data?.athletes === null
    ? fmt.t.common.unavailable : fmt.t.common.emptyTitle : undefined;
  return (
    <FlatList style={{ backgroundColor: colors.background }} data={rows} keyExtractor={({ id }) => id}
      contentInsetAdjustmentBehavior={tabContentInsetAdjustment} contentContainerStyle={[editorialStyles.page, styles.page, { paddingBottom: bottom }]}
      keyboardShouldPersistTaps="handled" renderItem={({ item }) => <RafAthleteRow athlete={item} photo={item.headshot} subtitle={item.subtitle} />}
      ListHeaderComponent={(
        <View style={local.stack}>
          <RafHeading title={fmt.labels.athletes} meta={fmt.labels.wrestling} />
          <EditorialSearch value={raw} onChangeText={setRaw} placeholder={fmt.labels.search} clearLabel={fmt.t.events.clearSearch} />
          {!query ? <>
            <EditorialTabs options={[
              { id: 'all', label: fmt.t.fighters.allGenders }, { id: 'male', label: fmt.t.rankings.men },
              { id: 'female', label: fmt.t.rankings.women },
            ]} selected={filter} onSelect={(value) => { setFilter(value); setDivisionFilter(''); }} />
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showDivisions }}
              style={local.action} onPress={() => setShowDivisions(!showDivisions)}>
              <RafText tone="accent" kind="caption">{fmt.weight(divisionFilter, membership.data?.name ?? null) ?? fmt.labels.divisions}</RafText>
            </Pressable>
            {showDivisions ? <RafState state={classes} /> : null}
            {showDivisions && classes.data?.length ? <EditorialTabs scroll label={fmt.labels.divisions}
              options={[{ id: '', label: fmt.t.fighters.allDivisions }, ...classes.data
                .filter(({ gender, name }) => !!name && (filter === 'all' || gender === filter))
                .map(({ id, name }) => ({ id, label: fmt.weight(id, name) ?? id }))]}
              selected={divisionFilter} onSelect={setDivisionFilter} /> : null}
          </> : null}
          {query && !searchEnabled ? <RafText kind="caption">{fmt.t.events.historicalHint}</RafText> : <RafState state={state}
            empty={empty} emptyIcon="fighters" />}
        </View>
      )}
      ListFooterComponent={(
        <View style={local.stack}>
          {!query && !divisionFilter && directory.data && (page > 1 || directory.data.nextPage) ? (
            <View style={styles.heading}>
              {page > 1 ? <Pressable accessibilityRole="button" style={local.action} onPress={() => setPage(page - 1)}>
                <RafText tone="accent">{fmt.t.common.loadPrevious}</RafText>
              </Pressable> : null}
              {directory.data.nextPage ? <Pressable accessibilityRole="button" style={local.action} onPress={() => setPage(directory.data?.nextPage ?? 1)}>
                <RafText tone="accent">{fmt.t.common.loadNext}</RafText>
              </Pressable> : null}
            </View>
          ) : null}
          <DemoFooter />
        </View>
      )}
    />
  );
}

const local = StyleSheet.create({
  action: { minHeight: 44, justifyContent: 'center' },
  stack: { gap: 12 },
});
