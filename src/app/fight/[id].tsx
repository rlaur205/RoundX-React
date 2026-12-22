import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FighterAvatar } from '@/components/fighters/FighterAvatar';
import { RoundSelector } from '@/components/fights/RoundSelector';
import { StatComparisonBar } from '@/components/fights/StatComparisonBar';
import { StrikeBodyMap } from '@/components/fights/StrikeBodyMap';
import { AppIcon } from '@/components/ui/AppIcon';
import { LivePulseDot, StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { GroupedSection } from '@/components/ui/GroupedSection';
import { SectionHeader } from '@/components/ui/ScreenHeader';
import {
  DataNotice,
  ErrorStateView,
  LoadingSkeletonList,
  StateNotice,
} from '@/components/ui/StateView';
import { useLiveClock } from '@/hooks/useLiveClock';
import { useFightDetail } from '@/hooks/useMmaData';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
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
  const { id, eventId } = useLocalSearchParams<{ id: string; eventId?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { locale, t } = useI18n();
  const { data, fighters, loading, error, status, refresh } = useFightDetail(id ?? '', eventId);
  const [selectedRound, setSelectedRound] = useState<number | 'all'>('all');

  const fight = data?.fight;
  const event = data?.event;
  const redFighter = fight ? fighters[fight.redFighterId] : undefined;
  const blueFighter = fight ? fighters[fight.blueFighterId] : undefined;

  const isLive = fight?.status === 'live';
  const liveClock = useLiveClock(fight?.clockSecondsRemaining, Boolean(isLive));

  const panelOpacity = useSharedValue(1);

  const rounds = fight?.roundStats;

  const effectiveRound = useMemo<number | 'all'>(() => {
    if (selectedRound === 'all' || !rounds || rounds.length === 0) {
      return 'all';
    }
    return rounds.some((r) => r.round === selectedRound)
      ? selectedRound
      : 'all';
  }, [selectedRound, rounds]);

  useEffect(() => {
    panelOpacity.set(
      withSequence(
        withTiming(0.45, { duration: 110, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 210, easing: Easing.out(Easing.cubic) })
      )
    );
  }, [effectiveRound, panelOpacity]);

  const panelAnimatedStyle = useAnimatedStyle(() => ({
    opacity: panelOpacity.get(),
  }));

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

  const scopeLabel = useMemo(() => {
    if (!rounds || rounds.length === 0) return undefined;
    if (effectiveRound === 'all') {
      return `${t.fight.cumulativeLabel} · ${rounds.length}R`;
    }
    return `${t.fight.roundStatsLabel} · R${effectiveRound}`;
  }, [rounds, effectiveRound, t]);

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

  return (
    <>
      <Stack.Screen
        options={{
          title: event?.shortName ?? t.fight.title,
        }}
      />

      <ScrollView
        style={[styles.screen, { backgroundColor: colors.background }]}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <DataNotice status={status} />
        {loading && !data ? (
          <LoadingSkeletonList count={4} />
        ) : error ? (
          <ErrorStateView onRetry={refresh} issue={error} />
        ) : !fight || !redFighter || !blueFighter ? (
          <StateNotice icon="bolt" title={t.common.emptyTitle} />
        ) : (
          <>
            {/* Protagonist Hero Header */}
            <Card noPadding>
              {fight.isTitleFight ? (
                <View
                  style={[
                    styles.titleAccentBar,
                    { backgroundColor: colors.gold },
                  ]}
                />
              ) : null}

              <View style={styles.heroInner}>
                <View style={styles.heroTopRow}>
                  <View style={styles.heroMetaLeft}>
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {(fight.division ? t.divisions[fight.division] : fight.weightClass ?? '—')} · {formatValue(fight.scheduledRounds)}{' '}
                      {t.common.rounds}
                    </Text>
                    {fight.isTitleFight ? (
                      <StatusBadge
                        label={t.common.titleFight}
                        variant="gold"
                      />
                    ) : null}
                  </View>

                  {isLive ? (
                    <View
                      style={[
                        styles.liveStatusPill,
                        { backgroundColor: colors.accentSubtle },
                      ]}
                    >
                      <LivePulseDot size={7} color={colors.accent} />
                      <Text
                        style={[
                          styles.livePillText,
                          { color: colors.accent },
                        ]}
                      >
                        {t.common.liveDelayed}
                      </Text>
                    </View>
                  ) : fight.status === 'completed' ? (
                    <StatusBadge label={t.common.final} variant="final" />
                  ) : fight.status === 'upcoming' ? (
                    <StatusBadge label={t.common.upcoming} variant="upcoming" />
                  ) : fight.status === 'cancelled' ? (
                    <StatusBadge label={t.common.cancelled} variant="final" />
                  ) : null}
                </View>

                <View style={styles.matchupStage}>
                  {/* Red Corner Fighter */}
                  <Pressable
                    disabled={!redFighter.id}
                    onPress={() =>
                      router.push({
                        pathname: '/fighter/[id]',
                        params: { id: redFighter.id },
                      })
                    }
                    style={({ pressed }) => [
                      styles.fighterColumn,
                      { opacity: pressed ? 0.78 : 1 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={formatFighterFullName(redFighter)}
                  >
                    <View style={styles.avatarWrap}>
                      <FighterAvatar
                        fighter={redFighter}
                        size={90}
                        corner="red"
                        variant="portrait"
                      />
                      {redWon ? (
                        <View
                          style={[
                            styles.winnerCornerBadge,
                            { backgroundColor: colors.redCorner },
                          ]}
                        >
                          <AppIcon name="check" size={11} color="#FFFFFF" />
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.fighterNameBlock}>
                      <Text
                        style={[
                          styles.firstNameText,
                          { color: colors.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        {redFighter.firstName}
                      </Text>
                      <Text
                        style={[
                          styles.lastNameText,
                          { color: colors.textPrimary },
                        ]}
                        numberOfLines={2}
                      >
                        {redFighter.lastName}
                      </Text>
                    </View>

                    <Text
                      style={[
                        typography.caption,
                        typography.tabular,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {formatRecord(redFighter.record)}
                    </Text>

                    <View style={styles.cornerTagRow}>
                      <View
                        style={[
                          styles.cornerDot,
                          { backgroundColor: colors.redCorner },
                        ]}
                      />
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.redCorner },
                        ]}
                      >
                        {t.fight.redCorner}
                      </Text>
                    </View>
                  </Pressable>

                  {/* Center Clock / Round / VS Focus */}
                  <View style={styles.centerStage}>
                    {isLive ? (
                      <View
                        style={[
                          styles.clockBox,
                          {
                            backgroundColor: colors.surfaceRecessed,
                            borderColor: colors.accent,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.roundFocusLabel,
                            { color: colors.accent },
                          ]}
                        >
                          {fight.currentRound == null ? '—' : `R${fight.currentRound}`}{fight.scheduledRounds == null ? '' : `/${fight.scheduledRounds}`}
                        </Text>
                        <Text
                          style={[
                            styles.clockFocusText,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {formatClock(liveClock)}
                        </Text>
                      </View>
                    ) : fight.result ? (
                      <View
                        style={[
                          styles.clockBox,
                          {
                            backgroundColor: colors.surfaceRecessed,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.roundFocusLabel,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {fight.result.round == null ? '—' : `R${fight.result.round}`}
                        </Text>
                        <Text
                          style={[
                            styles.clockFocusText,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {fight.result.time ?? '—'}
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.vsCenterWrap}>
                        <Text
                          style={[styles.vsText, { color: colors.textMuted }]}
                        >
                          VS
                        </Text>
                        <Text
                          style={[
                            typography.micro,
                            typography.tabular,
                            { color: colors.textMuted },
                          ]}
                        >
                          {fight.scheduledRounds == null ? '—' : `${fight.scheduledRounds}R`}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Blue Corner Fighter */}
                  <Pressable
                    disabled={!blueFighter.id}
                    onPress={() =>
                      router.push({
                        pathname: '/fighter/[id]',
                        params: { id: blueFighter.id },
                      })
                    }
                    style={({ pressed }) => [
                      styles.fighterColumn,
                      { opacity: pressed ? 0.78 : 1 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={formatFighterFullName(blueFighter)}
                  >
                    <View style={styles.avatarWrap}>
                      <FighterAvatar
                        fighter={blueFighter}
                        size={90}
                        corner="blue"
                        variant="portrait"
                      />
                      {blueWon ? (
                        <View
                          style={[
                            styles.winnerCornerBadge,
                            { backgroundColor: colors.blueCorner },
                          ]}
                        >
                          <AppIcon name="check" size={11} color="#FFFFFF" />
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.fighterNameBlock}>
                      <Text
                        style={[
                          styles.firstNameText,
                          { color: colors.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        {blueFighter.firstName}
                      </Text>
                      <Text
                        style={[
                          styles.lastNameText,
                          { color: colors.textPrimary },
                        ]}
                        numberOfLines={2}
                      >
                        {blueFighter.lastName}
                      </Text>
                    </View>

                    <Text
                      style={[
                        typography.caption,
                        typography.tabular,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {formatRecord(blueFighter.record)}
                    </Text>

                    <View style={styles.cornerTagRow}>
                      <View
                        style={[
                          styles.cornerDot,
                          { backgroundColor: colors.blueCorner },
                        ]}
                      />
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.blueCorner },
                        ]}
                      >
                        {t.fight.blueCorner}
                      </Text>
                    </View>
                  </Pressable>
                </View>
              </View>
            </Card>

            {/* Official Result Banner */}
            {fight.result ? (
              <Card noPadding>
                <View style={styles.resultBanner}>
                  <View
                    style={[
                      styles.resultSideBar,
                      {
                        backgroundColor: redWon
                          ? colors.redCorner
                          : blueWon
                            ? colors.blueCorner
                            : colors.textMuted,
                      },
                    ]}
                  />
                  <View style={styles.resultBody}>
                    <View style={styles.resultTopLine}>
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {t.fight.finalResult}
                      </Text>
                      <Text
                        style={[
                          typography.caption,
                          typography.tabular,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {fight.result.round == null ? '—' : `R${fight.result.round}`} · {fight.result.time ?? '—'}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.resultMainLine,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {redWon
                        ? formatFighterFullName(redFighter)
                        : blueWon
                          ? formatFighterFullName(blueFighter)
                          : (fight.result.method ? t.methods[fight.result.method] : fight.result.methodLabel ?? '—')}{' '}
                      · {(fight.result.method ? t.methods[fight.result.method] : fight.result.methodLabel ?? '—')}
                    </Text>

                    <Text
                      style={[
                        typography.caption,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {fight.result.methodDetail[locale]}
                    </Text>
                  </View>
                </View>
              </Card>
            ) : null}

            {fight.status === 'completed' && !rounds?.length ? (
              <View style={styles.section}>
                <SectionHeader title={t.fight.statsTitle} />
                <StateNotice icon="bolt" title={t.events.noPublishedStats} />
              </View>
            ) : null}

            {/* Summary Strip + Comparative Stats + Body Map */}
            {rounds && rounds.length > 0 && activeStats && summaryTotals ? (
              <>
                <View style={styles.section}>
                  <View style={styles.sectionHeaderRow}>
                    <Text
                      style={[
                        typography.sectionTitle,
                        styles.sectionHeaderTitle,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {t.fight.cumulativeSummary}
                    </Text>
                    <Text
                      style={[
                        typography.caption,
                        typography.tabular,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {rounds.length}R
                    </Text>
                  </View>

                  <Card noPadding>
                    <View style={styles.summaryStrip}>
                      <SummaryMetric
                        label={t.fight.sigStrikes}
                        redVal={summaryTotals.red.sigStrikesLanded}
                        blueVal={summaryTotals.blue.sigStrikesLanded}
                        redText={formatValue(summaryTotals.red.sigStrikesLanded)}
                        blueText={formatValue(summaryTotals.blue.sigStrikesLanded)}
                      />
                      <View
                        style={[
                          styles.summaryDivider,
                          { backgroundColor: colors.separator },
                        ]}
                      />
                      <SummaryMetric
                        label={t.fight.takedowns}
                        redVal={summaryTotals.red.takedownsLanded}
                        blueVal={summaryTotals.blue.takedownsLanded}
                        redText={formatValue(summaryTotals.red.takedownsLanded)}
                        blueText={formatValue(summaryTotals.blue.takedownsLanded)}
                      />
                      <View
                        style={[
                          styles.summaryDivider,
                          { backgroundColor: colors.separator },
                        ]}
                      />
                      <SummaryMetric
                        label={t.fight.controlTime}
                        redVal={summaryTotals.red.controlTimeSeconds}
                        blueVal={summaryTotals.blue.controlTimeSeconds}
                        redText={formatClock(
                          summaryTotals.red.controlTimeSeconds
                        )}
                        blueText={formatClock(
                          summaryTotals.blue.controlTimeSeconds
                        )}
                      />
                    </View>
                  </Card>
                </View>

                <View style={styles.section}>
                  <View style={styles.sectionHeaderRow}>
                    <Text
                      style={[
                        typography.sectionTitle,
                        styles.sectionHeaderTitle,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {t.fight.statsTitle}
                    </Text>
                    {scopeLabel ? (
                      <Text
                        style={[
                          typography.caption,
                          typography.tabular,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {scopeLabel}
                      </Text>
                    ) : null}
                  </View>

                  <RoundSelector
                    roundNumbers={rounds.map((round) => round.round)}
                    selectedRound={effectiveRound}
                    onSelect={setSelectedRound}
                  />

                  <Animated.View style={panelAnimatedStyle}>
                    <Card>
                      <View style={styles.statsList}>
                        <StatComparisonBar
                          label={t.fight.sigStrikes}
                          redValue={activeStats.red.sigStrikesLanded}
                          blueValue={activeStats.blue.sigStrikesLanded}
                          redDisplay={formatValue(activeStats.red.sigStrikesLanded)}
                          blueDisplay={formatValue(activeStats.blue.sigStrikesLanded)}
                          redSub={comparison(activeStats.red.sigStrikesLanded, activeStats.red.sigStrikesAttempted, t.fight.ofWord)}
                          blueSub={comparison(activeStats.blue.sigStrikesLanded, activeStats.blue.sigStrikesAttempted, t.fight.ofWord)}
                        />

                        <StatComparisonBar
                          label={t.fight.totalStrikes}
                          redValue={activeStats.red.totalStrikesLanded}
                          blueValue={activeStats.blue.totalStrikesLanded}
                          redDisplay={formatValue(activeStats.red.totalStrikesLanded)}
                          blueDisplay={formatValue(activeStats.blue.totalStrikesLanded)}
                          redSub={comparison(activeStats.red.totalStrikesLanded, activeStats.red.totalStrikesAttempted, t.fight.ofWord)}
                          blueSub={comparison(activeStats.blue.totalStrikesLanded, activeStats.blue.totalStrikesAttempted, t.fight.ofWord)}
                        />

                        <StatComparisonBar
                          label={t.fight.takedowns}
                          redValue={activeStats.red.takedownsLanded}
                          blueValue={activeStats.blue.takedownsLanded}
                          redDisplay={formatValue(activeStats.red.takedownsLanded)}
                          blueDisplay={formatValue(activeStats.blue.takedownsLanded)}
                          redSub={comparison(activeStats.red.takedownsLanded, activeStats.red.takedownsAttempted, t.fight.ofWord)}
                          blueSub={comparison(activeStats.blue.takedownsLanded, activeStats.blue.takedownsAttempted, t.fight.ofWord)}
                        />

                        <StatComparisonBar
                          label={t.fight.knockdowns}
                          redValue={activeStats.red.knockdowns}
                          blueValue={activeStats.blue.knockdowns}
                          redDisplay={formatValue(activeStats.red.knockdowns)}
                          blueDisplay={formatValue(activeStats.blue.knockdowns)}
                        />

                        <StatComparisonBar
                          label={t.fight.subAttempts}
                          redValue={activeStats.red.subAttempts}
                          blueValue={activeStats.blue.subAttempts}
                          redDisplay={formatValue(activeStats.red.subAttempts)}
                          blueDisplay={formatValue(activeStats.blue.subAttempts)}
                        />

                        <StatComparisonBar
                          label={t.fight.controlTime}
                          redValue={activeStats.red.controlTimeSeconds}
                          blueValue={activeStats.blue.controlTimeSeconds}
                          redDisplay={formatClock(
                            activeStats.red.controlTimeSeconds
                          )}
                          blueDisplay={formatClock(
                            activeStats.blue.controlTimeSeconds
                          )}
                        />
                      </View>
                    </Card>
                  </Animated.View>
                </View>

                {/* Body Strike Map */}
                <View style={styles.section}>
                  <View style={styles.sectionHeaderStack}>
                    <Text
                      style={[
                        typography.sectionTitle,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {t.fight.targetBreakdown}
                    </Text>
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {targetScopeLabel}
                    </Text>
                  </View>
                  <Animated.View style={panelAnimatedStyle}>
                    <Card>
                      <StrikeBodyMap
                        redTargets={activeStats.red.sigStrikesTarget}
                        blueTargets={activeStats.blue.sigStrikesTarget}
                        redName={redFighter.lastName}
                        blueName={blueFighter.lastName}
                      />
                    </Card>
                  </Animated.View>
                </View>
              </>
            ) : (
              <Card>
                <StateNotice
                  icon="bolt"
                  title={t.fight.noStatsYet}
                  description={t.fight.noStatsYetDesc}
                />
              </Card>
            )}

            {/* Tale of the Tape */}
            <View style={styles.section}>
              <SectionHeader title={t.fight.taleOfTheTape} />
              <GroupedSection>
                {tapeRows.map((row, idx) => (
                  <View
                    key={row.label}
                    style={[
                      styles.tapeRow,
                      idx < tapeRows.length - 1 && {
                        borderBottomColor: colors.separator,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tapeValueLeft,
                        {
                          color: row.redAdv
                            ? colors.redCorner
                            : colors.textPrimary,
                          fontFamily: row.redAdv
                            ? fontFamilies.sansSemiBold
                            : fontFamilies.sansMedium,
                        },
                      ]}
                      numberOfLines={2}
                    >
                      {row.red}
                    </Text>

                    <Text
                      style={[
                        typography.caption,
                        styles.tapeLabel,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={2}
                    >
                      {row.label}
                    </Text>

                    <Text
                      style={[
                        styles.tapeValueRight,
                        {
                          color: row.blueAdv
                            ? colors.blueCorner
                            : colors.textPrimary,
                          fontFamily: row.blueAdv
                            ? fontFamilies.sansSemiBold
                            : fontFamilies.sansMedium,
                        },
                      ]}
                      numberOfLines={2}
                    >
                      {row.blue}
                    </Text>
                  </View>
                ))}
              </GroupedSection>
            </View>
          </>
        )}
      </ScrollView>
    </>
  );
}

interface SummaryMetricProps {
  label: string;
  redVal: number | null;
  blueVal: number | null;
  redText: string;
  blueText: string;
}

function SummaryMetric({
  label,
  redVal,
  blueVal,
  redText,
  blueText,
}: SummaryMetricProps) {
  const { colors } = useTheme();
  const redLead = redVal !== null && blueVal !== null && redVal > blueVal;
  const blueLead = redVal !== null && blueVal !== null && blueVal > redVal;

  return (
    <View style={styles.summaryItem}>
      <Text
        style={[
          typography.caption,
          { color: colors.textSecondary, textAlign: 'center' },
        ]}
        numberOfLines={2}
      >
        {label}
      </Text>

      <View style={styles.summaryPair}>
        <Text
          style={[
            styles.summaryNum,
            { color: redLead ? colors.redCorner : colors.textPrimary },
          ]}
        >
          {redText}
        </Text>
        <Text style={[typography.micro, { color: colors.textMuted }]}>–</Text>
        <Text
          style={[
            styles.summaryNum,
            { color: blueLead ? colors.blueCorner : colors.textPrimary },
          ]}
        >
          {blueText}
        </Text>
      </View>

      <View style={styles.summaryLeadTrack}>
        <View
          style={[
            styles.summaryLeadHalf,
            {
              backgroundColor: redLead ? colors.redCorner : 'transparent',
            },
          ]}
        />
        <View
          style={[
            styles.summaryLeadHalf,
            {
              backgroundColor: blueLead ? colors.blueCorner : 'transparent',
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
  },
  titleAccentBar: {
    height: 3,
    width: '100%',
  },
  heroInner: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md + 2,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heroMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    flex: 1,
    flexShrink: 1,
  },
  liveStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 1,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  livePillText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11,
    lineHeight: 14,
  },
  matchupStage: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  fighterColumn: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs + 1,
  },
  avatarWrap: {
    position: 'relative',
  },
  winnerCornerBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fighterNameBlock: {
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: 2,
  },
  firstNameText: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 15,
    textAlign: 'center',
  },
  lastNameText: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 17,
    lineHeight: 21,
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  cornerTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  cornerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xl,
    minWidth: 68,
  },
  clockBox: {
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.inner,
    borderWidth: 1,
    gap: 1,
  },
  roundFocusLabel: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 13,
    lineHeight: 15,
    fontVariant: ['tabular-nums'],
  },
  clockFocusText: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 22,
    lineHeight: 25,
    fontVariant: ['tabular-nums'],
  },
  vsCenterWrap: {
    alignItems: 'center',
    gap: 2,
  },
  vsText: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: 1,
  },
  resultBanner: {
    flexDirection: 'row',
    overflow: 'hidden',
  },
  resultSideBar: {
    width: 4,
  },
  resultBody: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    gap: spacing.xs,
  },
  resultTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  resultMainLine: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingVertical: spacing.md,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  summaryPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  summaryNum: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 20,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  summaryLeadTrack: {
    flexDirection: 'row',
    width: 32,
    height: 2,
    gap: 2,
    marginTop: 2,
  },
  summaryLeadHalf: {
    flex: 1,
    borderRadius: 1,
  },
  summaryDivider: {
    width: StyleSheet.hairlineWidth,
    marginVertical: spacing.xs,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  sectionHeaderTitle: {
    flexShrink: 1,
  },
  sectionHeaderStack: {
    gap: 2,
  },
  statsList: {
    gap: spacing.lg,
  },
  tapeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  tapeValueLeft: {
    flex: 1.25,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
  },
  tapeLabel: {
    flex: 0.9,
    textAlign: 'center',
  },
  tapeValueRight: {
    flex: 1.25,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});
