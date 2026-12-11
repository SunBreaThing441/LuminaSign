import React from 'react';
import { View, ViewProps } from 'react-native';
import { useTheme } from '@/hooks/useThemeContext';
import { Spacing } from '@/constants/theme';

interface ThemedViewProps extends ViewProps {
  variant?: 'primary' | 'card' | 'secondary' | 'transparent' | 'mist' | 'mint';
  padding?: keyof typeof Spacing | 'none';
}

export default function ThemedView({
  variant = 'primary',
  padding = 'none',
  style,
  ...props
}: ThemedViewProps) {
  const { colors } = useTheme();

  const backgroundColor = (() => {
    switch (variant) {
      case 'card':
        return colors.surface;
      case 'secondary':
        return colors.surfaceMuted;
      case 'mist':
        return colors.primarySoft;
      case 'mint':
        return colors.inclusionSoft;
      case 'transparent':
        return 'transparent';
      case 'primary':
      default:
        return colors.canvas;
    }
  })();

  return (
    <View
      style={[
        {
          backgroundColor,
          padding: padding === 'none' ? 0 : Spacing[padding],
        },
        style,
      ]}
      {...props}
    />
  );
}
