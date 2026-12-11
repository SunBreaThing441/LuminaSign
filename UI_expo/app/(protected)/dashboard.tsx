import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import {
  Activity,
  ArrowRight,
  Camera,
  Clock,
  Contrast,
  History,
  MessageSquare,
  MessageSquareHeart,
  RefreshCw,
  Server,
  Type,
  Video,
  Volume2,
} from 'lucide-react-native';
import { useAuth } from '@/context/AuthContext';
import { FontScalePreset, useTheme } from '@/hooks/useThemeContext';
import {
  apiClient,
  HealthResponse,
  QuickPhraseRecord,
  RecordingSession,
  TranslationRecord,
} from '@/services/apiClient';
import { Breakpoints, Radii, Spacing } from '@/constants/theme';
import BentoCard from '@/components/ui/BentoCard';
import StatusBadge from '@/components/ui/StatusBadge';
import ErrorBanner from '@/components/ui/ErrorBanner';
import Button from '@/components/Button';
import ThemedText from '@/components/ThemedText';

const FONT_SCALE_OPTIONS: { key: FontScalePreset; label: string }[] = [
  { key: 'normal', label: 'Normal' },
  { key: 'large', label: 'Large' },
  { key: 'xl', label: 'XL' },
];

export default function CommandDashboardScreen() {
  const { user } = useAuth();
  const {
    colors,
    isDark,
    toggleTheme,
    fontScale,
    setFontScale,
    highContrast,
    toggleHighContrast,
  } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= Breakpoints.tablet;
  const isDesktop = width >= Breakpoints.desktop;

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [translations, setTranslations] = useState<TranslationRecord[]>([]);
  const [recordings, setRecordings] = useState<RecordingSession[]>([]);
  const [phrases, setPhrases] = useState<QuickPhraseRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);

  const loadDashboardTelemetry = useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    const started = Date.now();

    const [healthRes, translationsRes, recordingsRes, phrasesRes] = await Promise.allSettled([
      apiClient.checkHealth(),
      apiClient.fetchTranslations(),
      apiClient.listRecordings(),
      apiClient.fetchQuickPhrases(),
    ]);

    setLatencyMs(Date.now() - started);

    let failures = 0;
    if (healthRes.status === 'fulfilled') {
      setHealth(healthRes.value);
    } else {
      setHealth(null);
      failures += 1;
    }

    if (translationsRes.status === 'fulfilled') {
      setTranslations(translationsRes.value);
    } else {
      failures += 1;
    }

    if (recordingsRes.status === 'fulfilled') {
      setRecordings(recordingsRes.value);
    } else {
      failures += 1;
    }

    if (phrasesRes.status === 'fulfilled') {
      setPhrases(phrasesRes.value);
    } else {
      failures += 1;
    }

    if (failures === 4) {
      setError('Unable to reach the LuminaSign Flask backend at http://localhost:5050.');
    } else if (failures > 0) {
      setError('Some telemetry endpoints failed to respond. Partial dashboard data shown.');
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void loadDashboardTelemetry(false);
  }, [loadDashboardTelemetry]);

  const serverOnline = health?.status === 'ok';
  const totalTranslations = health?.counts.translations ?? translations.length;
  const totalSessions = health?.counts.recording_sessions ?? recordings.length;
  const totalPhrases = health?.counts.quick_phrases ?? phrases.length;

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
            Command Dashboard
          </ThemedText>
          <ThemedText variant="caption" color="secondary">
            {user?.name} ({user?.role}) • Mode: {user?.preferredMode}
          </ThemedText>
        </View>

        <View style={styles.headerActions}>
          <StatusBadge
            label={
              loading && !health
                ? 'Syncing Telemetry...'
                : serverOnline
                  ? `AI Healthy • ${latencyMs ?? 0}ms`
                  : 'AI Server Offline'
            }
            tone={loading && !health ? 'processing' : serverOnline ? 'live' : 'alert'}
            pulse={serverOnline}
          />
          <Button
            title="Refresh"
            variant="secondary"
            size="small"
            loading={refreshing}
            icon={<RefreshCw size={14} color={colors.text} />}
            onPress={() => void loadDashboardTelemetry(true)}
          />
        </View>
      </View>

      {error && (
        <ErrorBanner message={error} tone="warning" onDismiss={() => setError(null)} />
      )}

      {/* 1. System Telemetry Bento Row */}
      <View style={[styles.telemetryGrid, isTablet && styles.telemetryGridRow]}>
        <BentoCard variant="accent" padding="lg" elevation="subtle" style={styles.telemetryCard}>
          <View style={styles.cardLabelRow}>
            <MessageSquare size={18} color={colors.primaryDeep} />
            <ThemedText variant="caption" weight="semibold" style={{ color: colors.primaryDeep }}>
              Total Translations
            </ThemedText>
          </View>
          <ThemedText variant="h1" weight="bold" style={{ color: colors.primaryDeep }}>
            {totalTranslations}
          </ThemedText>
          <ThemedText variant="small" color="secondary">
            Live SQLite history entries
          </ThemedText>
        </BentoCard>

        <BentoCard
          variant="elevated"
          padding="lg"
          elevation="subtle"
          style={[
            styles.telemetryCard,
            { backgroundColor: colors.inclusionSoft, borderColor: colors.sage },
          ]}
        >
          <View style={styles.cardLabelRow}>
            <Video size={18} color={colors.inclusion} />
            <ThemedText variant="caption" weight="semibold" style={{ color: colors.primaryDeep }}>
              Recorded Sessions
            </ThemedText>
          </View>
          <ThemedText variant="h1" weight="bold" style={{ color: colors.primaryDeep }}>
            {totalSessions}
          </ThemedText>
          <ThemedText variant="small" color="secondary">
            Gesture capture sessions
          </ThemedText>
        </BentoCard>

        <BentoCard variant="elevated" padding="lg" elevation="subtle" style={styles.telemetryCard}>
          <View style={styles.cardLabelRow}>
            <MessageSquareHeart size={18} color={colors.primary} />
            <ThemedText variant="caption" weight="semibold">
              Available Quick Phrases
            </ThemedText>
          </View>
          <ThemedText variant="h1" weight="bold">
            {totalPhrases}
          </ThemedText>
          <ThemedText variant="small" color="secondary">
            Categorized civic phrases
          </ThemedText>
        </BentoCard>

        <BentoCard variant="glass" padding="lg" elevation="subtle" style={styles.telemetryCard}>
          <View style={styles.cardLabelRow}>
            <Server size={18} color={serverOnline ? colors.live : colors.alert} />
            <ThemedText variant="caption" weight="semibold">
              AI Server Health
            </ThemedText>
          </View>
          <ThemedText
            variant="h2"
            weight="bold"
            style={{ color: serverOnline ? colors.live : colors.alert }}
          >
            {serverOnline ? 'ONLINE' : 'OFFLINE'}
          </ThemedText>
          <ThemedText variant="small" color="secondary" numberOfLines={1}>
            {health?.database_path ? 'SQLite + MediaPipe Ready' : 'Waiting on port 5050'}
          </ThemedText>
        </BentoCard>
      </View>

      {/* 2. Quick Launchpad */}
      <View style={styles.sectionTitleWrap}>
        <ThemedText variant="h3" weight="bold">
          Quick Launchpad
        </ThemedText>
        <ThemedText variant="caption" color="secondary">
          Jump directly into live sign interpretation, phrase broadcasting, or session audits.
        </ThemedText>
      </View>

      <View style={[styles.launchpadGrid, isTablet && styles.launchpadGridRow]}>
        <BentoCard variant="elevated" padding="lg" style={styles.launchCard}>
          <View style={[styles.launchIcon, { backgroundColor: colors.primarySoft }]}>
            <Camera size={22} color={colors.primaryDeep} />
          </View>
          <ThemedText variant="h4" weight="bold">
            Start Live Sign Translation
          </ThemedText>
          <ThemedText variant="caption" color="secondary">
            Open webcam or mobile camera to detect 0–9 and A–Z ASL signs in real time.
          </ThemedText>
          <Button
            title="Launch Translator"
            variant="primary"
            size="medium"
            icon={<ArrowRight size={16} color="#FFFFFF" />}
            iconPosition="right"
            onPress={() => router.push('/translate')}
          />
        </BentoCard>

        <BentoCard variant="elevated" padding="lg" style={styles.launchCard}>
          <View style={[styles.launchIcon, { backgroundColor: colors.inclusionSoft }]}>
            <MessageSquareHeart size={22} color={colors.inclusion} />
          </View>
          <ThemedText variant="h4" weight="bold">
            Open Quick-Phrases Studio
          </ThemedText>
          <ThemedText variant="caption" color="secondary">
            Speak any of the {totalPhrases} categorized civic phrases with instant TTS output.
          </ThemedText>
          <Button
            title="Open Phrases Studio"
            variant="inclusion"
            size="medium"
            icon={<ArrowRight size={16} color="#FFFFFF" />}
            iconPosition="right"
            onPress={() => router.push('/phrases')}
          />
        </BentoCard>

        <BentoCard variant="elevated" padding="lg" style={styles.launchCard}>
          <View style={[styles.launchIcon, { backgroundColor: colors.surfaceMuted }]}>
            <History size={22} color={colors.primary} />
          </View>
          <ThemedText variant="h4" weight="bold">
            Review Recording Sessions
          </ThemedText>
          <ThemedText variant="caption" color="secondary">
            Inspect {totalSessions} stored recording sessions and translation history records.
          </ThemedText>
          <Button
            title="View Session History"
            variant="outline"
            size="medium"
            icon={<ArrowRight size={16} color={colors.primaryDeep} />}
            iconPosition="right"
            onPress={() => router.push('/history')}
          />
        </BentoCard>
      </View>

      {/* 3. Lower Bento Row: Recent Translations Feed + Accessibility Controls */}
      <View style={[styles.bottomBento, isDesktop && styles.bottomBentoDesktop]}>
        {/* Recent Translations Feed */}
        <BentoCard
          variant="elevated"
          padding="lg"
          style={[styles.feedCard, isDesktop && styles.feedCardDesktop]}
        >
          <View style={styles.feedHeader}>
            <View style={styles.cardLabelRow}>
              <Activity size={18} color={colors.primary} />
              <ThemedText variant="h4" weight="bold">
                Recent Translations Feed
              </ThemedText>
            </View>
            <Button
              title="View All"
              variant="ghost"
              size="small"
              onPress={() => router.push('/history')}
            />
          </View>

          {translations.length === 0 ? (
            <View style={[styles.emptyFeed, { backgroundColor: colors.surfaceMuted }]}>
              <ThemedText variant="caption" color="secondary">
                No translations logged yet. Use the Live Translator or Quick-Phrases Studio to begin.
              </ThemedText>
            </View>
          ) : (
            <View style={styles.feedList}>
              {translations.slice(0, 5).map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.feedRow,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.feedTextCol}>
                    <ThemedText variant="body" weight="semibold" numberOfLines={1}>
                      {item.text}
                    </ThemedText>
                    <View style={styles.feedMetaRow}>
                      <Clock size={12} color={colors.textSecondary} />
                      <ThemedText variant="small" color="secondary">
                        {new Date(item.timestamp).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </ThemedText>
                      <View style={[styles.sourceChip, { backgroundColor: colors.inclusionSoft }]}>
                        <ThemedText
                          variant="small"
                          weight="semibold"
                          style={{ color: colors.primaryDeep }}
                        >
                          {item.source}
                        </ThemedText>
                      </View>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => Speech.speak(item.text)}
                    accessibilityLabel={`Speak ${item.text}`}
                    style={[styles.speakBtn, { backgroundColor: colors.surface }]}
                  >
                    <Volume2 size={16} color={colors.primary} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </BentoCard>

        {/* Accessibility Controls */}
        <BentoCard
          variant="glass"
          padding="lg"
          style={[styles.a11yCard, isDesktop && styles.a11yCardDesktop]}
        >
          <View style={styles.cardLabelRow}>
            <Type size={18} color={colors.inclusion} />
            <ThemedText variant="h4" weight="bold">
              Accessibility Controls
            </ThemedText>
          </View>
          <ThemedText variant="caption" color="secondary">
            Instantly adapt typography size and contrast across all LuminaSign screens.
          </ThemedText>

          {/* Font Scaling */}
          <View style={styles.controlBlock}>
            <ThemedText variant="caption" weight="semibold">
              Font Scaling
            </ThemedText>
            <View style={styles.segmentRow}>
              {FONT_SCALE_OPTIONS.map((opt) => {
                const selected = fontScale === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setFontScale(opt.key)}
                    style={[
                      styles.segmentBtn,
                      {
                        backgroundColor: selected ? colors.primary : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <ThemedText
                      variant="caption"
                      weight="semibold"
                      style={{ color: selected ? '#FFFFFF' : colors.text }}
                    >
                      {opt.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* High-Contrast Toggle */}
          <View style={styles.controlBlock}>
            <ThemedText variant="caption" weight="semibold">
              Contrast & Surface Mode
            </ThemedText>
            <Pressable
              onPress={toggleHighContrast}
              style={[
                styles.toggleTile,
                {
                  backgroundColor: highContrast ? colors.inclusionSoft : colors.surface,
                  borderColor: highContrast ? colors.inclusion : colors.border,
                },
              ]}
            >
              <View style={styles.toggleLeft}>
                <Contrast size={18} color={highContrast ? colors.inclusion : colors.primary} />
                <View>
                  <ThemedText variant="caption" weight="semibold">
                    High-Contrast Mode
                  </ThemedText>
                  <ThemedText variant="small" color="secondary">
                    {highContrast ? 'WCAG AAA High Contrast Active' : 'Standard Warm Civic Palette'}
                  </ThemedText>
                </View>
              </View>
              <StatusBadge
                label={highContrast ? 'ON' : 'OFF'}
                tone={highContrast ? 'live' : 'neutral'}
              />
            </Pressable>

            <Pressable
              onPress={toggleTheme}
              style={[
                styles.toggleTile,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.toggleLeft}>
                <Activity size={18} color={colors.primary} />
                <View>
                  <ThemedText variant="caption" weight="semibold">
                    Color Theme
                  </ThemedText>
                  <ThemedText variant="small" color="secondary">
                    {isDark ? 'Dark Civic Slate Active' : 'Warm Ivory Canvas Active'}
                  </ThemedText>
                </View>
              </View>
              <StatusBadge label={isDark ? 'DARK' : 'LIGHT'} tone="processing" />
            </Pressable>
          </View>
        </BentoCard>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    maxWidth: 1200,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  headerCopy: {
    gap: 4,
  },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  telemetryGrid: {
    gap: Spacing.md,
  },
  telemetryGridRow: {
    flexDirection: 'row',
  },
  telemetryCard: {
    flex: 1,
    gap: 6,
  },
  cardLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  sectionTitleWrap: {
    gap: 2,
  },
  launchpadGrid: {
    gap: Spacing.md,
  },
  launchpadGridRow: {
    flexDirection: 'row',
  },
  launchCard: {
    flex: 1,
    gap: Spacing.sm,
    justifyContent: 'space-between',
  },
  launchIcon: {
    width: 42,
    height: 42,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBento: {
    gap: Spacing.md,
  },
  bottomBentoDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  feedCard: {
    gap: Spacing.md,
  },
  feedCardDesktop: {
    flex: 1.45,
  },
  a11yCard: {
    gap: Spacing.md,
  },
  a11yCardDesktop: {
    flex: 1,
  },
  feedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emptyFeed: {
    padding: Spacing.lg,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  feedList: {
    gap: Spacing.xs,
  },
  feedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  feedTextCol: {
    flex: 1,
    gap: 4,
  },
  feedMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  sourceChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  speakBtn: {
    width: 34,
    height: 34,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  controlBlock: {
    gap: Spacing.xs,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  toggleTile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: Spacing.sm,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
});
