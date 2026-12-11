import React from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '@/hooks/useThemeContext';
import { Radii, Spacing, getElevationStyle } from '@/constants/theme';
import ThemedText from './ThemedText';

interface QuickPhrasesProps {
  phrases?: string[];
  onSelectPhrase: (phrase: string) => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const DEFAULT_PHRASES = [
  'Hello',
  'Thank you',
  'Yes',
  'No',
  'Please',
  'Help',
  'I need assistance',
  'How are you?',
  'Good morning',
  'Good night',
  'I am deaf',
  'Please speak slowly',
  'Can you repeat?',
];

export default function QuickPhrases({
  phrases = DEFAULT_PHRASES,
  onSelectPhrase,
}: QuickPhrasesProps) {
  return (
    <View style={styles.container}>
      <ThemedText variant="h4" weight="semibold" style={styles.title}>
        Quick Phrases
      </ThemedText>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {phrases.map((phrase, index) => (
          <PhraseButton key={`${phrase}-${index}`} phrase={phrase} onPress={() => onSelectPhrase(phrase)} />
        ))}
      </ScrollView>
    </View>
  );
}

function PhraseButton({ phrase, onPress }: { phrase: string; onPress: () => void }) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.96, { damping: 14, stiffness: 220 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 14, stiffness: 220 });
      }}
      style={[
        styles.phraseButton,
        getElevationStyle('subtle'),
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        animatedStyle,
      ]}
    >
      <ThemedText variant="caption" weight="semibold">
        {phrase}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.sm,
  },
  title: {
    marginBottom: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    gap: Spacing.xs,
  },
  phraseButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
});
