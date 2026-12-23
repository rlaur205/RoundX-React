import { StyleSheet, Text as NativeText, type TextProps, type TextStyle } from 'react-native';

import { useI18n } from '@/i18n/I18nContext';
import { fontFamilies } from '@/theme/tokens';

// The brand typefaces do not cover these scripts. Use native fonts with
// script coverage for just the text that needs them, including language autonyms.
const needsSystemFont = /[\p{Script=Arabic}\p{Script=Cyrillic}\p{Script=Devanagari}\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u;

export function Text({ children, style, ...props }: TextProps) {
  const { formatLocale } = useI18n();
  const localizedStyle = useLocalizedTextStyle(children, style);
  return <NativeText accessibilityLanguage={formatLocale} {...props} style={localizedStyle}>{children}</NativeText>;
}

export function useLocalizedTextStyle(children: TextProps['children'], style: TextProps['style']): TextProps['style'] {
  const { direction } = useI18n();
  const fallback = Array.isArray(children)
    ? children.some((child) => typeof child === 'string' && needsSystemFont.test(child))
    : typeof children === 'string' && needsSystemFont.test(children);
  if (!fallback && direction !== 'rtl') return style;

  const { fontFamily: family, textAlign } = StyleSheet.flatten(style) ?? {};
  const rtl: TextStyle | undefined = direction === 'rtl' ? {
    writingDirection: 'rtl',
    textAlign: textAlign === 'right' ? 'left' : textAlign === 'left' || !textAlign ? 'right' : textAlign,
  } : undefined;
  const fontWeight = family === fontFamilies.sansBold || family === fontFamilies.displayBold || family === fontFamilies.displayHeavy
    ? '700' : family === fontFamilies.sansSemiBold || family === fontFamilies.displaySemiBold ? '600' : undefined;
  return [style, rtl, fallback && { fontFamily: undefined, fontWeight, letterSpacing: 0 }];
}
