import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';
import Animated, { FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BroadcastMatchup } from '@/components/fights/BroadcastMatchup';
import { BroadcastSkeleton } from '@/components/fights/BroadcastSkeleton';
import { WinnerMark } from '@/components/fights/FightMarks';
import { ScoreValue } from '@/components/fights/ScoreValue';
import { getFightPortraitPreview } from '@/components/fights/fight-portrait-preview';
import { RoundSelector } from '@/components/fights/RoundSelector';
import { StatComparisonBar } from '@/components/fights/StatComparisonBar';
import { StrikeBodyMap } from '@/components/fights/StrikeBodyMap';
import { editorialStyles, SectionHeading } from '@/components/ui/Editorial';
import {
  DataNotice,
  ErrorStateView,
  StateNotice,
} from '@/components/ui/StateView';
import { useFightDetail } from '@/hooks/useMmaData';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { translateApiLabel } from '@/i18n/api-labels';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { homeColors, homeType } from '@/theme/home';
import { haptics } from '@/utils/haptics';
import { editorial, fontFamilies, motion, radii, spacing, typography } from '@/theme/tokens';
import {
  formatClock,
  formatDigits,
  formatPercent,
  formatCmToFeetInches,
  formatFighterFullName,
  formatPct,
  formatRecord,
  formatValue,
  missingRoundStats,
  sumRoundStats,
} from '@/utils/formatters';

function comparison(landed: number | null, attempted: number | null, ofWord: string, formatLocale: string) {
  if (landed === null || attempted === null) return undefined;
  const pct = formatPct(landed, attempted);
  return `${formatValue(landed, '', formatLocale)} ${ofWord} ${formatValue(attempted, '', formatLocale)}${pct === null ? '' : ` · ${formatPercent(pct, formatLocale)}`}`;
}

export default function FightDetailScreen() {
  const { id, eventId, fromHome } = useLocalSearchParams<{ id: string; eventId?: string; fromHome?: string }>();
  const [preview] = useState(() => fromHome === '1' ? getFightPortraitPreview(id) : undefined);
  const artwork = preview?.fight.id === id ? preview : undefined;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { scheme, colors } = useTheme();
  const ink = homeColors[scheme];
  const { locale, formatLocale, t } = useI18n();
  const { data, fighters, loading, error, status, refresh } = useFightDetail(id ?? '', eventId);
  const [selectedRound, setSelectedRound] = useState<number | 'all'>('all');

  const cachedMatchup = loading && !error ? artwork : undefined;
  const fight = data?.fight ?? cachedMatchup?.fight;
  const event = data?.event;
  const redFighter = fight && (fighters[fight.redFighterId] ?? (artwork?.red.id === fight.redFighterId ? artwork.red : undefined));
  const blueFighter = fight && (fighters[fight.blueFighterId] ?? (artwork?.blue.id === fight.blueFighterId ? artwork.blue : undefined));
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
    return `${t.fight.targetLegend} · ${formatDigits(`R${effectiveRound}`, formatLocale)}`;
  }, [rounds, effectiveRound, formatLocale, t]);

  const tapeRows = useMemo(() => {
    if (!redFighter || !blueFighter) return [];
    const redHeightAdv = redFighter.heightCm !== null && blueFighter.heightCm !== null && redFighter.heightCm > blueFighter.heightCm;
    const blueHeightAdv = blueFighter.heightCm !== null && redFighter.heightCm !== null && blueFighter.heightCm > redFighter.heightCm;
    const redReachAdv = redFighter.reachCm !== null && blueFighter.reachCm !== null && redFighter.reachCm > blueFighter.reachCm;
    const blueReachAdv = blueFighter.reachCm !== null && redFighter.reachCm !== null && blueFighter.reachCm > redFighter.reachCm;

    return [
      {
        label: t.fight.record,
        red: formatRecord(redFighter.record, formatLocale),
        blue: formatRecord(blueFighter.record, formatLocale),
        redAdv: false,
        blueAdv: false,
      },
      {
        label: t.fight.age,
        red: formatValue(redFighter.age, '', formatLocale),
        blue: formatValue(blueFighter.age, '', formatLocale),
        redAdv: false,
        blueAdv: false,
      },
      {
        label: t.fight.height,
        red: redFighter.heightCm === null ? '—' : `${formatValue(redFighter.heightCm, ' cm', formatLocale)} (${formatCmToFeetInches(redFighter.heightCm, formatLocale)})`,
        blue: blueFighter.heightCm === null ? '—' : `${formatValue(blueFighter.heightCm, ' cm', formatLocale)} (${formatCmToFeetInches(blueFighter.heightCm, formatLocale)})`,
        redAdv: redHeightAdv,
        blueAdv: blueHeightAdv,
      },
      {
        label: t.fight.reach,
        red: formatValue(redFighter.reachCm, ' cm', formatLocale),
        blue: formatValue(blueFighter.reachCm, ' cm', formatLocale),
        redAdv: redReachAdv,
        blueAdv: blueReachAdv,
      },
      {
        label: t.fight.stance,
        red: translateApiLabel(redFighter.stance, t) ?? '—',
        blue: translateApiLabel(blueFighter.stance, t) ?? '—',
        redAdv: false,
        blueAdv: false,
      },
    ];
  }, [redFighter, blueFighter, formatLocale, t]);

  const openFighter = (fighterId: string) => {
    haptics.light();
    router.navigate({ pathname: '/fighter/[id]', params: { id: fighterId } });
  };

  const matchupLoaded = fight && redFighter && blueFighter;
  const result = matchupLoaded ? fight.result : undefined;
  const winner = redWon && redFighter ? formatFighterFullName(redFighter) : blueWon && blueFighter ? formatFighterFullName(blueFighter) : null;
  const verdict = result?.method ? t.methods[result.method] : translateApiLabel(result?.methodLabel, t);
  const verdictTime = formatDigits([result?.round == null ? null : `R${result.round}`, result?.time].filter(Boolean).join(' · '), formatLocale);
  const verdictColor = redWon ? ink.red : blueWon ? ink.blue : ink.secondary;
  const detail = translateApiLabel(result?.methodDetail?.[locale === 'es' ? 'es' : 'en']?.trim(), t);

  const header = (
    <>
      <DataNotice status={status} />
      {loading && !data && !matchupLoaded ? (
        <Animated.View exiting={reduced ? undefined : FadeOut.duration(motion.press)}>
          <BroadcastSkeleton />
        </Animated.View>
      ) : error ? (
        <ErrorStateView onRetry={refresh} issue={error} />
      ) : matchupLoaded ? (
        <BroadcastMatchup fight={fight} red={redFighter} blue={blueFighter}
          reduced={reduced} onOpenFighter={openFighter} />
      ) : (
        <StateNotice icon="bolt" title={t.common.emptyTitle} />
      )}
      {result ? (
        <View style={[styles.resultBody, { backgroundColor: colors.surface, borderStartColor: verdictColor }]}>
          <View style={styles.resultTopLine}>
            <Text style={[editorial.label, { color: verdictColor }]}>{t.fight.finalResult}</Text>
            {verdictTime ? <Text style={[typography.displayNumber, { color: ink.text }]}>{verdictTime}</Text> : null}
          </View>
          <View style={styles.resultNameRow}>
            {winner ? <WinnerMark color={verdictColor} ink={ink.winInk} /> : null}
            {winner || verdict ? (
              <Text accessibilityLabel={winner ? `${t.fight.winner}: ${winner}${verdict ? `, ${verdict}` : ''}` : undefined}
                style={[editorial.section, { color: ink.text, flexShrink: 1 }]}>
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
          <SectionHeading title={t.fight.cumulativeSummary} />
          <View style={[styles.summaryStrip, { backgroundColor: colors.surface }]}>
            <SummaryMetric label={t.fight.sigStrikes} redVal={summaryTotals.red.sigStrikesLanded} blueVal={summaryTotals.blue.sigStrikesLanded}
              redText={formatValue(summaryTotals.red.sigStrikesLanded, '', formatLocale)} blueText={formatValue(summaryTotals.blue.sigStrikesLanded, '', formatLocale)} reduced={reduced} />
            <View style={[styles.summaryDivider, { backgroundColor: ink.line }]} />
            <SummaryMetric label={t.fight.takedowns} redVal={summaryTotals.red.takedownsLanded} blueVal={summaryTotals.blue.takedownsLanded}
              redText={formatValue(summaryTotals.red.takedownsLanded, '', formatLocale)} blueText={formatValue(summaryTotals.blue.takedownsLanded, '', formatLocale)} reduced={reduced} />
            <View style={[styles.summaryDivider, { backgroundColor: ink.line }]} />
            <SummaryMetric label={t.fight.controlTime} redVal={summaryTotals.red.controlTimeSeconds} blueVal={summaryTotals.blue.controlTimeSeconds}
              redText={formatClock(summaryTotals.red.controlTimeSeconds, formatLocale)} blueText={formatClock(summaryTotals.blue.controlTimeSeconds, formatLocale)} reduced={reduced} />
          </View>
        </View>
      ) : null}
    </>
  );

  const sections: { key: string; node: React.ReactElement }[] = [];
  if (matchupLoaded && rounds?.length && activeStats) {
    const metrics = [
      { label: t.fight.sigStrikes, redValue: activeStats.red.sigStrikesLanded, blueValue: activeStats.blue.sigStrikesLanded,
        redSub: comparison(activeStats.red.sigStrikesLanded, activeStats.red.sigStrikesAttempted, t.fight.ofWord, formatLocale),
        blueSub: comparison(activeStats.blue.sigStrikesLanded, activeStats.blue.sigStrikesAttempted, t.fight.ofWord, formatLocale) },
      { label: t.fight.totalStrikes, redValue: activeStats.red.totalStrikesLanded, blueValue: activeStats.blue.totalStrikesLanded,
        redSub: comparison(activeStats.red.totalStrikesLanded, activeStats.red.totalStrikesAttempted, t.fight.ofWord, formatLocale),
        blueSub: comparison(activeStats.blue.totalStrikesLanded, activeStats.blue.totalStrikesAttempted, t.fight.ofWord, formatLocale) },
      { label: t.fight.takedowns, redValue: activeStats.red.takedownsLanded, blueValue: activeStats.blue.takedownsLanded,
        redSub: comparison(activeStats.red.takedownsLanded, activeStats.red.takedownsAttempted, t.fight.ofWord, formatLocale),
        blueSub: comparison(activeStats.blue.takedownsLanded, activeStats.blue.takedownsAttempted, t.fight.ofWord, formatLocale) },
      { label: t.fight.knockdowns, redValue: activeStats.red.knockdowns, blueValue: activeStats.blue.knockdowns },
      { label: t.fight.subAttempts, redValue: activeStats.red.subAttempts, blueValue: activeStats.blue.subAttempts },
      { label: t.fight.controlTime, redValue: activeStats.red.controlTimeSeconds, blueValue: activeStats.blue.controlTimeSeconds, clock: true },
    ];
    sections.push({
      key: 'stats',
      node: (
        <View style={styles.section}>
          <SectionHeading title={t.fight.statsTitle} />
          <RoundSelector roundNumbers={rounds.map(({ round }) => round)} selectedRound={effectiveRound}
            activeRound={fight.status === 'live' ? fight.currentRound : undefined} onSelect={setSelectedRound} />
          <View style={[styles.statsList, { backgroundColor: colors.surface }]}>
            {metrics.map(({ clock, ...metric }) => (
              <StatComparisonBar key={metric.label} {...metric} reduced={reduced}
                redDisplay={clock ? formatClock(metric.redValue, formatLocale) : formatValue(metric.redValue, '', formatLocale)}
                blueDisplay={clock ? formatClock(metric.blueValue, formatLocale) : formatValue(metric.blueValue, '', formatLocale)} />
            ))}
          </View>
        </View>
      ),
    }, {
      key: 'targets',
      node: (
        <View style={styles.section}>
          <SectionHeading title={t.fight.targetBreakdown} />
          <Text style={[homeType.meta, { color: ink.secondary }]}>{targetScopeLabel}</Text>
          <View style={[styles.analysisPanel, { backgroundColor: colors.surface }]}>
            <StrikeBodyMap redTargets={activeStats.red.sigStrikesTarget} blueTargets={activeStats.blue.sigStrikesTarget}
            redName={redFighter.lastName} blueName={blueFighter.lastName} />
          </View>
        </View>
      ),
    });
  } else if (matchupLoaded && data) {
    sections.push({
      key: 'noStats',
      node: (
        <View style={styles.section}>
          <SectionHeading title={t.fight.statsTitle} />
          <StateNotice icon="bolt" title={fight.status === 'upcoming' ? t.fight.noStatsYet : t.events.noPublishedStats}
            description={fight.status === 'upcoming' ? t.fight.noStatsYetDesc : undefined} />
        </View>
      ),
    });
  }

  if (matchupLoaded && data && tapeRows.length) {
    sections.push({
      key: 'tape',
      node: (
        <View style={styles.section}>
          <SectionHeading title={t.fight.taleOfTheTape} />
          <View style={[styles.tape, { backgroundColor: colors.surface }]}>
            {tapeRows.map((row, index) => (
              <View key={row.label} style={[styles.tapeRow, index > 0 && styles.tapeSeparator, { borderColor: ink.line }]}>
                <Text style={[styles.tapeValueLeft, { color: row.redAdv ? ink.red : ink.text }]}>{row.red}</Text>
                <Text style={[typography.caption, styles.tapeLabel, { color: ink.secondary }]}>{row.label}</Text>
                <Text style={[styles.tapeValueRight, { color: row.blueAdv ? ink.blue : ink.text }]}>{row.blue}</Text>
              </View>
            ))}
          </View>
        </View>
      ),
    });
  }

  return (
    <>
      <Stack.Screen options={{ title: event?.shortName ?? artwork?.title ?? t.fight.title }} />
      <FlatList
        data={sections}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => item.node}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={styles.header}
        initialNumToRender={1}
        maxToRenderPerBatch={1}
        windowSize={3}
        style={{ backgroundColor: colors.background }}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[editorialStyles.page, styles.content, { paddingBottom: (process.env.EXPO_OS === 'ios' ? 0 : insets.bottom) + spacing.xl }]}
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
        <ScoreValue value={redText} reduced={reduced} style={[editorial.number, styles.summaryNumber, { color: redVal !== null ? ink.red : ink.muted }]} />
        <Text style={[homeType.small, { color: ink.muted }]}>·</Text>
        <ScoreValue value={blueText} reduced={reduced} style={[editorial.number, styles.summaryNumber, { color: blueVal !== null ? ink.blue : ink.muted }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 8 },
  header: { gap: 13 },
  section: { gap: 8, marginTop: 20 },
  resultBody: { borderStartWidth: 3, paddingHorizontal: 12, paddingVertical: 10, gap: 5, borderRadius: radii.inner },
  resultTopLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs },
  resultNameRow: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  summaryStrip: { flexDirection: 'row', alignItems: 'stretch', paddingVertical: spacing.md, borderRadius: radii.section },
  summaryItem: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs, paddingHorizontal: spacing.xs },
  summaryNumber: { fontSize: 24, lineHeight: 26 },
  summaryLabel: { textAlign: 'center' },
  summaryPair: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', columnGap: spacing.xs },
  summaryDivider: { width: StyleSheet.hairlineWidth },
  statsList: { gap: spacing.lg, padding: spacing.md, borderRadius: radii.section },
  analysisPanel: { padding: spacing.md, borderRadius: radii.section },
  tape: { borderRadius: radii.section, overflow: 'hidden' },
  tapeRow: { flexDirection: 'row', alignItems: 'center', minHeight: 45, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: 7 },
  tapeSeparator: { borderTopWidth: StyleSheet.hairlineWidth },
  tapeValueLeft: { flex: 1, fontFamily: fontFamilies.sansMedium, fontSize: 13, textAlign: 'left' },
  tapeValueRight: { flex: 1, fontFamily: fontFamilies.sansMedium, fontSize: 13, textAlign: 'right' },
  tapeLabel: { flex: 1, textAlign: 'center' },
});
