import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import ThemedText from '@/components/ThemedText';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useThemeContext';

export type StatusTone = 'live' | 'processing' | 'warning' | 'alert' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  pulse?: boolean;
  style?: ViewStyle;
}

export default function StatusBadge({
  label,
  tone = 'live',
  pulse = false,
  style,
}: StatusBadgeProps) {
  const { colors } = useTheme();
  const dotOpacity = useSharedValue(1);

  useEffect(() => {
    if (!pulse) {
      dotOpacity.value = 1;
      return;
    }
    dotOpacity.value = withRepeat(
      withSequence(
        withTiming(0.35, { duration: 850 }),
        withTiming(1, { duration: 850 })
      ),
      -1,
      false
    );
  }, [pulse, dotOpacity]);

  const animatedDot = useAnimatedStyle(() => ({
    opacity: dotOpacity.value,
  }));

  const toneTokens = (() => {
    switch (tone) {
      case 'live':
        return {
          bg: colors.inclusionSoft,
          border: colors.sage,
          dot: colors.live,
          text: colors.primaryDeep,
        };
      case 'processing':
        return {
          bg: colors.primarySoft,
          border: colors.primary,
          dot: colors.processing,
          text: colors.primaryDeep,
        };
      case 'warning':
        return {
          bg: colors.warningSoft,
          border: colors.warning,
          dot: colors.warning,
          text: colors.text,
        };
      case 'alert':
        return {
          bg: colors.alertSoft,
          border: colors.alert,
          dot: colors.alert,
          text: colors.alert,
        };
      case 'neutral':
      default:
        return {
          bg: colors.surfaceMuted,
          border: colors.border,
          dot: colors.textSecondary,
          text: colors.textSecondary,
        };
    }
  })();

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: toneTokens.bg,
          borderColor: toneTokens.border,
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.dot,
          { backgroundColor: toneTokens.dot },
          pulse ? animatedDot : undefined,
        ]}
      />
      <ThemedText variant="small" weight="semibold" style={{ color: toneTokens.text }}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
  },
});
