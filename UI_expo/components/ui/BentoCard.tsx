import React from 'react';
import { View, ViewProps, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/useThemeContext';
import { Radii, Spacing, getElevationStyle, getGlassStyle } from '@/constants/theme';

interface BentoCardProps extends ViewProps {
  variant?: 'elevated' | 'glass' | 'muted' | 'accent';
  padding?: keyof typeof Spacing | 'none';
  elevation?: 'none' | 'subtle' | 'card' | 'floating';
}

export default function BentoCard({
  variant = 'elevated',
  padding = 'md',
  elevation = 'card',
  style,
  children,
  ...props
}: BentoCardProps) {
  const { colors } = useTheme();

  const surfaceStyle = (() => {
    switch (variant) {
      case 'glass':
        return getGlassStyle(colors);
      case 'muted':
        return {
          backgroundColor: colors.surfaceMuted,
          borderWidth: 1,
          borderColor: colors.border,
        };
      case 'accent':
        return {
          backgroundColor: colors.primarySoft,
          borderWidth: 1,
          borderColor: colors.border,
        };
      case 'elevated':
      default:
        return {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        };
    }
  })();

  return (
    <View
      style={[
        styles.base,
        surfaceStyle,
        getElevationStyle(elevation),
        { padding: padding === 'none' ? 0 : Spacing[padding] },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
});
