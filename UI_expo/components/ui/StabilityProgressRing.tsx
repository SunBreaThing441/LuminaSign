import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@/hooks/useThemeContext';
import ThemedText from '@/components/ThemedText';

interface StabilityProgressRingProps {
  currentFrames: number;
  targetFrames: number;
  candidateLetter: string | null;
  isLocked?: boolean;
  size?: number;
}

export default function StabilityProgressRing({
  currentFrames,
  targetFrames,
  candidateLetter,
  isLocked = false,
  size = 104,
}: StabilityProgressRingProps) {
  const { colors } = useTheme();
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const clamped = Math.max(0, Math.min(currentFrames, targetFrames));
  const progress = targetFrames > 0 ? clamped / targetFrames : 0;
  const strokeDashoffset = circumference * (1 - progress);
  const ringColor = isLocked || clamped >= targetFrames ? colors.live : colors.processing;

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.svg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.surfaceMuted}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>

      <View style={styles.center}>
        <ThemedText
          variant="h2"
          weight="bold"
          style={{
            color: candidateLetter ? ringColor : colors.textSecondary,
          }}
        >
          {candidateLetter || '—'}
        </ThemedText>
        <ThemedText variant="small" weight="semibold" color="secondary">
          {clamped}/{targetFrames}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  svg: {
    position: 'absolute',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
