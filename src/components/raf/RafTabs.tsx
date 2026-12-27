import { Link, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { OpenFavoritesButton } from '@/components/favorites/FavoriteHeart';
import { HomeFeature } from '@/components/home/HomeFeature';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { OrganizationSelector, useOrganizationReady } from '@/components/navigation/OrganizationSelector';
import { tabContentInsetAdjustment, tabContentTopSpacing, useTabContentBottomSpacing } from '@/components/navigation/tab-content';
import { EditorialAction, EditorialSearch, EditorialTabs, SectionHeading, Wordmark, editorialStyles } from '@/components/ui/Editorial';
import { DemoFooter, LoadingSkeletonList } from '@/components/ui/StateView';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useRafCard, useRafLive, useRafQuery } from '@/hooks/useRafData';
import { isSearchable, normalizeMmaQuery } from '@/services/httpMmaProvider';
import type { HttpRafProvider } from '@/services/httpRafProvider';
import type { QueryOptions } from '@/services/mmaProvider';
import { useTheme } from '@/theme/ThemeContext';
import { editorial } from '@/theme/tokens';
import { Text } from '@/components/ui/LocalizedText';
import { formatCount } from '@/i18n/counts';
import { localizeRegion } from '@/i18n/regions';
import { homeColors } from '@/theme/home';
import type { RafAthlete, RafAthleteRef, RafEvent } from '@/types/raf';
import { formatEventDate, formatMonthYear, getMonthKey } from '@/utils/formatters';
import {
  RafAthleteRow, RafBoutRow, RafCredits, RafEventRow, RafHeading, RafPage, RafState, RafText, styles, useRafFormatter,
} from './RafUI';

import { athletePortrait, boutPresentation, eventPresentation, featuredBout, openRafBout, openRafEvent } from './raf-presentation';

const allEvents = (provider: HttpRafProvider, options: QueryOptions) => provider.events('all', options);
const divisions = (provider: HttpRafProvider, options: QueryOptions) => provider.divisions(options);

export function RafHomeScreen() {
  const fmt = useRafFormatter();
  const { scheme, colors } = useTheme();
  const reduced = useMotionPreference();
  const events = useRafQuery(allEvents);
  const next = events.data?.find(({ status }) => status === 'live') ?? events.data?.find(({ status }) => status === 'scheduled');
  const previous = events.data?.find(({ status }) => status === 'completed');
  const upcoming = useRafCard(next?.id ?? '');
  const recent = useRafCard(previous?.id ?? '');
  const live = useRafLive(next, events.visible);
  const event = live?.event ?? upcoming.data ?? next;
  const primary = featuredBout(live?.event.bouts ?? upcoming.data?.bouts);
  const [red, blue] = primary?.athletes ?? [];
  useOrganizationReady(!events.loading && !upcoming.loading);
  const liveResults = live?.event.bouts.filter(({ result }) => result) ?? [];
  const results = liveResults.length ? liveResults : recent.data?.bouts.filter(({ result }) => result) ?? [];
  return (
    <RafPage tab refresh={async () => { await Promise.all([events.refresh(), upcoming.refresh(), recent.refresh()]); }}>
      <View style={styles.heading}>
        <Wordmark />
        <Text style={[editorial.label, { color: colors.textMuted, flexShrink: 1 }]}>{formatEventDate(new Date().toISOString(), fmt.formatLocale)}</Text>
        <OrganizationSelector />
      </View>
      <RafState state={events} empty={events.data?.length === 0 ? fmt.t.events.noEvents : undefined} />
      {next && upcoming.loading && !upcoming.data && !live ? <LoadingSkeletonList count={2} /> : null}
      {event && (!upcoming.loading || upcoming.data || live) ? <HomeFeature event={eventPresentation(event, primary)} fight={primary && boutPresentation(primary)}
        red={red && athletePortrait(red)} blue={blue && athletePortrait(blue)}
        eventLive={event.status === 'live'} countdownIso={event.startsAt}
        divisionLabel={fmt.weight(primary?.weightClass?.id ?? null, primary?.weightClass?.label ?? null)}
        credits={<RafCredits photos={[red?.headshot, blue?.headshot]} />}
        palette={homeColors[scheme]} reduced={reduced} onEvent={() => openRafEvent(event.id)}
        onFight={() => primary ? openRafBout(primary) : openRafEvent(event.id)} /> : null}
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
          {results.length ? <GroupedSection>
            {results.slice(0, 4).map((bout, index) => <RafBoutRow key={bout.id} bout={bout} first={index === 0} />)}
          </GroupedSection> : null}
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
  const featured = filter === 'upcoming' ? events.data?.[0] : undefined;
  const featuredCard = useRafCard(featured?.id ?? '');
  useOrganizationReady(!events.loading && !featuredCard.loading);
  const monthGroups = useMemo(() => {
    const groups = new Map<string, { label: string; events: RafEvent[] }>();
    for (const event of events.data ?? []) {
      if (event.id === featured?.id) continue;
      const iso = event.startsAt ?? event.date;
      const zone = event.startsAt ? event.timeZone ?? undefined : 'UTC';
      const key = getMonthKey(iso, zone);
      const group = groups.get(key);
      if (group) group.events.push(event);
      else groups.set(key, { label: iso ? formatMonthYear(iso, fmt.formatLocale, zone) : fmt.t.common.timeUnknown, events: [event] });
    }
    return [...groups.entries()];
  }, [events.data, featured?.id, fmt.formatLocale, fmt.t.common.timeUnknown]);
  return (
    <RafPage tab refresh={async () => { await Promise.all([events.refresh(), featuredCard.refresh()]); }}>
      <RafHeading scope="events" title={fmt.t.events.title} meta={events.data?.length ? formatCount(events.data.length, 'events', fmt.locale, fmt.formatLocale, fmt.t) : undefined} />
      <EditorialTabs options={[{ id: 'upcoming', label: fmt.t.events.upcoming }, { id: 'past', label: fmt.t.events.past }]}
        selected={filter} onSelect={setFilter} />
      <RafState state={events} empty={events.data?.length === 0 ? fmt.t.events.noEvents : undefined} />
      {featured ? <View style={local.eventSection}>
        <SectionHeading title={featured.status === 'live' || live?.event.status === 'live' ? fmt.t.events.liveSpotlight : fmt.t.events.nextSpotlight} />
        {featuredCard.loading && !featuredCard.data && !live ? <LoadingSkeletonList count={2} />
          : <RafEventRow event={live?.event.id === featured.id ? live.event : featured} feature
            bout={featuredBout((live?.event.id === featured.id ? live.event : featuredCard.data)?.bouts)} />}
      </View> : null}
      {monthGroups.map(([key, group]) => <View key={key} style={local.eventSection}>
        <SectionHeading title={group.label} />
        <GroupedSection>
          {group.events.map((event, index) => <RafEventRow key={event.id} event={live?.event.id === event.id ? live.event : event}
            first={index === 0} schedule={filter === 'upcoming'} />)}
        </GroupedSection>
      </View>)}
      <DemoFooter />
    </RafPage>
  );
}

type DirectoryRow = RafAthleteRef & Partial<RafAthlete>;

export function RafDirectoryScreen() {
  const fmt = useRafFormatter();
  const { colors } = useTheme();
  const bottom = useTabContentBottomSpacing();
  const [raw, setRaw] = useState('');
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<'all' | 'male' | 'female'>('all');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const query = normalizeMmaQuery(raw);
  const searchEnabled = isSearchable(query);
  const load = useCallback((provider: HttpRafProvider, options: QueryOptions) => provider.directory(page, options), [page]);
  const search = useCallback((provider: HttpRafProvider, options: QueryOptions) => provider.search(query, options), [query]);
  const loadDivision = useCallback((provider: HttpRafProvider, options: QueryOptions) => provider.division(divisionFilter, options), [divisionFilter]);
  const directory = useRafQuery(load, !query && !divisionFilter);
  const results = useRafQuery(search, searchEnabled, 450);
  const classes = useRafQuery(divisions, !query);
  const membership = useRafQuery(loadDivision, !query && !!divisionFilter);
  const state = query ? results : divisionFilter ? membership : directory;
  useOrganizationReady(!state.loading);
  const rows: DirectoryRow[] = useMemo(() => {
    const roster = directory.data?.athletes ?? [];
    const enrich = (refs: RafAthleteRef[]) => {
      const rosterById = new Map(roster.map((athlete) => [athlete.id, athlete]));
      return refs.map((athlete) => rosterById.get(athlete.id) ?? athlete);
    };
    if (query) return enrich(results.data?.filter(({ type }) => type === 'athlete') ?? []);
    if (divisionFilter) return enrich(membership.data?.athletes ?? []);
    const compare = new Intl.Collator(fmt.formatLocale).compare;
    return roster.filter(({ gender }) => filter === 'all' || gender === filter)
      .sort((a, b) => Number(!!b.titles?.length) - Number(!!a.titles?.length) || compare(a.name, b.name));
  }, [directory.data, divisionFilter, filter, fmt.formatLocale, membership.data, query, results.data]);
  const empty = state.data && !rows.length ? !query && membership.data?.athletes === null
    ? fmt.t.common.unavailable : fmt.t.common.emptyTitle : undefined;
  return (
    <FlatList style={{ backgroundColor: colors.background }} data={rows} keyExtractor={({ id }) => id}
      contentInsetAdjustmentBehavior={tabContentInsetAdjustment} contentContainerStyle={[editorialStyles.page, { paddingTop: tabContentTopSpacing, paddingBottom: bottom }]}
      keyboardShouldPersistTaps="handled" initialNumToRender={8} windowSize={5}
      refreshControl={<RefreshControl refreshing={refreshing} colors={[colors.accent]} tintColor={colors.accent} onRefresh={() => {
        setRefreshing(true);
        void state.refresh().finally(() => setRefreshing(false));
      }} />}
      renderItem={({ item, index }) => <RafAthleteRow athlete={item} first={index === 0} last={index === rows.length - 1}
        subtitle={[localizeRegion(item.country, item.countryName, fmt.locale), item.division].filter(Boolean).join(' · ')} />}
      ListHeaderComponent={(
        <View style={local.directoryHeader}>
          <RafHeading scope="fighters" title={fmt.labels.athletes} meta={state.data ? fmt.n(rows.length) : undefined} action={<OpenFavoritesButton />} />
          <EditorialSearch value={raw} onChangeText={setRaw} placeholder={fmt.labels.search} clearLabel={fmt.t.events.clearSearch} autoCorrect={false} maxLength={60} />
          {!query ? <>
            <EditorialTabs options={[
              { id: 'all', label: fmt.t.fighters.allGenders }, { id: 'male', label: fmt.t.rankings.men },
              { id: 'female', label: fmt.t.rankings.women },
            ]} selected={filter} onSelect={(value) => { setFilter(value); setDivisionFilter(''); }} />
            {classes.error ? <RafState state={classes} /> : null}
            {classes.data?.length ? <EditorialTabs scroll label={fmt.labels.divisions}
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
              {page > 1 ? <EditorialAction back label={fmt.t.common.loadPrevious} onPress={() => setPage(page - 1)} /> : null}
              {directory.data.nextPage ? <EditorialAction label={fmt.t.common.loadNext} onPress={() => setPage(directory.data?.nextPage ?? 1)} /> : null}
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
  eventSection: { gap: 7 },
  directoryHeader: { gap: 10, paddingBottom: 12 },
});
