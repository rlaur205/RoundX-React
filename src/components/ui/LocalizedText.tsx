import { StyleSheet, Text as NativeText, type TextProps } from 'react-native';

import { useI18n } from '@/i18n/I18nContext';
import { fontFamilies } from '@/theme/tokens';

// The brand typefaces do not cover these scripts. Use native fonts with
// script coverage for just the text that needs them, including language autonyms.
const needsSystemFont = /[\p{Script=Arabic}\p{Script=Cyrillic}\p{Script=Devanagari}\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u;

export function Text({ children, style, ...props }: TextProps) {
  const { direction } = useI18n();
  const directionStyle = direction === 'rtl' ? rtlText : undefined;
  const fallback = Array.isArray(children)
    ? children.some((child) => typeof child === 'string' && needsSystemFont.test(child))
    : typeof children === 'string' && needsSystemFont.test(children);
  if (!fallback) return <NativeText {...props} style={[directionStyle, style]}>{children}</NativeText>;

  const family = StyleSheet.flatten(style)?.fontFamily;
  const fontWeight = family === fontFamilies.sansBold || family === fontFamilies.displayBold || family === fontFamilies.displayHeavy
    ? '700' : family === fontFamilies.sansSemiBold || family === fontFamilies.displaySemiBold ? '600' : undefined;
  return (
    <NativeText {...props} style={[directionStyle, style, { fontFamily: undefined, fontWeight, letterSpacing: 0 }]}>
      {children}
    </NativeText>
  );
}

const rtlText = { writingDirection: 'rtl', textAlign: 'left' } as const;
