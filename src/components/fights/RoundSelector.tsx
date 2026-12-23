import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@/i18n/I18nContext';
import { useTheme } from '@/theme/ThemeContext';
import { homeColors, homeShape, homeType } from '@/theme/home';
import { typography } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface Props {
  roundNumbers: number[];
  selectedRound: number | 'all';
  activeRound?: number;
  reduced: boolean;
  onSelect: (round: number | 'all') => void;
}

export function RoundSelector({ roundNumbers, selectedRound, activeRound, reduced, onSelect }: Props) {
  const { scheme } = useTheme();
  const { t } = useI18n();
  const ink = homeColors[scheme];
  const items = [
    { key: 'all' as const, label: t.common.total, spoken: t.fight.cumulativeLabel },
    ...roundNumbers.map((round) => ({ key: round, label: String(round), spoken: `${t.home.round} ${round}` })),
  ];

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
      <View style={[styles.track, { borderColor: ink.line }]} accessibilityRole="tablist">
        {items.map(({ key, label, spoken }) => {
          const selected = key === selectedRound;
          const live = key === activeRound;
          return (
            <Pressable key={key} accessibilityRole="tab"
              accessibilityLabel={`${spoken}${live ? `, ${t.common.liveDelayed}` : ''}`}
              accessibilityState={{ selected }}
              onPress={() => {
                if (selected) return;
                haptics.tabSelection();
                onSelect(key);
              }} style={({ pressed }) => [
                styles.target, { opacity: pressed ? reduced ? 0.7 : 0.63 : 1 },
              ]}>
              <View style={[styles.item, key === 'all' && styles.total, {
                backgroundColor: selected ? ink.button : 'transparent',
                borderColor: live && !selected ? ink.red : 'transparent',
              }]}>
                <Text style={[homeType.control, typography.tabular, { color: selected ? ink.buttonText : ink.secondary }]}>{label}</Text>
                {live && selected ? <View style={[styles.live, { backgroundColor: ink.red }]} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1 },
  track: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'center' },
  target: { minWidth: homeShape.touchTarget, minHeight: homeShape.touchTarget, justifyContent: 'center', alignItems: 'center' },
  item: {
    minWidth: 31, minHeight: 30, paddingHorizontal: 6, paddingVertical: 3, alignItems: 'center',
    justifyContent: 'center', borderRadius: 9, borderCurve: 'continuous', borderWidth: 1,
  },
  total: { marginEnd: 5, paddingHorizontal: 10 },
  live: { position: 'absolute', width: 4, height: 4, borderRadius: 2, right: 3, top: 3 },
});
