import React from 'react';
import { View, FlatList, StyleSheet, Pressable } from 'react-native';
import { Clock, MessageSquare, Volume2 } from 'lucide-react-native';
import * as Speech from 'expo-speech';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { useTheme } from '@/hooks/useThemeContext';
import { Radii, Spacing, getElevationStyle } from '@/constants/theme';
import ThemedText from './ThemedText';

export interface Translation {
  id: string;
  text: string;
  timestamp: Date;
  source?: string;
}

interface TranslationHistoryProps {
  translations: Translation[];
  onSelectTranslation?: (translation: Translation) => void;
}

export default function TranslationHistory({
  translations,
  onSelectTranslation,
}: TranslationHistoryProps) {
  const { colors } = useTheme();

  const speakText = (text: string) => {
    Speech.speak(text);
  };

  const formatTime = (date: Date) =>
    date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

  const renderItem = ({ item }: { item: Translation }) => (
    <Animated.View
      entering={FadeInRight.duration(260).springify()}
      exiting={FadeOutLeft.duration(180)}
      style={[
        styles.translationItem,
        getElevationStyle('subtle'),
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Pressable
        style={({ pressed }) => [styles.translationContent, pressed && { opacity: 0.82 }]}
        onPress={() => onSelectTranslation?.(item)}
      >
        <View style={[styles.messageIcon, { backgroundColor: colors.primarySoft }]}>
          <MessageSquare size={18} color={colors.primary} />
        </View>

        <View style={styles.translationTextContainer}>
          <ThemedText variant="body" weight="medium" numberOfLines={2}>
            {item.text}
          </ThemedText>
          <View style={styles.timeRow}>
            <Clock size={12} color={colors.textSecondary} />
            <ThemedText variant="small" color="secondary" style={styles.timestamp}>
              {formatTime(item.timestamp)}
            </ThemedText>
            {item.source && (
              <View style={[styles.sourcePill, { backgroundColor: colors.inclusionSoft }]}>
                <ThemedText variant="small" weight="medium" style={{ color: colors.primaryDeep }}>
                  {item.source}
                </ThemedText>
              </View>
            )}
          </View>
        </View>
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.speakButton, pressed && { opacity: 0.7 }]}
        onPress={() => speakText(item.text)}
        accessibilityLabel={`Speak "${item.text}"`}
      >
        <Volume2 size={20} color={colors.primary} />
      </Pressable>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <ThemedText variant="h3" weight="semibold" style={styles.title}>
        Recent Translations
      </ThemedText>

      {translations.length > 0 ? (
        <FlatList
          data={translations}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <MessageSquare size={44} color={colors.textSecondary} />
          <ThemedText variant="body" color="secondary" style={styles.emptyText}>
            Your translated signs and phrases will appear here
          </ThemedText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    paddingHorizontal: Spacing.md,
  },
  title: {
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },
  list: {
    paddingBottom: Spacing.lg,
  },
  translationItem: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  translationContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
  },
  messageIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  translationTextContainer: {
    flex: 1,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  timestamp: {
    marginLeft: 2,
  },
  sourcePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  speakButton: {
    padding: Spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 80,
  },
  emptyText: {
    marginTop: Spacing.md,
    textAlign: 'center',
  },
});
