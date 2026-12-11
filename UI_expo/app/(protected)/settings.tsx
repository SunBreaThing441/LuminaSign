import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  Switch,
  ScrollView,
  Pressable,
  Platform,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import {
  Activity,
  Contrast,
  Database,
  Moon,
  RefreshCw,
  Server,
  Smartphone,
  Sun,
  Type,
  Volume2,
} from 'lucide-react-native';
import { FontScalePreset, useTheme } from '@/hooks/useThemeContext';
import { apiClient, ConnectionSnapshot, SERVER_URL } from '@/services/apiClient';
import { BRAND, Breakpoints, Palette, Radii, Spacing } from '@/constants/theme';
import BentoCard from '@/components/ui/BentoCard';
import BrandMark from '@/components/ui/BrandMark';
import StatusBadge from '@/components/ui/StatusBadge';
import ErrorBanner from '@/components/ui/ErrorBanner';
import Button from '@/components/Button';
import ThemedText from '@/components/ThemedText';

const FONT_SCALE_OPTIONS: { key: FontScalePreset; label: string }[] = [
  { key: 'normal', label: 'Normal (100%)' },
  { key: 'large', label: 'Large (115%)' },
  { key: 'xl', label: 'XL (130%)' },
];

type BackendSettingKey = 'speech_enabled' | 'auto_translate' | 'haptic_feedback';

export default function SettingsScreen() {
  const {
    colors,
    isDark,
    toggleTheme,
    fontScale,
    setFontScale,
    highContrast,
    toggleHighContrast,
  } = useTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= Breakpoints.tablet;

  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [hapticFeedback, setHapticFeedback] = useState(true);
  const [hydratingSettings, setHydratingSettings] = useState(true);
  const [savingKey, setSavingKey] = useState<BackendSettingKey | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [diagnostics, setDiagnostics] = useState<ConnectionSnapshot | null>(null);
  const [probing, setProbing] = useState(false);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((curr) => (curr === message ? null : curr));
    }, 2400);
  };

  const runDiagnostics = useCallback(async () => {
    setProbing(true);
    const snapshot = await apiClient.probeConnection();
    setDiagnostics(snapshot);
    setProbing(false);
  }, []);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      setHydratingSettings(true);
      setError(null);
      try {
        const [settingsMap, snapshot] = await Promise.all([
          apiClient.fetchSettings(),
          apiClient.probeConnection(),
        ]);
        if (!active) return;
        if (settingsMap.speech_enabled !== undefined) {
          setSpeechEnabled(settingsMap.speech_enabled === 'true');
        }
        if (settingsMap.auto_translate !== undefined) {
          setAutoTranslate(settingsMap.auto_translate === 'true');
        }
        if (settingsMap.haptic_feedback !== undefined) {
          setHapticFeedback(settingsMap.haptic_feedback === 'true');
        }
        setDiagnostics(snapshot);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to hydrate settings from backend.'
          );
        }
      } finally {
        if (active) {
          setHydratingSettings(false);
        }
      }
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleBackendSetting = async (
    key: BackendSettingKey,
    label: string,
    currentVal: boolean,
    setter: (v: boolean) => void
  ) => {
    const nextVal = !currentVal;
    setError(null);
    setSavingKey(key);
    // Optimistic UI update
    setter(nextVal);

    try {
      const updated = await apiClient.updateSettings({ [key]: nextVal });
      if (updated[key] !== undefined) {
        setter(updated[key] === 'true');
      }
      showToast(`${label} ${nextVal ? 'enabled' : 'disabled'} and persisted to SQLite.`);
    } catch (err) {
      // Roll back optimistic state on error
      setter(currentVal);
      setError(
        err instanceof Error ? err.message : `Failed to persist ${label} to backend.`
      );
    } finally {
      setSavingKey(null);
    }
  };

  const backendOnline = diagnostics?.state === 'online';

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <ThemedText variant="h1" weight="bold">
            Accessibility & System Settings
          </ThemedText>
          <ThemedText variant="caption" color="secondary">
            Backend preferences persist immediately to SQLite via PUT /settings.
          </ThemedText>
        </View>
        {hydratingSettings && <ActivityIndicator size="small" color={colors.primary} />}
      </View>

      {error && (
        <ErrorBanner message={error} tone="alert" onDismiss={() => setError(null)} />
      )}

      {toastMessage && (
        <BentoCard
          variant="muted"
          padding="sm"
          elevation="none"
          style={{ backgroundColor: colors.inclusionSoft, borderColor: colors.sage }}
        >
          <ThemedText variant="caption" weight="semibold" style={{ color: colors.primaryDeep }}>
            {toastMessage}
          </ThemedText>
        </BentoCard>
      )}

      <View style={[styles.bentoGrid, isWide && styles.bentoGridWide]}>
        {/* Backend Persisted Settings */}
        <BentoCard variant="elevated" padding="lg" style={styles.columnCard}>
          <View style={styles.cardHeader}>
            <Database size={18} color={colors.inclusion} />
            <ThemedText variant="h4" weight="bold">
              Translation Engine Preferences
            </ThemedText>
          </View>

          <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
            <View style={styles.settingLabelContainer}>
              <Volume2 size={20} color={colors.inclusion} />
              <View style={styles.labelCopy}>
                <ThemedText variant="body" weight="semibold">
                  Speech Output
                </ThemedText>
                <ThemedText variant="small" color="secondary">
                  Key: speech_enabled • Speak translations aloud via TTS
                </ThemedText>
              </View>
            </View>
            <Switch
              value={speechEnabled}
              disabled={savingKey === 'speech_enabled'}
              onValueChange={() =>
                void handleToggleBackendSetting(
                  'speech_enabled',
                  'Speech Output',
                  speechEnabled,
                  setSpeechEnabled
                )
              }
              trackColor={{ false: Palette.warmBorder, true: colors.inclusion }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
            <View style={styles.settingLabelContainer}>
              <Activity size={20} color={colors.primary} />
              <View style={styles.labelCopy}>
                <ThemedText variant="body" weight="semibold">
                  Auto-Translate
                </ThemedText>
                <ThemedText variant="small" color="secondary">
                  Key: auto_translate • Auto-speak completed words on pause
                </ThemedText>
              </View>
            </View>
            <Switch
              value={autoTranslate}
              disabled={savingKey === 'auto_translate'}
              onValueChange={() =>
                void handleToggleBackendSetting(
                  'auto_translate',
                  'Auto-Translate',
                  autoTranslate,
                  setAutoTranslate
                )
              }
              trackColor={{ false: Palette.warmBorder, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.settingItemLast}>
            <View style={styles.settingLabelContainer}>
              <Smartphone size={20} color={colors.primary} />
              <View style={styles.labelCopy}>
                <ThemedText variant="body" weight="semibold">
                  Haptic Feedback
                </ThemedText>
                <ThemedText variant="small" color="secondary">
                  Key: haptic_feedback • Tactile pulse when a sign locks
                </ThemedText>
              </View>
            </View>
            <Switch
              value={hapticFeedback}
              disabled={savingKey === 'haptic_feedback'}
              onValueChange={() =>
                void handleToggleBackendSetting(
                  'haptic_feedback',
                  'Haptic Feedback',
                  hapticFeedback,
                  setHapticFeedback
                )
              }
              trackColor={{ false: Palette.warmBorder, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </BentoCard>

        {/* Local UI Accessibility Preferences */}
        <BentoCard variant="elevated" padding="lg" style={styles.columnCard}>
          <View style={styles.cardHeader}>
            <Type size={18} color={colors.primary} />
            <ThemedText variant="h4" weight="bold">
              Local Accessibility & Appearance
            </ThemedText>
          </View>

          <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
            <View style={styles.settingLabelContainer}>
              {isDark ? (
                <Moon size={20} color={colors.primary} />
              ) : (
                <Sun size={20} color={colors.primary} />
              )}
              <View style={styles.labelCopy}>
                <ThemedText variant="body" weight="semibold">
                  Dark Civic Slate Theme
                </ThemedText>
                <ThemedText variant="small" color="secondary">
                  Switch between Warm Ivory (#F9F7F4) and Dark Slate
                </ThemedText>
              </View>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: Palette.warmBorder, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
            <View style={styles.settingLabelContainer}>
              <Contrast size={20} color={colors.inclusion} />
              <View style={styles.labelCopy}>
                <ThemedText variant="body" weight="semibold">
                  High-Contrast Mode
                </ThemedText>
                <ThemedText variant="small" color="secondary">
                  Maximum WCAG AAA text & border contrast
                </ThemedText>
              </View>
            </View>
            <Switch
              value={highContrast}
              onValueChange={toggleHighContrast}
              trackColor={{ false: Palette.warmBorder, true: colors.inclusion }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.fontBlock}>
            <ThemedText variant="caption" weight="semibold">
              Font Size Scale
            </ThemedText>
            <View style={styles.scaleRow}>
              {FONT_SCALE_OPTIONS.map((opt) => {
                const selected = fontScale === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setFontScale(opt.key)}
                    style={[
                      styles.scaleBtn,
                      {
                        backgroundColor: selected ? colors.primary : colors.surfaceMuted,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <ThemedText
                      variant="small"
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
        </BentoCard>
      </View>

      {/* Live Backend Diagnostics Card */}
      <BentoCard variant="glass" padding="lg" style={styles.diagnosticsCard}>
        <View style={styles.diagHeader}>
          <View style={styles.cardHeader}>
            <Server size={18} color={backendOnline ? colors.live : colors.alert} />
            <ThemedText variant="h4" weight="bold">
              Backend Diagnostics (GET /health)
            </ThemedText>
          </View>

          <View style={styles.diagActions}>
            <StatusBadge
              label={
                diagnostics === null
                  ? 'Checking...'
                  : backendOnline
                    ? `ONLINE • ${diagnostics.latencyMs ?? 0}ms`
                    : 'OFFLINE'
              }
              tone={diagnostics === null ? 'processing' : backendOnline ? 'live' : 'alert'}
              pulse={backendOnline}
            />
            <Button
              title="Run Health Probe"
              variant="secondary"
              size="small"
              loading={probing}
              icon={<RefreshCw size={14} color={colors.text} />}
              onPress={() => void runDiagnostics()}
            />
          </View>
        </View>

        <View style={styles.diagGrid}>
          <View style={[styles.diagTile, { backgroundColor: colors.surfaceMuted }]}>
            <ThemedText variant="small" color="secondary">
              API Endpoint
            </ThemedText>
            <ThemedText variant="caption" weight="semibold">
              {SERVER_URL}
            </ThemedText>
          </View>

          <View style={[styles.diagTile, { backgroundColor: colors.surfaceMuted }]}>
            <ThemedText variant="small" color="secondary">
              Round-Trip Latency
            </ThemedText>
            <ThemedText variant="caption" weight="semibold">
              {diagnostics?.latencyMs !== null && diagnostics?.latencyMs !== undefined
                ? `${diagnostics.latencyMs} ms`
                : '—'}
            </ThemedText>
          </View>

          <View style={[styles.diagTile, { backgroundColor: colors.surfaceMuted }]}>
            <ThemedText variant="small" color="secondary">
              SQLite Record Counts
            </ThemedText>
            <ThemedText variant="caption" weight="semibold">
              {diagnostics?.health
                ? `${diagnostics.health.counts.translations} translations • ${diagnostics.health.counts.recording_sessions} sessions • ${diagnostics.health.counts.quick_phrases} phrases`
                : 'Unavailable'}
            </ThemedText>
          </View>

          <View style={[styles.diagTile, { backgroundColor: colors.surfaceMuted }]}>
            <ThemedText variant="small" color="secondary">
              Database Path
            </ThemedText>
            <ThemedText variant="caption" weight="semibold" numberOfLines={1}>
              {diagnostics?.health?.database_path || '—'}
            </ThemedText>
          </View>
        </View>
      </BentoCard>

      <BentoCard variant="muted" padding="md" elevation="subtle">
        <BrandMark size="sm" showTagline showSdgBadge />
        <ThemedText variant="small" color="secondary" style={styles.versionText}>
          {BRAND.name} v{BRAND.version}
        </ThemedText>
      </BentoCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    maxWidth: 1200,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerCopy: {
    gap: 4,
    flex: 1,
  },
  bentoGrid: {
    gap: Spacing.md,
  },
  bentoGridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  columnCard: {
    flex: 1,
    gap: Spacing.xs,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: 4,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  settingItemLast: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  settingLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: Spacing.sm,
  },
  labelCopy: {
    flex: 1,
    gap: 1,
  },
  fontBlock: {
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  scaleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  scaleBtn: {
    flex: 1,
    minWidth: 92,
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  diagnosticsCard: {
    gap: Spacing.md,
  },
  diagHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  diagActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  diagGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  diagTile: {
    flex: 1,
    minWidth: 210,
    padding: Spacing.md,
    borderRadius: Radii.md,
    gap: 3,
  },
  versionText: {
    marginTop: Spacing.sm,
  },
});
