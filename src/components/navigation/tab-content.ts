/** NativeTabs owns the vertical scroll insets on iOS. */
export const tabContentInsetAdjustment = process.env.EXPO_OS === 'ios' ? 'automatic' : 'never';

export function useTabContentBottomSpacing(): number {
  return 20;
}
