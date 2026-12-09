import { SegmentedControl } from '@expo/ui/community/segmented-control';
import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeContext';
import { haptics } from '@/utils/haptics';

interface NativeSegmentedProps {
  values: string[];
  selectedIndex: number;
  onChangeIndex: (index: number) => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function NativeSegmented({
  values,
  selectedIndex,
  onChangeIndex,
  style,
  accessibilityLabel,
}: NativeSegmentedProps) {
  const { scheme, colors } = useTheme();

  return (
    <SegmentedControl
      values={values}
      selectedIndex={selectedIndex}
      appearance={scheme}
      tintColor={colors.surfaceElevated}
      accessibilityLabel={accessibilityLabel}
      style={style}
      onChange={(event) => {
        const idx = event.nativeEvent.selectedSegmentIndex;
        if (idx !== selectedIndex) {
          haptics.selection();
          onChangeIndex(idx);
        }
      }}
    />
  );
}
