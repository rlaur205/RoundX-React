import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BroadcastMatchup } from '@/components/fights/BroadcastMatchup';
import { BroadcastSkeleton } from '@/components/fights/BroadcastSkeleton';
import { WinnerMark } from '@/components/fights/FightMarks';
import { ScoreValue } from '@/components/fights/ScoreValue';
import { FightPortraits, useFightPortraits } from '@/components/fights/FightPortraits';
import { getFightPortraitPreview } from '@/components/fights/fight-portrait-preview';
import { RoundSelector } from '@/components/fights/RoundSelector';
import { StatComparisonBar } from '@/components/fights/StatComparisonBar';
import { StrikeBodyMap } from '@/components/fights/StrikeBodyMap';
import { Card } from '@/components/ui/Card';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { SectionHeader } from '@/components/ui/ScreenHeader';
import {
  DataNotice,
  ErrorStateView,
  StateNotice,
} from '@/components/ui/StateView';
import { useFightDetail } from '@/hooks/useMmaData';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { homeColors, homeType } from '@/theme/home';
import { haptics } from '@/utils/haptics';
import { fontFamilies, motion, spacing, typography } from '@/theme/tokens';
import {
  formatClock,
  formatCmToFeetInches,
  formatFighterFullName,
  formatPct,
  formatRecord,
  formatValue,
  missingRoundStats,
  sumRoundStats,
} from '@/utils/formatters';

function comparison(landed: number | null, attempted: number | null, ofWord: string) {
  if (landed === null || attempted === null) return undefined;
  const pct = formatPct(landed, attempted);
  return `${landed} ${ofWord} ${attempted}${pct === null ? '' : ` · ${pct}%`}`;
}

export default function FightDetailScreen() {
  const { id, eventId, fromHome } = useLocalSearchParams<{ id: string; eventId?: string; fromHome?: string }>();
  const { height } = useWindowDimensions();
  const [preview] = useState(() => fromHome === '1' ? getFightPortraitPreview(id) : undefined);
  const artwork = preview?.fight.id === id ? preview : undefined;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { scheme } = useTheme();
  const ink = homeColors[scheme];
  const { locale, t } = useI18n();
  const { data, fighters, loading, error, status, refresh } = useFightDetail(id ?? '', eventId);
  const [selectedRound, setSelectedRound] = useState<number | 'all'>('all');

  const cachedMatchup = loading && !error ? artwork : undefined;
  const fight = data?.fight ?? cachedMatchup?.fight;
  const event = data?.event;
  const redFighter = fight && (fighters[fight.redFighterId] ?? (artwork?.red.id === fight.redFighterId ? artwork.red : undefined));
  const blueFighter = fight && (fighters[fight.blueFighterId] ?? (artwork?.blue.id === fight.blueFighterId ? artwork.blue : undefined));
  const redPortrait = redFighter;
  const bluePortrait = blueFighter;
  const { photos, onPhotoError } = useFightPortraits(redPortrait, bluePortrait);

  const reduced = useMotionPreference();

  const rounds = data?.fight.roundStats;

  const effectiveRound = useMemo<number | 'all'>(() => {
    if (selectedRound === 'all' || !rounds || rounds.length === 0) {
      return 'all';
    }
    return rounds.some((r) => r.round === selectedRound)
      ? selectedRound
      : 'all';
  }, [selectedRound, rounds]);

  const summaryTotals = useMemo(() => {
    if (!rounds || rounds.length === 0) return undefined;
    return sumRoundStats(rounds);
  }, [rounds]);

  const activeStats = useMemo(() => {
    if (!rounds || rounds.length === 0) return undefined;
    if (effectiveRound === 'all') {
      return summaryTotals;
    }
    const found = rounds.find((r) => r.round === effectiveRound);
    if (!found) {
      return summaryTotals;
    }
    return { red: found.red ?? missingRoundStats, blue: found.blue ?? missingRoundStats };
  }, [rounds, effectiveRound, summaryTotals]);

  const redWon = fight?.result?.winnerCorner === 'red';
  const blueWon = fight?.result?.winnerCorner === 'blue';

  const targetScopeLabel = useMemo(() => {
    if (!rounds || rounds.length === 0) return t.fight.targetLegend;
    if (effectiveRound === 'all') {
      return `${t.fight.targetLegend} · ${t.fight.cumulativeLabel}`;
    }
    return `${t.fight.targetLegend} · R${effectiveRound}`;
  }, [rounds, effectiveRound, t]);

  const tapeRows = useMemo(() => {
    if (!redFighter || !blueFighter) return [];
    const redHeightAdv = redFighter.heightCm !== null && blueFighter.heightCm !== null && redFighter.heightCm > blueFighter.heightCm;
    const blueHeightAdv = blueFighter.heightCm !== null && redFighter.heightCm !== null && blueFighter.heightCm > redFighter.heightCm;
    const redReachAdv = redFighter.reachCm !== null && blueFighter.reachCm !== null && redFighter.reachCm > blueFighter.reachCm;
    const blueReachAdv = blueFighter.reachCm !== null && redFighter.reachCm !== null && blueFighter.reachCm > redFighter.reachCm;

    return [
      {
        label: t.fight.record,
        red: formatRecord(redFighter.record),
        blue: formatRecord(blueFighter.record),
        redAdv: false,
        blueAdv: false,
      },
      {
        label: t.fight.age,
        red: formatValue(redFighter.age),
        blue: formatValue(blueFighter.age),
        redAdv: false,
        blueAdv: false,
      },
      {
        label: t.fight.height,
        red: redFighter.heightCm === null ? '—' : `${redFighter.heightCm} cm (${formatCmToFeetInches(redFighter.heightCm)})`,
        blue: blueFighter.heightCm === null ? '—' : `${blueFighter.heightCm} cm (${formatCmToFeetInches(blueFighter.heightCm)})`,
        redAdv: redHeightAdv,
        blueAdv: blueHeightAdv,
      },
      {
        label: t.fight.reach,
        red: formatValue(redFighter.reachCm, ' cm'),
        blue: formatValue(blueFighter.reachCm, ' cm'),
        redAdv: redReachAdv,
        blueAdv: blueReachAdv,
      },
      {
        label: t.fight.stance,
        red: redFighter.stance ?? '—',
        blue: blueFighter.stance ?? '—',
        redAdv: false,
        blueAdv: false,
      },
    ];
  }, [redFighter, blueFighter, t]);

  const openFighter = (fighterId: string) => {
    haptics.light();
    router.navigate({ pathname: '/fighter/[id]', params: { id: fighterId } });
  };

  const photoStage = photos && redPortrait && bluePortrait ? (
    <FightPortraits photos={photos} onPhotoError={onPhotoError} height={Math.min(212, height * 0.25)}>
      {fight ? (
        <View style={styles.portraitActions}>
          {([redPortrait, bluePortrait]).map((fighter, index) => (
            <Pressable key={fighter.id} accessibilityRole="button"
              accessibilityLabel={`${formatFighterFullName(fighter)}, ${index === 0 ? t.fight.redCorner : t.fight.blueCorner}`}
              style={({ pressed }) => [styles.portraitAction, pressed && styles.portraitPressed]}
              onPress={() => openFighter(fighter.id)} />
          ))}
        </View>
      ) : null}
    </FightPortraits>
  ) : null;

  const matchupLoaded = fight && redFighter && blueFighter;
  const result = matchupLoaded ? fight.result : undefined;
  const winner = redWon && redFighter ? formatFighterFullName(redFighter) : blueWon && blueFighter ? formatFighterFullName(blueFighter) : null;
  const verdict = result?.method ? t.methods[result.method] : result?.methodLabel;
  const verdictTime = [result?.round == null ? null : `R${result.round}`, result?.time].filter(Boolean).join(' · ');
  const verdictColor = redWon ? ink.red : blueWon ? ink.blue : ink.secondary;
  const detail = result?.methodDetail[locale]?.trim();

  const header = (
    <>
      <DataNotice status={status} />
      {photoStage ? <View>{photoStage}</View> : null}
      {loading && !data && !matchupLoaded ? (
        <Animated.View exiting={reduced ? undefined : FadeOut.duration(motion.press)}>
          <BroadcastSkeleton />
        </Animated.View>
      ) : error ? (
        <ErrorStateView onRetry={refresh} issue={error} />
      ) : matchupLoaded ? (
        <BroadcastMatchup fight={fight} red={redFighter} blue={blueFighter}
          reduced={reduced} compact={!photos} onOpenFighter={photos ? undefined : openFighter} />
      ) : (
        <StateNotice icon="bolt" title={t.common.emptyTitle} />
      )}
      {result ? (
        <View style={[styles.resultBody, { backgroundColor: ink.panel, borderColor: ink.line, borderStartColor: verdictColor }]}>
          <View style={styles.resultTopLine}>
            <Text style={[homeType.meta, { color: ink.secondary }]}>{t.fight.finalResult}</Text>
            {verdictTime ? <Text style={[homeType.small, typography.tabular, { color: ink.secondary }]}>{verdictTime}</Text> : null}
          </View>
          <View style={styles.resultNameRow}>
            {winner ? <WinnerMark color={verdictColor} ink={ink.winInk} /> : null}
            {winner || verdict ? (
              <Text accessibilityLabel={winner ? `${t.fight.winner}: ${winner}${verdict ? `, ${verdict}` : ''}` : undefined}
                style={[homeType.control, { color: ink.text, flexShrink: 1 }]}>
                {winner ?? verdict}
                {winner && verdict ? <Text style={[homeType.meta, { color: ink.secondary }]}> · {verdict}</Text> : null}
              </Text>
            ) : null}
          </View>
          {detail && detail.toLowerCase() !== verdict?.toLowerCase() ? (
            <Text style={[homeType.meta, { color: ink.secondary }]}>{detail}</Text>
          ) : null}
        </View>
      ) : null}
      {matchupLoaded && summaryTotals ? (
        <View style={styles.section}>
          <SectionHeader title={t.fight.cumulativeSummary} />
          <Card noPadding>
            <View style={styles.summaryStrip}>
              <SummaryMetric label={t.fight.sigStrikes} redVal={summaryTotals.red.sigStrikesLanded} blueVal={summaryTotals.blue.sigStrikesLanded}
                redText={formatValue(summaryTotals.red.sigStrikesLanded)} blueText={formatValue(summaryTotals.blue.sigStrikesLanded)} reduced={reduced} />
              <View style={[styles.summaryDivider, { backgroundColor: ink.line }]} />
              <SummaryMetric label={t.fight.takedowns} redVal={summaryTotals.red.takedownsLanded} blueVal={summaryTotals.blue.takedownsLanded}
                redText={formatValue(summaryTotals.red.takedownsLanded)} blueText={formatValue(summaryTotals.blue.takedownsLanded)} reduced={reduced} />
              <View style={[styles.summaryDivider, { backgroundColor: ink.line }]} />
              <SummaryMetric label={t.fight.controlTime} redVal={summaryTotals.red.controlTimeSeconds} blueVal={summaryTotals.blue.controlTimeSeconds}
                redText={formatClock(summaryTotals.red.controlTimeSeconds)} blueText={formatClock(summaryTotals.blue.controlTimeSeconds)} reduced={reduced} />
            </View>
          </Card>
        </View>
      ) : null}
    </>
  );

  const sections: { key: string; node: React.ReactElement }[] = [];
  if (matchupLoaded && rounds?.length && activeStats) {
    const metrics = [
      { label: t.fight.sigStrikes, redValue: activeStats.red.sigStrikesLanded, blueValue: activeStats.blue.sigStrikesLanded,
        redSub: comparison(activeStats.red.sigStrikesLanded, activeStats.red.sigStrikesAttempted, t.fight.ofWord),
        blueSub: comparison(activeStats.blue.sigStrikesLanded, activeStats.blue.sigStrikesAttempted, t.fight.ofWord) },
      { label: t.fight.totalStrikes, redValue: activeStats.red.totalStrikesLanded, blueValue: activeStats.blue.totalStrikesLanded,
        redSub: comparison(activeStats.red.totalStrikesLanded, activeStats.red.totalStrikesAttempted, t.fight.ofWord),
        blueSub: comparison(activeStats.blue.totalStrikesLanded, activeStats.blue.totalStrikesAttempted, t.fight.ofWord) },
      { label: t.fight.takedowns, redValue: activeStats.red.takedownsLanded, blueValue: activeStats.blue.takedownsLanded,
        redSub: comparison(activeStats.red.takedownsLanded, activeStats.red.takedownsAttempted, t.fight.ofWord),
        blueSub: comparison(activeStats.blue.takedownsLanded, activeStats.blue.takedownsAttempted, t.fight.ofWord) },
      { label: t.fight.knockdowns, redValue: activeStats.red.knockdowns, blueValue: activeStats.blue.knockdowns },
      { label: t.fight.subAttempts, redValue: activeStats.red.subAttempts, blueValue: activeStats.blue.subAttempts },
      { label: t.fight.controlTime, redValue: activeStats.red.controlTimeSeconds, blueValue: activeStats.blue.controlTimeSeconds, clock: true },
    ];
    sections.push({
      key: 'stats',
      node: (
        <View style={styles.section}>
          <SectionHeader title={t.fight.statsTitle} />
          <RoundSelector roundNumbers={rounds.map(({ round }) => round)} selectedRound={effectiveRound}
            activeRound={fight.status === 'live' ? fight.currentRound : undefined} reduced={reduced} onSelect={setSelectedRound} />
          <Card>
            <View style={styles.statsList}>
              {metrics.map(({ clock, ...metric }) => (
                <StatComparisonBar key={metric.label} {...metric} reduced={reduced}
                  redDisplay={clock ? formatClock(metric.redValue) : formatValue(metric.redValue)}
                  blueDisplay={clock ? formatClock(metric.blueValue) : formatValue(metric.blueValue)} />
              ))}
            </View>
          </Card>
        </View>
      ),
    }, {
      key: 'targets',
      node: (
        <View style={styles.section}>
          <SectionHeader title={t.fight.targetBreakdown} />
          <Text style={[homeType.meta, { color: ink.secondary }]}>{targetScopeLabel}</Text>
          <Card>
            <StrikeBodyMap redTargets={activeStats.red.sigStrikesTarget} blueTargets={activeStats.blue.sigStrikesTarget}
              redName={redFighter.lastName} blueName={blueFighter.lastName} />
          </Card>
        </View>
      ),
    });
  } else if (matchupLoaded && data) {
    sections.push({
      key: 'noStats',
      node: (
        <View style={styles.section}>
          <SectionHeader title={t.fight.statsTitle} />
          <StateNotice icon="bolt" title={fight.status === 'completed' ? t.events.noPublishedStats : t.fight.noStatsYet}
            description={fight.status === 'completed' ? undefined : t.fight.noStatsYetDesc} />
        </View>
      ),
    });
  }

  if (matchupLoaded && data && tapeRows.length) {
    sections.push({
      key: 'tape',
      node: (
        <View style={styles.section}>
          <SectionHeader title={t.fight.taleOfTheTape} />
          <GroupedSection>
            {tapeRows.map((row, index) => (
              <View key={row.label} style={[styles.tapeRow, index > 0 && styles.tapeSeparator, { borderColor: ink.line }]}>
                <Text style={[styles.tapeValueLeft, { color: row.redAdv ? ink.red : ink.text }]}>{row.red}</Text>
                <Text style={[typography.caption, styles.tapeLabel, { color: ink.secondary }]}>{row.label}</Text>
                <Text style={[styles.tapeValueRight, { color: row.blueAdv ? ink.blue : ink.text }]}>{row.blue}</Text>
              </View>
            ))}
          </GroupedSection>
        </View>
      ),
    });
  }

  return (
    <>
      <Stack.Screen options={{ title: event?.shortName ?? artwork?.title ?? t.fight.title }} />
      <FlatList
        data={sections}
        renderItem={({ item }) => item.node}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={styles.header}
        initialNumToRender={1}
        maxToRenderPerBatch={1}
        windowSize={3}
        style={{ backgroundColor: ink.base }}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}
        showsVerticalScrollIndicator={false}
      />
    </>
  );
}

function SummaryMetric({ label, redVal, blueVal, redText, blueText, reduced }: {
  label: string;
  redVal: number | null;
  blueVal: number | null;
  redText: string;
  blueText: string;
  reduced: boolean;
}) {
  const { scheme } = useTheme();
  const { t } = useI18n();
  const ink = homeColors[scheme];
  return (
    <View accessible accessibilityLabel={`${label}. ${t.fight.redCorner} ${redText}. ${t.fight.blueCorner} ${blueText}`}
      style={styles.summaryItem}>
      <Text style={[homeType.small, styles.summaryLabel, { color: ink.secondary }]}>{label}</Text>
      <View style={styles.summaryPair}>
        <ScoreValue value={redText} reduced={reduced} style={[homeType.control, { color: redVal !== null ? ink.red : ink.muted }]} />
        <Text style={[homeType.small, { color: ink.muted }]}>·</Text>
        <ScoreValue value={blueText} reduced={reduced} style={[homeType.control, { color: blueVal !== null ? ink.blue : ink.muted }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  portraitActions: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  portraitAction: { flex: 1 },
  portraitPressed: { backgroundColor: 'rgba(0,0,0,0.14)' },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  header: { gap: spacing.md },
  section: { gap: spacing.sm, marginTop: spacing.lg },
  resultBody: {
    borderRadius: 14, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, borderStartWidth: 3,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: 5,
  },
  resultTopLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs },
  resultNameRow: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  summaryStrip: { flexDirection: 'row', alignItems: 'stretch', paddingVertical: spacing.sm },
  summaryItem: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs, paddingHorizontal: spacing.xs },
  summaryLabel: { textAlign: 'center' },
  summaryPair: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', columnGap: spacing.xs },
  summaryDivider: { width: StyleSheet.hairlineWidth },
  statsList: { gap: spacing.lg },
  tapeRow: { flexDirection: 'row', alignItems: 'center', minHeight: 45, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: 7 },
  tapeSeparator: { borderTopWidth: StyleSheet.hairlineWidth },
  tapeValueLeft: { flex: 1, fontFamily: fontFamilies.sansMedium, fontSize: 13, textAlign: 'left' },
  tapeValueRight: { flex: 1, fontFamily: fontFamilies.sansMedium, fontSize: 13, textAlign: 'right' },
  tapeLabel: { flex: 1, textAlign: 'center' },
});
