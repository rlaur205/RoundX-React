import { useLocales } from 'expo-localization';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ToggleFavoriteButton } from '@/components/favorites/FavoriteHeart';
import { eventHeadline } from '@/components/events/event-title';
import { FighterProfileHero } from '@/components/fighters/FighterProfileHero';
import { BroadcastMatchup } from '@/components/fights/BroadcastMatchup';
import { StatComparisonBar } from '@/components/fights/StatComparisonBar';
import { TitleMark } from '@/components/fights/FightMarks';
import { AppIcon } from '@/components/ui/AppIcon';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { StateNotice } from '@/components/ui/StateView';
import { EditorialAction, EditorialTabs, SectionHeading } from '@/components/ui/Editorial';
import { Text } from '@/components/ui/LocalizedText';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useRafCard, useRafLive, useRafQuery } from '@/hooks/useRafData';
import { formatCount } from '@/i18n/counts';
import { localizeRegion } from '@/i18n/regions';
import type { HttpRafProvider } from '@/services/httpRafProvider';
import type { QueryOptions } from '@/services/mmaProvider';
import { useTheme } from '@/theme/ThemeContext';
import { editorial, radii, typography } from '@/theme/tokens';
import type { RafAthlete, RafBout } from '@/types/raf';
import { formatComparisonHeight } from '@/utils/fighter-comparison';
import { rankedAthleteOnBoard } from '@/utils/raf-ranking-profiles';
import { formatDigits, formatEventTime, formatHistoryDate } from '@/utils/formatters';
import { RafBoutRow, RafPage, RafCredits, RafPanel, RafState, RafText, styles, useRafBoutLabels, useRafFormatter } from './RafUI';

import { athletePortrait, boutPresentation, eventPresentation, featuredBout, openRafAthlete } from './raf-presentation';

export function RafCardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useRafCard(id);
  const live = useRafLive(query.data ?? undefined, query.visible);
  const card = live?.event ?? query.data;
  const fmt = useRafFormatter();
  const { colors } = useTheme();
  const main = featuredBout(card?.bouts);
  const remaining = card?.bouts.filter(({ id }) => id !== main?.id)
    .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity)) ?? [];
  return (
    <RafPage refresh={query.refresh}>
      <Stack.Screen options={{ title: card?.name ?? fmt.t.events.title }} />
      <RafState state={query} />
      {card ? (
        <>
          <View style={[detail.eventHero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={detail.eventMeta}>
              <Text style={[editorial.label, { color: colors.textSecondary, flexShrink: 1 }]}>
                <Text style={{ color: colors.accent }}>{card.name}</Text>
                {card.bouts.length ? ' · ' + formatCount(card.bouts.length, 'bouts', fmt.locale, fmt.formatLocale, fmt.t) : null}
              </Text>
              <Text style={[editorial.label, detail.status, { color: colors.textSecondary, backgroundColor: colors.surfaceElevated }]}>
                {fmt.status(card.status)}
              </Text>
            </View>
            <Text accessibilityRole="header" style={[editorial.headline, detail.eventTitle, { color: colors.textPrimary }]}>
              {eventHeadline(eventPresentation(card)) || card.name}
            </Text>
            <View style={detail.metaRow}>
              <AppIcon name="clock" size={14} color={colors.textMuted} />
              <RafText kind="caption">{[fmt.date(card), card.startsAt && formatEventTime(card.startsAt, fmt.formatLocale, card.timeZone ?? undefined)].filter(Boolean).join(' · ') || fmt.t.common.timeUnknown}</RafText>
            </View>
            {card.venue || card.city || card.country ? <View style={detail.metaRow}>
              <AppIcon name="location" size={14} color={colors.textMuted} />
              <RafText kind="caption">{[card.venue, card.city, localizeRegion(card.country, null, fmt.locale)].filter(Boolean).join(' · ')}</RafText>
            </View> : null}
          </View>
          {main ? <View style={detail.section}>
            <SectionHeading title={fmt.t.events.mainEventSection} />
            <RafBoutRow bout={main} feature />
          </View> : null}
          {remaining.length ? <View style={detail.section}>
            <SectionHeading title={fmt.t.common.viewCard} />
            <GroupedSection>{remaining.map((bout, index) => <RafBoutRow key={bout.id} bout={bout} first={index === 0} />)}</GroupedSection>
          </View> : null}
          {!card.bouts.length ? <StateNotice title={fmt.t.common.unavailable} icon="events" /> : null}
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
  const reduced = useMotionPreference();
  const labels = useRafBoutLabels(bout);
  const [{ measurementSystem }] = useLocales();
  const [period, setPeriod] = useState<number | 'all'>('all');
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
  const selected = periodRows.find((row) => row.period === period);
  const points = selected ? selected.scores ?? [] : [left?.score, right?.score];
  const summary = [labels.method, labels.period, labels.clock].filter(Boolean).join(' · ');
  const chart = (label: string, first: number | null | undefined, second: number | null | undefined) =>
    first != null || second != null ? <StatComparisonBar label={label} redValue={first ?? null} blueValue={second ?? null}
      redDisplay={first == null ? '—' : fmt.n(first)} blueDisplay={second == null ? '—' : fmt.n(second)} reduced={reduced} /> : null;
  return (
    <>
      {left && right ? <BroadcastMatchup fight={boutPresentation(bout)} red={athletePortrait(left)} blue={athletePortrait(right)}
        wrestling={{ ...labels, summary }} credits={<RafCredits photos={[left.headshot, right.headshot]} />}
        reduced={reduced} onOpenFighter={openRafAthlete} /> :
        <RafPanel>
          <RafText kind="bodyMedium" tone="primary">{[labels.division, fmt.status(bout.status), summary].filter(Boolean).join(' · ')}</RafText>
          {bout.athletes.map((athlete) => <EditorialAction key={athlete.id} label={athlete.name} onPress={() => openRafAthlete(athlete.id)} />)}
        </RafPanel>}
      {left && right && (periodRows.length > 0 || [left.score, right.score, left.takedowns, right.takedowns].some((value) => value != null)) ? (
        <View style={detail.section}>
          <SectionHeading title={fmt.t.fight.statsTitle} />
          {periodRows.length ? <EditorialTabs scroll label={fmt.t.fight.statsTitle}
            selected={period} onSelect={setPeriod} options={[
              { id: 'all' as const, label: fmt.t.common.total },
              ...periodRows.map(({ period }) => ({ id: period, label: fmt.labels.period + ' ' + fmt.n(period) })),
            ]} /> : null}
          <RafPanel>
            {chart(fmt.labels.points, points[0], points[1])}
            {!selected ? chart(fmt.t.fight.takedowns, left.takedowns, right.takedowns) : null}
            {!selected && [left.score, right.score, left.takedowns, right.takedowns].every((value) => value == null)
              ? <RafText kind="caption">{fmt.t.common.unavailable}</RafText> : null}
          </RafPanel>
        </View>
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

function ComparisonRow({ label, first, second }: { label: string; first: number | string | null; second: number | string | null }) {
  const fmt = useRafFormatter();
  const { colors } = useTheme();
  if (first == null && second == null) return null;
  const value = (entry: typeof first) => typeof entry === 'number' ? fmt.n(entry) : entry;
  return (
    <View style={detail.pair}>
      <Text style={[typography.bodyMedium, detail.cell, { color: colors.textPrimary }]}>{value(first) ?? '—'}</Text>
      <Text style={[typography.caption, detail.statLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[typography.bodyMedium, detail.cell, { color: colors.textPrimary }]}>{value(second) ?? '—'}</Text>
    </View>
  );
}

function record(athlete: RafAthlete | undefined, locale: string) {
  const value = athlete?.record;
  if (!value || value.wins === null || value.losses === null) return null;
  return formatDigits([value.wins, value.losses, value.draws].filter((item) => item !== null).join('-'), locale);
}

export function RafAthleteScreen() {
  const { id, basic, rankingBoard, rankingAthlete, rankingProfileId } = useLocalSearchParams<{
    id: string; basic?: string; rankingBoard?: string; rankingAthlete?: string; rankingProfileId?: string;
  }>();
  if (basic === '1' && rankingBoard && rankingAthlete) {
    return <RafBasicAthlete boardId={rankingBoard} athleteKey={rankingAthlete} profileId={rankingProfileId} />;
  }
  return <RafAthleteContent id={id} key={id} rankingBoard={rankingBoard} rankingAthlete={rankingAthlete} />;
}

const loadRafRankings = (provider: HttpRafProvider, options: QueryOptions) => provider.rankings(options);

function RafBasicAthlete({ boardId, athleteKey, profileId }: { boardId: string; athleteKey: string; profileId?: string }) {
  const fmt = useRafFormatter();
  const query = useRafQuery(loadRafRankings);
  const boards = query.data?.boards ?? [];
  const board = boards.find(({ id }) => id === boardId);
  const selected = board && rankedAthleteOnBoard(board, athleteKey);
  const label = board && (fmt.weight(board.id, board.name) ?? board.name);
  const divisions = boards.filter((entry) => entry.id !== boardId && entry.kind === 'division'
    && rankedAthleteOnBoard(entry, athleteKey));
  const fighter = selected && {
    ...athletePortrait({ id: athleteKey, name: selected.athlete.name }),
    isChampion: selected.champion,
    record: { wins: selected.athlete.wins, losses: selected.athlete.losses, draws: null,
      koWins: null, subWins: null, decWins: null },
  };

  return (
    <RafPage refresh={query.refresh}>
      <Stack.Screen options={{ title: selected?.athlete.name ?? fmt.labels.athletes }} />
      <RafState state={query} empty={query.data && !selected ? fmt.t.common.emptyTitle : undefined} />
      {selected && board && fighter ? (
        <>
          <FighterProfileHero fighter={fighter} divisionLabel={label}
            recordText={selected.athlete.wins === null || selected.athlete.losses === null ? '—'
              : formatDigits(`${selected.athlete.wins}-${selected.athlete.losses}`, fmt.formatLocale)}
            action={<ToggleFavoriteButton athlete={{ organization: 'raf', fighter, division: board.name, divisionId: board.id,
              profileId: profileId ?? selected.athlete.profileId ?? undefined,
              ranking: { boardId, athleteKey, officialSlug: selected.athlete.officialSlug, basic: true },
            }} />} />
          <SectionHeading title={fmt.t.rankings.title.replace('UFC', 'RAF')} />
          <RafPanel>
            {[board, ...divisions].map((entry) => {
              const standing = rankedAthleteOnBoard(entry, athleteKey);
              return (
                <View key={entry.id} style={detail.metaRow}>
                  <RafText kind="bodyMedium">{fmt.weight(entry.id, entry.name) ?? entry.name}</RafText>
                  {standing?.rank != null ? <RafText kind="bodyMedium">{formatDigits(`#${standing.rank}`, fmt.formatLocale)}</RafText>
                    : standing?.champion ? <RafText kind="bodyMedium">{fmt.t.common.champion}</RafText> : null}
                </View>
              );
            })}
          </RafPanel>
        </>
      ) : null}
    </RafPage>
  );
}

function RafAthleteContent({ id, rankingBoard, rankingAthlete }: { id: string; rankingBoard?: string; rankingAthlete?: string }) {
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
  const fighter = athlete && athletePortrait(athlete);
  if (!athlete && profile.error === 'not_found' && rankingBoard && rankingAthlete) {
    return <RafBasicAthlete boardId={rankingBoard} athleteKey={rankingAthlete} profileId={id} />;
  }
  const attributes = athlete ? [
    { label: fmt.t.fighters.age, value: athlete.age === null ? null : fmt.n(athlete.age) },
    { label: fmt.t.fighters.height, value: formatComparisonHeight(athlete.heightCm, fmt.formatLocale, measurementSystem) },
  ].filter(({ value }) => value !== null) : [];
  return (
    <RafPage refresh={section === 'history' ? history.refresh : profile.refresh}>
      <Stack.Screen options={{ title: fmt.labels.athletes }} />
      <RafState state={profile} />
      {athlete && fighter ? (
        <>
          <FighterProfileHero fighter={fighter} divisionLabel={athlete.division}
            credit={<RafCredits photos={[athlete.headshot]} details />}
            action={<ToggleFavoriteButton athlete={{ organization: 'raf', fighter, profileId: athlete.id,
              division: athlete.division, headshot: athlete.headshot, showRecord: !!athlete.record,
              ranking: rankingBoard && rankingAthlete ? { boardId: rankingBoard, athleteKey: rankingAthlete } : undefined,
            }} />} />
          <EditorialTabs options={[{ id: 'bio', label: fmt.t.fighters.physicalAttributes }, { id: 'history', label: fmt.t.fighters.fightHistory }]}
            selected={section} onSelect={setSection} />
          {section === 'bio' ? (
            <>
              {attributes.length || athlete.club || athlete.hometown ? <View style={detail.section}>
                <SectionHeading title={fmt.t.fighters.physicalAttributes} />
                {attributes.length ? <View style={detail.metrics}>
                  {attributes.map(({ label, value }) => (
                    <View key={label} style={[detail.metric, { backgroundColor: colors.surfaceElevated }]}>
                      <Text style={[editorial.number, { color: colors.textPrimary }]}>{value}</Text>
                      <RafText kind="caption">{label}</RafText>
                    </View>
                  ))}
                </View> : null}
                {athlete.club || athlete.hometown ? <RafPanel>
                  {athlete.club ? <View style={styles.heading}><RafText>{fmt.t.fighters.team}</RafText><RafText tone="primary" kind="bodyMedium">{athlete.club}</RafText></View> : null}
                  {athlete.hometown ? <View style={detail.metaRow}>
                    <AppIcon name="location" color={colors.textMuted} size={16} /><RafText>{athlete.hometown}</RafText>
                  </View> : null}
                </RafPanel> : null}
              </View> : null}
              {athlete.titles?.length ? <View style={detail.section}>
                <SectionHeading title={fmt.labels.titles} />
                <RafPanel>
                  {athlete.titles.map((title) => title.name ? <View key={title.id} style={detail.metaRow}>
                    <TitleMark color={colors.gold} />
                    <RafText kind="bodyMedium" tone="primary">{fmt.weight(title.id, title.name)}</RafText>
                  </View> : null)}
                </RafPanel>
              </View> : null}
            </>
          ) : (
            <>
              <RafState state={history} empty={history.data?.bouts.length === 0 ? fmt.t.fighters.noHistory : undefined} />
              {history.data?.bouts.map((bout) => <View key={bout.id} style={detail.section}>
                <SectionHeading title={bout.event.name ?? fmt.t.events.title} action={
                  bout.event.date ? <RafText kind="caption">{formatHistoryDate(bout.event.date, fmt.formatLocale)}</RafText> : undefined} />
                <GroupedSection><RafBoutRow bout={bout} first /></GroupedSection>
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
  section: { gap: 8 },
  eventHero: { gap: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.card, borderCurve: 'continuous', padding: 14 },
  eventTitle: { fontSize: 28, lineHeight: 34 },
  eventMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  status: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: radii.pill, overflow: 'hidden' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pair: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cell: { flex: 1, textAlign: 'center' },
  statLabel: { flex: 2, textAlign: 'center' },
  control: { minHeight: 44, justifyContent: 'center' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { flexGrow: 1, minWidth: '43%', alignItems: 'center', borderRadius: radii.inner, gap: 4, padding: 12 },
});
