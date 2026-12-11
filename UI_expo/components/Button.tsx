import React from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacityProps,
  View,
  Platform,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useThemeContext';
import { Radii, Spacing } from '@/constants/theme';
import ThemedText from './ThemedText';

export interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'inclusion' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function Button({
  title,
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  style,
  onPressIn,
  onPressOut,
  ...props
}: ButtonProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const handlePressIn = (e: any) => {
    scale.value = withSpring(0.97, { damping: 16, stiffness: 260 });
    onPressIn?.(e);
  };

  const handlePressOut = (e: any) => {
    scale.value = withSpring(1, { damping: 16, stiffness: 260 });
    onPressOut?.(e);
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const paletteStyle = (() => {
    switch (variant) {
      case 'inclusion':
        return {
          backgroundColor: colors.inclusion,
          textColor: '#FFFFFF',
          borderColor: 'transparent',
          borderWidth: 0,
        };
      case 'secondary':
        return {
          backgroundColor: colors.surfaceMuted,
          textColor: colors.text,
          borderColor: colors.border,
          borderWidth: 1,
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          textColor: colors.primaryDeep,
          borderColor: colors.primary,
          borderWidth: 1.5,
        };
      case 'danger':
        return {
          backgroundColor: colors.alert,
          textColor: '#FFFFFF',
          borderColor: 'transparent',
          borderWidth: 0,
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          textColor: colors.primary,
          borderColor: 'transparent',
          borderWidth: 0,
        };
      case 'primary':
      default:
        return {
          backgroundColor: colors.primary,
          textColor: '#FFFFFF',
          borderColor: 'transparent',
          borderWidth: 0,
        };
    }
  })();

  const sizeStyles = {
    height: size === 'small' ? 36 : size === 'medium' ? 44 : 52,
    paddingHorizontal: size === 'small' ? Spacing.sm : size === 'medium' ? Spacing.md : Spacing.lg,
    borderRadius: size === 'small' ? Radii.sm : Radii.md,
  };

  const textSize = size === 'small' ? 'caption' : size === 'medium' ? 'body' : 'h4';
  const isDisabled = loading || disabled;

  return (
    <AnimatedTouchable
      style={[
        styles.button,
        {
          backgroundColor: paletteStyle.backgroundColor,
          borderColor: paletteStyle.borderColor,
          borderWidth: paletteStyle.borderWidth,
          height: sizeStyles.height,
          paddingHorizontal: sizeStyles.paddingHorizontal,
          borderRadius: sizeStyles.borderRadius,
          opacity: isDisabled ? 0.65 : 1,
        },
        animatedStyle,
        style,
      ]}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={0.85}
      disabled={isDisabled}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={paletteStyle.textColor} size="small" />
      ) : (
        <View style={styles.contentContainer}>
          {icon && iconPosition === 'left' && <View style={styles.iconLeft}>{icon}</View>}
          <ThemedText variant={textSize} weight="semibold" style={{ color: paletteStyle.textColor }}>
            {title}
          </ThemedText>
          {icon && iconPosition === 'right' && <View style={styles.iconRight}>{icon}</View>}
        </View>
      )}
    </AnimatedTouchable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      web: {
        cursor: 'pointer',
        userSelect: 'none',
      },
    }),
  },
  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLeft: {
    marginRight: Spacing.xs,
  },
  iconRight: {
    marginLeft: Spacing.xs,
  },
});
