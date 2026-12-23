import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { homeColors, homeType } from '@/theme/home';
import { fontFamilies, typography } from '@/theme/tokens';
import type { Fight, Fighter } from '@/types/mma';
import { formatClock, formatFighterFullName, formatRecord } from '@/utils/formatters';
import { LiveMark, TitleMark, WinnerMark } from './FightMarks';
import { RoundProgress } from './RoundProgress';
import { ScoreValue } from './ScoreValue';

export function BroadcastMatchup({ fight, red, blue, reduced, compact, onOpenFighter }: {
  fight: Fight;
  red: Fighter;
  blue: Fighter;
  reduced: boolean;
  compact: boolean;
  onOpenFighter?: (id: string) => void;
}) {
  const { scheme } = useTheme();
  const ink = homeColors[scheme];
  const { t } = useI18n();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 295;
  const live = fight.status === 'live';
  const showScore = live || fight.status === 'upcoming' && fight.scheduledRounds != null;
  const division = fight.division ? t.divisions[fight.division] : fight.weightClass;
  const status = {
    live: null, upcoming: t.common.upcoming, completed: t.common.final,
    cancelled: t.common.cancelled, unknown: null,
  }[fight.status];

  return (
    <View style={[styles.container, compact && styles.compact, compact && { backgroundColor: ink.panel, borderColor: ink.line }]}>
      <View style={styles.meta}>
        {division ? <Text style={[homeType.meta, { color: ink.secondary }]}>{division}</Text> : null}
        {fight.isTitleFight ? <TitleMark color={ink.gold} /> : null}
        {live || !status ? null : <Text style={[homeType.meta, styles.status, { color: ink.secondary }]}>{status}</Text>}
        {live ? <LiveMark ink={ink.secondary} accent={ink.red} style={styles.status} /> : null}
      </View>
      <View style={[styles.matchup, stacked && styles.stacked]}>
        <CornerName fighter={red} corner={t.fight.redCorner} won={fight.result?.winnerCorner === 'red'}
          accent={ink.red} text={ink.text} secondary={ink.secondary} winInk={ink.winInk} onOpen={onOpenFighter} />
        {showScore ? (
          <View style={styles.score}>
            {live ? <ScoreValue value={formatClock(fight.clockSecondsRemaining)} style={[homeType.mainClock, { color: ink.text }]} reduced={reduced} /> : null}
            <RoundProgress current={live ? fight.currentRound : null} total={fight.scheduledRounds}
              ink={ink.secondary} accent={ink.red} reduced={reduced} />
          </View>
        ) : <View style={[styles.separator, { backgroundColor: ink.line }]} />}
        <CornerName fighter={blue} corner={t.fight.blueCorner} won={fight.result?.winnerCorner === 'blue'}
          accent={ink.blue} text={ink.text} secondary={ink.secondary} winInk={ink.winInk} end={!stacked} onOpen={onOpenFighter} />
      </View>
    </View>
  );
}

function CornerName({ fighter, corner, won, accent, text, secondary, winInk, end, onOpen }: {
  fighter: Fighter; corner: string; won: boolean; accent: string; text: string; secondary: string; winInk: string; end?: boolean; onOpen?: (id: string) => void;
}) {
  const { t } = useI18n();
  const name = formatFighterFullName(fighter);
  const record = formatRecord(fighter.record);
  const label = `${name}, ${corner}, ${t.fight.record} ${record}${won ? `, ${t.fight.winner}` : ''}`;
  const content = (
    <>
      <Text style={[homeType.row, styles.name, { color: text }, end && styles.right]}>{name}</Text>
      <View style={[styles.rec, end && styles.recEnd]}>
        {won ? <WinnerMark color={accent} ink={winInk} /> : <View style={[styles.cornerDot, { backgroundColor: accent }]} />}
        <Text style={[homeType.small, typography.tabular, { color: secondary }]}>{record}</Text>
      </View>
    </>
  );
  if (onOpen) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => onOpen(fighter.id)}
        style={({ pressed }) => [styles.corner, styles.touch, end && styles.end, pressed && styles.pressed]}>
        {content}
      </Pressable>
    );
  }
  return <View accessible accessibilityLabel={label} style={[styles.corner, end && styles.end]}>{content}</View>;
}

const styles = StyleSheet.create({
  container: { gap: 9 },
  compact: { paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderRadius: 16, borderCurve: 'continuous' },
  touch: { minHeight: 48, justifyContent: 'center' },
  pressed: { opacity: 0.65 },
  separator: { width: StyleSheet.hairlineWidth, height: 28 },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  status: { marginStart: 'auto' },
  matchup: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingBottom: 3 },
  stacked: { flexWrap: 'wrap' },
  corner: { flex: 1, minWidth: 0, gap: 4 },
  name: { fontSize: 14, lineHeight: 19, fontFamily: fontFamilies.sansBold },
  end: { alignItems: 'flex-end' },
  right: { textAlign: 'right' },
  score: { alignItems: 'center', justifyContent: 'center' },
  rec: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  recEnd: { flexDirection: 'row-reverse' },
  cornerDot: { width: 5, height: 5, borderRadius: 3 },
});
