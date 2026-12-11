import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  withSequence,
} from 'react-native-reanimated';
import ThemedText from './ThemedText';
import { useTheme } from '@/hooks/useThemeContext';
import { Radii, Spacing } from '@/constants/theme';

interface AnimatedTranslationProps {
  text: string;
  onComplete?: () => void;
}

export default function AnimatedTranslation({ text, onComplete }: AnimatedTranslationProps) {
  const { colors } = useTheme();

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.95);
  const translateY = useSharedValue(10);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    opacity.value = withSequence(
      withTiming(0.2, { duration: 90 }),
      withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) })
    );
    scale.value = withSequence(
      withTiming(0.96, { duration: 90 }),
      withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) })
    );
    translateY.value = withSequence(
      withTiming(8, { duration: 90 }),
      withTiming(0, { duration: 240, easing: Easing.out(Easing.cubic) })
    );

    const timeout = setTimeout(() => {
      onCompleteRef.current?.();
    }, 330);

    return () => clearTimeout(timeout);
  }, [text, opacity, scale, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }));

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.primarySoft,
          borderColor: colors.border,
        },
      ]}
    >
      <Animated.View style={[styles.textContainer, animatedStyle]}>
        <ThemedText variant="h2" weight="semibold" style={styles.text}>
          {text}
        </ThemedText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    borderRadius: Radii.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 140,
  },
  textContainer: {
    width: '100%',
  },
  text: {
    textAlign: 'center',
    letterSpacing: 0.4,
  },
});
