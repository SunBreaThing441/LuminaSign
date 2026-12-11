import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { RefreshCw, Search, Volume2, MessageSquareHeart } from 'lucide-react-native';
import { useTheme } from '@/hooks/useThemeContext';
import { apiClient, QuickPhraseRecord } from '@/services/apiClient';
import { useTranslation } from '@/context/TranslationContext';
import { speakText } from '@/utils/speech';
import { Palette, Radii, Spacing } from '@/constants/theme';
import BentoCard from '@/components/ui/BentoCard';
import StatusBadge from '@/components/ui/StatusBadge';
import InputField from '@/components/ui/InputField';
import ErrorBanner from '@/components/ui/ErrorBanner';
import Button from '@/components/Button';
import ThemedText from '@/components/ThemedText';

const CATEGORY_LABELS: Record<string, string> = {
  all: 'All Categories',
  greetings: 'Greetings',
  courtesy: 'Courtesy',
  responses: 'Responses',
  assistance: 'Assistance',
  accessibility: 'Accessibility',
};

export default function QuickPhrasesStudioScreen() {
  const { colors } = useTheme();
  const { addTranslation } = useTranslation();

  const [phrases, setPhrases] = useState<QuickPhraseRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [logToHistory, setLogToHistory] = useState<boolean>(true);
  const [lastSpokenId, setLastSpokenId] = useState<number | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const loadPhrases = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const records = await apiClient.fetchQuickPhrases();
      setPhrases(records);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load quick phrases from backend.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPhrases();
  }, [loadPhrases]);

  const categories = useMemo(() => {
    const present = Array.from(new Set(phrases.map((p) => p.category)));
    return ['all', ...present];
  }, [phrases]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: phrases.length };
    for (const p of phrases) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [phrases]);

  const filteredPhrases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return phrases.filter((item) => {
      const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
      const matchesQuery = !q || item.phrase.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [phrases, selectedCategory, searchQuery]);

  const handleSelectPhrase = (item: QuickPhraseRecord) => {
    speakText(item.phrase);
    setLastSpokenId(item.id);
    if (logToHistory) {
      addTranslation(item.phrase, 'quick_phrase');
      setFeedbackBanner(`Spoken & logged "${item.phrase}" to Translation History.`);
    } else {
      setFeedbackBanner(`Spoken "${item.phrase}" aloud.`);
    }
    setTimeout(() => {
      setLastSpokenId((curr) => (curr === item.id ? null : curr));
    }, 1500);
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <ThemedText variant="h1" weight="bold">
            Quick-Phrases Studio
          </ThemedText>
          <ThemedText variant="caption" color="secondary">
            Instant civic voice synthesis backed by {phrases.length} categorized phrases from{' '}
            GET /quick-phrases.
          </ThemedText>
        </View>

        <View style={styles.headerRight}>
          <StatusBadge label={`${phrases.length} Civic Phrases`} tone="live" />
          <Button
            title="Refresh"
            variant="secondary"
            size="small"
            icon={<RefreshCw size={14} color={colors.text} />}
            onPress={() => void loadPhrases()}
          />
        </View>
      </View>

      {error && (
        <ErrorBanner message={error} tone="alert" onDismiss={() => setError(null)} />
      )}

      {feedbackBanner && (
        <BentoCard
          variant="muted"
          padding="sm"
          elevation="none"
          style={{ backgroundColor: colors.inclusionSoft, borderColor: colors.sage }}
        >
          <ThemedText variant="caption" weight="semibold" style={{ color: colors.primaryDeep }}>
            {feedbackBanner}
          </ThemedText>
        </BentoCard>
      )}

      {/* Search + History Logging Controls */}
      <BentoCard variant="elevated" padding="md" style={styles.toolbarCard}>
        <View style={styles.toolbarRow}>
          <View style={styles.searchWrap}>
            <InputField
              label="Search Civic Phrases"
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Filter by keyword (e.g., assist, repeat, morning)..."
              leftIcon={<Search size={17} color={colors.textSecondary} />}
            />
          </View>

          <View style={[styles.logToggleBox, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
            <View style={styles.logToggleText}>
              <ThemedText variant="caption" weight="semibold">
                Log to History
              </ThemedText>
              <ThemedText variant="small" color="secondary">
                POST /translations on tap
              </ThemedText>
            </View>
            <Switch
              value={logToHistory}
              onValueChange={setLogToHistory}
              trackColor={{ false: Palette.warmBorder, true: colors.inclusion }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Category Filter Chips */}
        <View style={styles.filterRow}>
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <ThemedText
                  variant="caption"
                  weight="semibold"
                  style={{ color: active ? '#FFFFFF' : colors.text }}
                >
                  {CATEGORY_LABELS[cat] || cat} ({categoryCounts[cat] ?? 0})
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </BentoCard>

      {/* Phrase Cards Grid */}
      {loading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <ThemedText variant="caption" color="secondary">
            Loading categorized phrases...
          </ThemedText>
        </View>
      ) : filteredPhrases.length === 0 ? (
        <BentoCard variant="muted" padding="xl" style={styles.emptyCard}>
          <MessageSquareHeart size={36} color={colors.textSecondary} />
          <ThemedText variant="h4" weight="semibold">
            No matching phrases found
          </ThemedText>
          <ThemedText variant="caption" color="secondary">
            Try clearing your search filter or selecting All Categories.
          </ThemedText>
        </BentoCard>
      ) : (
        <View style={styles.grid}>
          {filteredPhrases.map((item) => {
            const activeSpoken = lastSpokenId === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => handleSelectPhrase(item)}
                style={({ pressed }) => [
                  styles.cardWrap,
                  pressed && { opacity: 0.85 },
                ]}
                accessibilityLabel={`Speak phrase: ${item.phrase}`}
              >
                <BentoCard
                  variant={activeSpoken ? 'accent' : 'elevated'}
                  padding="lg"
                  elevation="subtle"
                  style={[
                    styles.phraseCard,
                    activeSpoken && { borderColor: colors.inclusion },
                  ]}
                >
                  <View style={styles.cardTop}>
                    <View
                      style={[
                        styles.catBadge,
                        {
                          backgroundColor: activeSpoken
                            ? colors.inclusionSoft
                            : colors.primarySoft,
                        },
                      ]}
                    >
                      <ThemedText
                        variant="small"
                        weight="semibold"
                        style={{ color: colors.primaryDeep }}
                      >
                        {CATEGORY_LABELS[item.category] || item.category}
                      </ThemedText>
                    </View>

                    <View
                      style={[
                        styles.speakIconBadge,
                        {
                          backgroundColor: activeSpoken
                            ? colors.inclusion
                            : colors.surfaceMuted,
                        },
                      ]}
                    >
                      <Volume2
                        size={18}
                        color={activeSpoken ? '#FFFFFF' : colors.primary}
                      />
                    </View>
                  </View>

                  <ThemedText variant="h3" weight="bold">
                    {item.phrase}
                  </ThemedText>

                  <ThemedText variant="small" color="secondary">
                    {activeSpoken ? 'Speaking aloud...' : 'Tap to speak aloud'}
                  </ThemedText>
                </BentoCard>
              </Pressable>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.md,
    maxWidth: 1200,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerCopy: {
    gap: 4,
    flex: 1,
    minWidth: 240,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  toolbarCard: {
    gap: Spacing.md,
  },
  toolbarRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: Spacing.md,
  },
  searchWrap: {
    flex: 1,
    minWidth: 240,
  },
  logToggleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  logToggleText: {
    gap: 1,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.full,
    borderWidth: 1,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  loaderBox: {
    padding: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  emptyCard: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  cardWrap: {
    minWidth: 250,
    flex: 1,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  phraseCard: {
    gap: Spacing.sm,
    minHeight: 138,
    justifyContent: 'space-between',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  speakIconBadge: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
