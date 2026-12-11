import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from 'react-native';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Film,
  History as HistoryIcon,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
  Video,
  Volume2,
} from 'lucide-react-native';
import { useTheme } from '@/hooks/useThemeContext';
import { apiClient, RecordingSession } from '@/services/apiClient';
import { useTranslation } from '@/context/TranslationContext';
import { speakText } from '@/utils/speech';
import { copyToClipboard } from '@/utils/clipboard';
import { Breakpoints, Radii, Spacing } from '@/constants/theme';
import BentoCard from '@/components/ui/BentoCard';
import StatusBadge from '@/components/ui/StatusBadge';
import InputField from '@/components/ui/InputField';
import ErrorBanner from '@/components/ui/ErrorBanner';
import ConfirmModal from '@/components/ui/ConfirmModal';
import Button from '@/components/Button';
import ThemedText from '@/components/ThemedText';

type ArchiveTab = 'translations' | 'sessions';

export default function HistoryArchiveScreen() {
  const { colors } = useTheme();
  const { translations, refreshTranslations, clearHistory } = useTranslation();
  const { width } = useWindowDimensions();
  const isWide = width >= Breakpoints.tablet;

  const [activeTab, setActiveTab] = useState<ArchiveTab>('translations');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [recordings, setRecordings] = useState<RecordingSession[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
  const [clearing, setClearing] = useState<boolean>(false);

  const loadArchive = useCallback(
    async (isManual = false) => {
      if (isManual) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const [, recs] = await Promise.all([
          refreshTranslations(),
          apiClient.listRecordings(),
        ]);
        setRecordings(recs);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load archive data from backend.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [refreshTranslations]
  );

  useEffect(() => {
    void loadArchive(false);
  }, [loadArchive]);

  const filteredTranslations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return translations;
    return translations.filter(
      (item) =>
        item.text.toLowerCase().includes(q) ||
        (item.source || '').toLowerCase().includes(q)
    );
  }, [translations, searchQuery]);

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 1800);
    }
  };

  const handleConfirmClearAll = async () => {
    setClearing(true);
    try {
      clearHistory();
      setConfirmOpen(false);
    } finally {
      setClearing(false);
    }
  };

  const formatSessionTimestamp = (rec: RecordingSession): string => {
    if (rec.created_at) {
      return new Date(rec.created_at).toLocaleString();
    }
    if (rec.start_time) {
      return new Date(rec.start_time * 1000).toLocaleString();
    }
    return 'Unknown timestamp';
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Page Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <ThemedText variant="h1" weight="bold">
            History & Session Archive
          </ThemedText>
          <ThemedText variant="caption" color="secondary">
            Review persisted ASL translations and recorded camera gesture sessions.
          </ThemedText>
        </View>

        <View style={styles.headerActions}>
          <Button
            title="Refresh"
            variant="secondary"
            size="small"
            loading={refreshing}
            icon={<RefreshCw size={14} color={colors.text} />}
            onPress={() => void loadArchive(true)}
          />
          {activeTab === 'translations' && translations.length > 0 && (
            <Button
              title="Clear All History"
              variant="danger"
              size="small"
              icon={<Trash2 size={14} color="#FFFFFF" />}
              onPress={() => setConfirmOpen(true)}
            />
          )}
        </View>
      </View>

      {error && (
        <ErrorBanner message={error} tone="alert" onDismiss={() => setError(null)} />
      )}

      {/* Segmented Tab Switcher */}
      <BentoCard variant="muted" padding="xs" elevation="none" style={styles.segmentContainer}>
        <Pressable
          onPress={() => setActiveTab('translations')}
          style={[
            styles.segmentTab,
            activeTab === 'translations' && {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <MessageSquare
            size={16}
            color={activeTab === 'translations' ? colors.primaryDeep : colors.textSecondary}
          />
          <ThemedText
            variant="caption"
            weight={activeTab === 'translations' ? 'bold' : 'medium'}
            style={{
              color: activeTab === 'translations' ? colors.primaryDeep : colors.textSecondary,
            }}
          >
            Translation Log ({translations.length})
          </ThemedText>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('sessions')}
          style={[
            styles.segmentTab,
            activeTab === 'sessions' && {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Video
            size={16}
            color={activeTab === 'sessions' ? colors.inclusion : colors.textSecondary}
          />
          <ThemedText
            variant="caption"
            weight={activeTab === 'sessions' ? 'bold' : 'medium'}
            style={{
              color: activeTab === 'sessions' ? colors.primaryDeep : colors.textSecondary,
            }}
          >
            Recording Sessions ({recordings.length})
          </ThemedText>
        </Pressable>
      </BentoCard>

      {loading && translations.length === 0 && recordings.length === 0 ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <ThemedText variant="caption" color="secondary">
            Loading archive from SQLite...
          </ThemedText>
        </View>
      ) : activeTab === 'translations' ? (
        <View style={styles.tabBody}>
          <BentoCard variant="elevated" padding="md">
            <InputField
              label="Search Translation Log"
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search by phrase, letter, or source (camera, quick_phrase, sample)..."
              leftIcon={<Search size={17} color={colors.textSecondary} />}
            />
          </BentoCard>

          {filteredTranslations.length === 0 ? (
            <BentoCard variant="muted" padding="xl" style={styles.emptyState}>
              <HistoryIcon size={38} color={colors.textSecondary} />
              <ThemedText variant="h4" weight="semibold">
                {translations.length === 0
                  ? 'Translation log is empty'
                  : 'No translations match your search'}
              </ThemedText>
              <ThemedText variant="caption" color="secondary" style={styles.emptyText}>
                {translations.length === 0
                  ? 'Use the Live AI Translator or Quick-Phrases Studio to create new entries.'
                  : 'Try clearing the search query to view all saved entries.'}
              </ThemedText>
            </BentoCard>
          ) : (
            <View style={styles.list}>
              {filteredTranslations.map((item) => {
                const isCopied = copiedId === item.id;
                return (
                  <BentoCard
                    key={item.id}
                    variant="elevated"
                    padding="md"
                    elevation="subtle"
                    style={styles.logCard}
                  >
                    <View style={styles.logMain}>
                      <View style={[styles.iconTile, { backgroundColor: colors.primarySoft }]}>
                        <MessageSquare size={18} color={colors.primaryDeep} />
                      </View>

                      <View style={styles.logCopy}>
                        <ThemedText variant="h4" weight="semibold">
                          {item.text}
                        </ThemedText>
                        <View style={styles.metaRow}>
                          <Clock size={13} color={colors.textSecondary} />
                          <ThemedText variant="small" color="secondary">
                            {item.timestamp.toLocaleString()}
                          </ThemedText>
                          {item.source && (
                            <StatusBadge label={item.source} tone="live" />
                          )}
                        </View>
                      </View>
                    </View>

                    <View style={styles.logActions}>
                      <Button
                        title="Speak"
                        variant="inclusion"
                        size="small"
                        icon={<Volume2 size={14} color="#FFFFFF" />}
                        onPress={() => speakText(item.text)}
                      />
                      <Button
                        title={isCopied ? 'Copied' : 'Copy'}
                        variant="outline"
                        size="small"
                        icon={
                          isCopied ? (
                            <Check size={14} color={colors.inclusion} />
                          ) : (
                            <Copy size={14} color={colors.primaryDeep} />
                          )
                        }
                        onPress={() => void handleCopy(item.id, item.text)}
                      />
                    </View>
                  </BentoCard>
                );
              })}
            </View>
          )}
        </View>
      ) : (
        <View style={styles.tabBody}>
          {recordings.length === 0 ? (
            <BentoCard variant="muted" padding="xl" style={styles.emptyState}>
              <Film size={38} color={colors.textSecondary} />
              <ThemedText variant="h4" weight="semibold">
                No recording sessions archived yet
              </ThemedText>
              <ThemedText variant="caption" color="secondary" style={styles.emptyText}>
                Start a session in the Live AI Translator to record hand-landmark sessions.
              </ThemedText>
            </BentoCard>
          ) : (
            <View style={[styles.sessionsGrid, isWide && styles.sessionsGridWide]}>
              {recordings.map((rec) => (
                <BentoCard
                  key={rec.session_id}
                  variant="elevated"
                  padding="lg"
                  elevation="subtle"
                  style={styles.sessionCard}
                >
                  <View style={styles.sessionTop}>
                    <StatusBadge
                      label={`Session #${rec.session_id}`}
                      tone={rec.incomplete ? 'warning' : 'processing'}
                    />
                    <View style={styles.timeBadge}>
                      <Calendar size={12} color={colors.textSecondary} />
                      <ThemedText variant="small" color="secondary">
                        {formatSessionTimestamp(rec)}
                      </ThemedText>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.transcriptBox,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                  >
                    <ThemedText variant="small" color="secondary">
                      Recognized Text
                    </ThemedText>
                    <ThemedText variant="h4" weight="bold">
                      {rec.recognized_text?.trim() || 'No locked characters recorded'}
                    </ThemedText>
                  </View>

                  <View style={styles.metricsRow}>
                    <View style={[styles.metricTile, { backgroundColor: colors.primarySoft }]}>
                      <ThemedText variant="small" color="secondary">
                        Frame Count
                      </ThemedText>
                      <ThemedText variant="h4" weight="bold" style={{ color: colors.primaryDeep }}>
                        {rec.frame_count ?? 0}
                      </ThemedText>
                    </View>

                    <View style={[styles.metricTile, { backgroundColor: colors.inclusionSoft }]}>
                      <ThemedText variant="small" color="secondary">
                        Duration
                      </ThemedText>
                      <ThemedText variant="h4" weight="bold" style={{ color: colors.primaryDeep }}>
                        {(rec.duration_seconds ?? 0).toFixed(1)}s
                      </ThemedText>
                    </View>
                  </View>

                  {Boolean(rec.recognized_text?.trim()) && (
                    <View style={styles.sessionFooter}>
                      <Button
                        title="Speak Transcript"
                        variant="inclusion"
                        size="small"
                        icon={<Volume2 size={14} color="#FFFFFF" />}
                        onPress={() => speakText(rec.recognized_text || '')}
                      />
                    </View>
                  )}
                </BentoCard>
              ))}
            </View>
          )}
        </View>
      )}

      <ConfirmModal
        visible={confirmOpen}
        title="Clear All Translation History"
        description="This action sends DELETE /translations to remove every entry in your SQLite translation log."
        confirmLabel="Clear All"
        destructive
        loading={clearing}
        onConfirm={() => void handleConfirmClearAll()}
        onCancel={() => setConfirmOpen(false)}
      />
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
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  segmentContainer: {
    flexDirection: 'row',
    gap: 6,
    borderRadius: Radii.lg,
  },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: 11,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: 'transparent',
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  loaderBox: {
    padding: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  tabBody: {
    gap: Spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  emptyText: {
    textAlign: 'center',
    maxWidth: 380,
  },
  list: {
    gap: Spacing.sm,
  },
  logCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  logMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
    minWidth: 240,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logCopy: {
    flex: 1,
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  logActions: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  sessionsGrid: {
    gap: Spacing.md,
  },
  sessionsGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  sessionCard: {
    flex: 1,
    minWidth: 300,
    gap: Spacing.sm,
  },
  sessionTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  transcriptBox: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  metricTile: {
    flex: 1,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    gap: 2,
  },
  sessionFooter: {
    alignItems: 'flex-start',
    marginTop: 2,
  },
});
