import { memo, useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { CornerComparison } from '@/components/fights/CornerComparison';
import { LiveMark, TitleMark } from '@/components/fights/FightMarks';
import { RoundProgress } from '@/components/fights/RoundProgress';
import { ScoreValue } from '@/components/fights/ScoreValue';
import { FightPortraits, useFightPortraits } from '@/components/fights/FightPortraits';
import { AppIcon } from '@/components/ui/AppIcon';
import { useI18n } from '@/i18n/I18nContext';
import { fontFamilies, typography } from '@/theme/tokens';
import { homeShape, homeType, type HomeColors } from '@/theme/home';
import type { Fight, Fighter, MmaEvent } from '@/types/mma';
import { formatClock, formatEventTime, formatFighterFullName, formatPct, formatValue, sumRoundStats } from '@/utils/formatters';
import { EventCountdown } from './EventCountdown';
import { HomePressable } from './HomePressable';
import { eventDateParts } from './event-date';

interface Props {
  event: MmaEvent;
  fight?: Fight;
  red?: Fighter;
  blue?: Fighter;
  palette: HomeColors;
  reduced: boolean;
  scroll?: SharedValue<number>;
  onFight: () => void;
  onEvent: () => void;
}

export const HomeFeature = memo(function HomeFeature({ event, fight, red, blue, palette, reduced, scroll, onFight, onEvent }: Props) {
  const { t, locale } = useI18n();
  const { width, height, fontScale } = useWindowDimensions();
  const live = fight?.status === 'live';
  const scheduled = !live && event.status === 'upcoming';
  const { photos, onPhotoError } = useFightPortraits(red, blue);
  const division = fight?.division ? t.divisions[fight.division] : fight?.weightClass;
  const status = live ? t.common.liveDelayed
    : scheduled ? t.home.nextEvent
      : event.status === 'completed' ? t.common.final
        : event.status === 'cancelled' ? t.common.cancelled
          : event.status === 'live' ? t.events.liveSpotlight : t.home.featuredEvent;
  const date = eventDateParts(event.dateIso, locale);
  const venue = [event.venue, event.city].filter(Boolean).join(' · ');
  const stacked = width / fontScale < 295;
  const portraitHeight = Math.min(homeShape.portraitHeight, height * 0.28);
  const localTime = date ? formatEventTime(event.dateIso, locale) : null;
  const artwork = photos ? (
    <FightPortraits photos={photos} height={portraitHeight} scroll={reduced ? undefined : scroll}
      onPhotoError={onPhotoError} squareBottom>
      {live ? (
        <LiveMark ink="#fdfcf9" accent="#ff6572" style={styles.photoStatus} />
      ) : (
        <View style={styles.photoStatus}><Text style={[homeType.meta, styles.photoStatusText]}>{status}</Text></View>
      )}
    </FightPortraits>
  ) : null;
  const posterLabel = red && blue ? `${formatFighterFullName(red)}, ${formatFighterFullName(blue)}. ${status}` : status;

  return (
    <View>
      {artwork ? (
        <View style={styles.poster}>
          <Pressable accessibilityRole="button" accessibilityLabel={posterLabel}
            accessibilityHint={live ? t.home.viewFight : t.common.viewCard}
            onPress={live ? onFight : onEvent}
            style={({ pressed }) => pressed && styles.posterPressed}>
            {artwork}
          </Pressable>
        </View>
      ) : null}
      <View style={[styles.panel, photos && styles.overlap, {
        backgroundColor: palette.panel, borderColor: palette.line,
        boxShadow: Platform.OS === 'ios' && photos ? `0 3px 10px ${palette.shadow}` : undefined,
      }]}>
        <View style={styles.meta}>
          <Text style={[styles.code, homeType.meta, { color: palette.text }]}>{event.shortName}</Text>
          {division ? <Text style={[homeType.meta, { color: palette.secondary }]}>·  {division}</Text> : null}
          <View style={styles.metaStatus}>
            {fight?.isTitleFight ? <TitleMark color={palette.gold} /> : null}
            {!photos && live ? <LiveMark ink={palette.secondary} accent={palette.red} /> : null}
            {!photos && !live ? <Text style={[homeType.meta, { color: palette.secondary }]}>{status}</Text> : null}
          </View>
        </View>
        <View style={[styles.bout, stacked && styles.boutStacked]}>
          {red && blue ? (
            <View style={styles.names}>
              <FighterName fighter={red} ink={palette.text} accent={palette.red} />
              <FighterName fighter={blue} ink={palette.text} accent={palette.blue} />
            </View>
          ) : <Text accessibilityRole="header" style={[homeType.name, styles.names, { color: palette.text }]}>{event.name.replace(/\s+vs\.?\s+/gi, ' · ')}</Text>}
          {live || scheduled && date ? (
            <View style={[styles.side, { borderColor: palette.line }, stacked && styles.sideStacked]}>
              {live ? (
                <ScoreValue value={formatClock(fight.clockSecondsRemaining)} reduced={reduced}
                  style={[homeType.mainClock, { color: palette.text }]} />
              ) : (
                <Text style={[homeType.date, typography.tabular, { color: palette.text }]}>
                  {date && `${date.day} ${date.month}`}
                </Text>
              )}
              {live ? (
                <RoundProgress current={fight.currentRound} total={fight.scheduledRounds}
                  ink={palette.secondary} accent={palette.red} reduced={reduced} />
              ) : <EventCountdown dateIso={event.dateIso} palette={palette} reduced={reduced} />}
            </View>
          ) : null}
        </View>
        {live ? <StrikeSummary fight={fight} palette={palette} reduced={reduced} stacked={stacked} /> :
          venue || scheduled && localTime ? (
            <View style={[styles.venue, { borderColor: palette.line }]}>
              {venue ? <AppIcon name="location" size={15} color={palette.secondary} /> : null}
              <Text style={[homeType.meta, { flex: 1, color: palette.secondary }]}>{venue}</Text>
              {scheduled && localTime ? (
                <Text accessibilityLabel={`${localTime} · ${t.common.localTime}`}
                  style={[homeType.small, typography.tabular, { color: palette.secondary }]}>{localTime}</Text>
              ) : null}
            </View>
          ) : null}
        <View style={styles.actions}>
          <HomePressable reduced={reduced} onPress={live ? onFight : onEvent} contentStyle={styles.action}>
            <Text style={[homeType.control, { color: palette.text }]}>{live ? t.home.viewFight : t.common.viewCard}</Text>
            <View style={[styles.actionIcon, { backgroundColor: palette.button }]}>
              <AppIcon name="arrowUpRight" size={17} color={palette.buttonText} />
            </View>
          </HomePressable>
          {live ? (
            <HomePressable reduced={reduced} onPress={onEvent} contentStyle={styles.cardAction} accessibilityLabel={t.common.viewCard}>
              <View style={[styles.cardIcon, { borderColor: palette.line }]}>
                <AppIcon name="events" size={18} color={palette.secondary} />
              </View>
            </HomePressable>
          ) : null}
        </View>
      </View>
    </View>
  );
});

function FighterName({ fighter, ink, accent }: { fighter: Fighter; ink: string; accent: string }) {
  return (
    <View style={styles.nameRow}>
      <View style={[styles.corner, { backgroundColor: accent }]} />
      <Text style={[homeType.name, styles.name, { color: ink }]}>{formatFighterFullName(fighter)}</Text>
    </View>
  );
}

const StrikeSummary = memo(function StrikeSummary({ fight, palette, reduced, stacked }: {
  fight: Fight; palette: HomeColors; reduced: boolean; stacked: boolean;
}) {
  const { t } = useI18n();
  const totals = useMemo(() => sumRoundStats(fight.roundStats), [fight.roundStats]);
  const red = totals.red.sigStrikesLanded;
  const blue = totals.blue.sigStrikesLanded;
  const redPct = formatPct(red, totals.red.sigStrikesAttempted);
  const bluePct = formatPct(blue, totals.blue.sigStrikesAttempted);
  if (red == null && blue == null) return null;
  const metric = t.fight.sigStrikes;

  return (
    <View accessible accessibilityLabel={`${metric}. ${t.fight.redCorner} ${formatValue(red)}${redPct === null ? '' : `, ${redPct}%`}. ${t.fight.blueCorner} ${formatValue(blue)}${bluePct === null ? '' : `, ${bluePct}%`}`}
      style={[styles.stats, { borderColor: palette.line }]}>
      {stacked ? <Text style={[homeType.meta, styles.metric, { color: palette.secondary }]}>{metric}</Text> : null}
      <View style={styles.statLine}>
        <StatValue value={red} accuracy={redPct} color={palette.red} muted={palette.secondary} reduced={reduced} />
        {!stacked ? <Text style={[homeType.meta, styles.metric, { color: palette.secondary }]}>{metric}</Text> : null}
        <StatValue value={blue} accuracy={bluePct} color={palette.blue} muted={palette.secondary} reduced={reduced} blue />
      </View>
      <CornerComparison red={red} blue={blue} redInk={palette.red} blueInk={palette.blue}
        track={palette.line} compact reduced={reduced} />
    </View>
  );
});

function StatValue({ value, accuracy, color, muted, reduced, blue }: {
  value: number | null; accuracy: number | null; color: string; muted: string; reduced: boolean; blue?: boolean;
}) {
  return (
    <View style={[styles.statValue, blue && styles.statBlue]}>
      <ScoreValue value={formatValue(value)} reduced={reduced} style={[styles.number, { color }]} />
      {accuracy != null ? (
        <ScoreValue value={`${accuracy} %`} reduced={reduced} style={[homeType.small, { color: muted }]} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  poster: { marginHorizontal: homeShape.portraitInset },
  posterPressed: { opacity: 0.83 },
  photoStatus: {
    position: 'absolute', bottom: 29, left: 15, maxWidth: '85%', flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(20,20,22,0.78)', borderRadius: 20, borderColor: 'rgba(255,255,255,0.19)',
    borderWidth: StyleSheet.hairlineWidth, minHeight: 31, paddingHorizontal: 11, paddingVertical: 5,
  },
  photoStatusText: { flexShrink: 1, color: '#fdfcf9' },
  panel: {
    marginHorizontal: homeShape.panelInset, paddingTop: 14, paddingHorizontal: 16, paddingBottom: 7,
    borderWidth: 1, borderRadius: homeShape.panelRadius, borderCurve: 'continuous',
  },
  overlap: { marginTop: -homeShape.panelOverlap },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  code: { fontFamily: fontFamilies.sansBold, letterSpacing: 0.32 },
  metaStatus: { marginStart: 'auto', flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  bout: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  boutStacked: { alignItems: 'stretch', flexDirection: 'column' },
  names: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  name: { flexShrink: 1 },
  corner: { width: 3, height: 12, borderRadius: 2 },
  side: { minWidth: 89, maxWidth: '41%', alignItems: 'flex-end', paddingStart: 10, borderStartWidth: StyleSheet.hairlineWidth },
  sideStacked: { minWidth: 0, maxWidth: '100%', alignItems: 'flex-start', borderStartWidth: 0, paddingStart: 0 },
  venue: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 11, paddingTop: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
  actions: { marginTop: 3, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 8 },
  action: { minHeight: homeShape.touchTarget, flexDirection: 'row', alignItems: 'center', gap: 7 },
  actionIcon: { width: 32, height: 32, borderRadius: 16, marginStart: 3, alignItems: 'center', justifyContent: 'center' },
  cardAction: { width: homeShape.touchTarget, minHeight: homeShape.touchTarget, alignItems: 'flex-end', justifyContent: 'center' },
  cardIcon: { width: 31, height: 31, borderWidth: 1, borderRadius: 10, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  stats: { marginTop: 10, paddingTop: 7, borderTopWidth: StyleSheet.hairlineWidth, gap: 4 },
  statLine: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 6 },
  statValue: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 4, minWidth: 53, flexShrink: 1 },
  statBlue: { flexDirection: 'row-reverse' },
  number: { fontFamily: fontFamilies.sansBold, fontSize: 17, lineHeight: 21 },
  metric: { textAlign: 'center', flexShrink: 1 },
});
