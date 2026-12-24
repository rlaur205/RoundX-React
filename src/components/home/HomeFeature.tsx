import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/LocalizedText';

import { eventHeadline, eventSeriesTitle, type EventCardData } from '@/components/events/event-title';
import { FightPortraits } from '@/components/fights/FightPortraits';
import { LiveMark, TitleMark } from '@/components/fights/FightMarks';
import { RoundProgress } from '@/components/fights/RoundProgress';
import { ScoreValue } from '@/components/fights/ScoreValue';
import { EditorialAction } from '@/components/ui/Editorial';
import { translateApiLabel } from '@/i18n/api-labels';
import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import type { HomeColors } from '@/theme/home';
import { editorial, fontFamilies, radii, typography } from '@/theme/tokens';
import type { Fight, Fighter } from '@/types/mma';
import { formatClock, formatEventDate, formatEventTime, formatFighterFullName } from '@/utils/formatters';
import { EventCountdown } from './EventCountdown';

export function HomeFeature({ event, fight, red, blue, palette, reduced, onFight, onEvent, divisionLabel, credits, countdownIso, eventLive }: {
  event: EventCardData;
  fight?: Fight;
  red?: Fighter;
  blue?: Fighter;
  palette: HomeColors;
  reduced: boolean;
  countdownIso?: string | null;
  eventLive?: boolean;
  divisionLabel?: string | null;
  credits?: React.ReactNode;
  onFight: () => void;
  onEvent: () => void;
}) {
  const { colors } = useTheme();
  const { formatLocale, t } = useI18n();
  const live = fight?.status === 'live' || !!eventLive;
  const division = divisionLabel ?? (fight?.division ? t.divisions[fight.division] : translateApiLabel(fight?.weightClass, t));
  const venue = [event.venue, event.city].filter(Boolean).join(' · ');
  const date = event.dateIso && formatEventDate(event.dateIso, formatLocale, event.eventTimeZone);
  const time = countdownIso !== null && event.dateIso && formatEventTime(event.dateIso, formatLocale, event.eventTimeZone);
  const status = event.status === 'upcoming' ? t.home.nextEvent
    : event.status === 'completed' ? t.common.final : event.status === 'cancelled' ? t.common.cancelled : null;
  const matchup = red && blue ? (
    <>
      <FightPortraits red={red} blue={blue} size="cover" />
      <View style={styles.matchup}>
        {([{ fighter: red, color: colors.redCorner }, { fighter: blue, color: colors.blueCorner }]).map(({ fighter, color }, index) => (
          <View key={index} style={styles.nameColumn}>
            <View style={[styles.corner, { backgroundColor: color }]} />
            {fighter.firstName ? <Text style={[editorial.label, { color: colors.textSecondary }]}>{fighter.firstName}</Text> : null}
            <Text style={[editorial.headline, styles.surname, { color: colors.textPrimary }]}>{fighter.lastName || fighter.name}</Text>
          </View>
        ))}
      </View>
    </>
  ) : null;

  return (
    <View style={[styles.cover, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.kicker}>
        <View style={styles.promotion}>
          <Text style={[typography.fighterName, { color: colors.textPrimary }]}>{eventSeriesTitle(event)}</Text>
          {division ? <Text style={[typography.caption, { color: colors.textSecondary }]}>{division}</Text> : null}
        </View>
        {live ? <LiveMark ink={colors.redCorner} accent={colors.redCorner} /> :
          status ? <Text style={[typography.caption, styles.status, { backgroundColor: colors.accentSubtle, color: colors.accent }]}>{status}</Text> : null}
        {fight?.isTitleFight ? <TitleMark color={colors.gold} /> : null}
      </View>
      {red && blue ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${formatFighterFullName(red)} ${t.common.vs} ${formatFighterFullName(blue)}`}
          accessibilityHint={live ? t.common.viewCard : t.home.viewFight} onPress={live ? onEvent : onFight}
          style={({ pressed }) => [styles.artwork, pressed && styles.pressed]}>
          {matchup}
        </Pressable>
      ) : (
        <>
          {red || blue ? <FightPortraits red={red} blue={blue} size="cover" /> : null}
          <Text accessibilityRole="header" style={[editorial.headline, { color: colors.textPrimary }]}>
            {eventHeadline(event) || event.shortName || event.name}
          </Text>
        </>
      )}
      <View style={[styles.details, countdownIso && styles.rafDetails, { borderColor: colors.separator }]}>
        <View style={styles.detailCopy}>
          <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
            {[date, time].filter(Boolean).join(' · ') || t.common.timeUnknown}
          </Text>
          {venue ? <Text style={[typography.caption, { color: colors.textMuted }]}>{venue}</Text> : null}
        </View>
        {live && fight && !eventLive ? (
          <View style={styles.clock}>
            <ScoreValue value={formatClock(fight.clockSecondsRemaining, formatLocale)} style={[editorial.number, { color: colors.textPrimary }]} reduced={reduced} />
            <RoundProgress current={fight.currentRound} total={fight.scheduledRounds}
              ink={colors.textSecondary} accent={colors.redCorner} reduced={reduced} />
          </View>
        ) : event.status === 'upcoming' ? <EventCountdown dateIso={countdownIso === undefined ? event.dateIso : countdownIso} palette={palette} reduced={reduced} prominent /> : null}
      </View>
      {credits}
      <EditorialAction primary label={live ? t.home.viewFight : t.common.viewCard} onPress={live ? onFight : onEvent} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { gap: 10, padding: 11, borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.lg, borderCurve: 'continuous' },
  kicker: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, justifyContent: 'space-between', paddingHorizontal: 3 },
  status: { borderRadius: radii.pill, overflow: 'hidden', paddingVertical: 5, paddingHorizontal: 9 },
  promotion: { flexGrow: 1, flexShrink: 1, gap: 2 },
  artwork: { gap: 10 },
  pressed: { opacity: 0.8 },
  matchup: { flexDirection: 'row', gap: 10, alignItems: 'stretch', paddingHorizontal: 3 },
  nameColumn: { flex: 1, minWidth: 0, gap: 3, paddingTop: 2 },
  corner: { height: 2, width: 19, borderRadius: 1 },
  surname: { fontFamily: fontFamilies.displayBold, fontSize: 30, lineHeight: 31, letterSpacing: -0.2 },
  details: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 9, paddingHorizontal: 3, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 7 },
  rafDetails: { flexDirection: 'column', flexWrap: 'nowrap', alignItems: 'stretch' },
  detailCopy: { flexGrow: 1, flexShrink: 1, gap: 2 },
  clock: { alignItems: 'flex-end' },
});
