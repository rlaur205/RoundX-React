import { useEffect, useRef } from 'react';
import { type StyleProp, type TextStyle } from 'react-native';
import { Text, useLocalizedTextStyle } from '@/components/ui/LocalizedText';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { homeMotion } from '@/theme/home';
import { typography } from '@/theme/tokens';

interface Props {
  value: string;
  style?: StyleProp<TextStyle>;
}

export function ScoreValue({ value, reduced, style }: Props & { reduced: boolean }) {
  return reduced
    ? <Text style={[typography.tabular, style]}>{value}</Text>
    : <ChangingValue value={value} style={style} />;
}

function ChangingValue({ value, style }: Props) {
  const previous = useRef(value);
  const opacity = useSharedValue(1);
  const localizedStyle = useLocalizedTextStyle(value, [typography.tabular, style]);
  useEffect(() => {
    if (previous.current !== value) {
      opacity.set(0.64);
      opacity.set(withTiming(1, homeMotion.release));
    }
    previous.current = value;
  }, [opacity, value]);
  const motion = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return <Animated.Text style={[localizedStyle, motion]}>{value}</Animated.Text>;
}
