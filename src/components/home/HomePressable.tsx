import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, type CSSStyle } from 'react-native-reanimated';

import { homeMotion } from '@/theme/home';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  highlight?: string;
  reduced: boolean;
};

const transition: CSSStyle<ViewStyle> = {
  transitionProperty: ['transform', 'opacity'],
  transitionDuration: homeMotion.press.duration,
  transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
};

export function HomePressable({ children, style, contentStyle, highlight, reduced, ...props }: Props) {
  return (
    <Pressable accessibilityRole="button" pressRetentionOffset={16} style={style} {...props}>
      {({ pressed }) => (
        highlight || reduced ? (
          <View style={[contentStyle, pressed && (highlight ? { backgroundColor: highlight, borderRadius: 9 } : styles.dimmed)]}>
            {children}
          </View>
        ) : (
          <Animated.View style={[contentStyle, transition, pressed ? styles.pressed : styles.rest]}>
            {children}
          </Animated.View>
        )
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.82 },
  dimmed: { opacity: 0.72 },
  rest: { transform: [{ scale: 1 }], opacity: 1 },
});
