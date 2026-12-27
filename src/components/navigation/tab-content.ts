/** NativeTabs owns the vertical scroll insets on iOS. */
export const tabContentInsetAdjustment = process.env.EXPO_OS === 'ios' ? 'automatic' : 'never';
// The web tab bar is fixed above the scroll content.
export const tabContentTopSpacing = process.env.EXPO_OS === 'web' ? 76 : 16;

export function useTabContentBottomSpacing(): number {
  return 20;
}
