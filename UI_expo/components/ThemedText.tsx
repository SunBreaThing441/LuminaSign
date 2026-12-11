import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/useThemeContext';
import { FontFamilies, Typography } from '@/constants/theme';

export type TextVariant = 'display' | 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'caption' | 'small';
export type TextWeight = 'regular' | 'medium' | 'semibold' | 'bold';

interface ThemedTextProps extends TextProps {
  variant?: TextVariant;
  weight?: TextWeight;
  color?: 'primary' | 'secondary' | 'tint' | 'inclusion' | 'warning' | 'alert' | 'error' | 'success' | 'inverse' | (string & {});
}

const semanticColorMap = {
  primary: 'text',
  secondary: 'textSecondary',
  tint: 'tint',
  inclusion: 'inclusion',
  warning: 'warning',
  alert: 'alert',
  error: 'error',
  success: 'success',
  inverse: 'textInverse',
} as const;

const variantMetrics: Record<TextVariant, { fontSize: number; lineHeight: number; letterSpacing?: number }> = {
  display: {
    fontSize: Typography.size.display,
    lineHeight: Typography.lineHeight.display,
    letterSpacing: -0.8,
  },
  h1: {
    fontSize: Typography.size.xxxl,
    lineHeight: Typography.lineHeight.xxxl,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: Typography.size.xxl,
    lineHeight: Typography.lineHeight.xxl,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: Typography.size.xl,
    lineHeight: Typography.lineHeight.xl,
  },
  h4: {
    fontSize: Typography.size.lg,
    lineHeight: Typography.lineHeight.lg,
  },
  body: {
    fontSize: Typography.size.md,
    lineHeight: Typography.lineHeight.md,
  },
  caption: {
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
  },
  small: {
    fontSize: Typography.size.xs,
    lineHeight: Typography.lineHeight.xs,
  },
};

export default function ThemedText({
  variant = 'body',
  weight = 'regular',
  color = 'primary',
  style,
  ...props
}: ThemedTextProps) {
  const { colors, fontScaleFactor } = useTheme();

  const fontFamily = FontFamilies[weight];
  const colorKey = semanticColorMap[color as keyof typeof semanticColorMap];
  const resolvedColor = colorKey ? colors[colorKey] : color;
  const metrics = variantMetrics[variant];

  return (
    <Text
      style={[
        styles.baseText,
        {
          fontFamily,
          color: resolvedColor,
          fontSize: Math.round(metrics.fontSize * fontScaleFactor),
          lineHeight: Math.round(metrics.lineHeight * fontScaleFactor),
          letterSpacing: metrics.letterSpacing,
        },
        style,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  baseText: {
    includeFontPadding: false,
  },
});
