import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Check,
  Copy,
  Delete,
  Eraser,
  Save,
  Space,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import { useTheme } from '@/hooks/useThemeContext';
import { Radii, Spacing } from '@/constants/theme';
import { apiClient, StopRecordingResponse } from '@/services/apiClient';
import { useTranslation } from '@/context/TranslationContext';
import { speakText } from '@/utils/speech';
import { copyToClipboard } from '@/utils/clipboard';
import CameraWithOverlay, { FrameTelemetry } from '@/components/CameraWithOverlay';
import AnimatedTranslation from '@/components/AnimatedTranslation';
import BentoCard from '@/components/ui/BentoCard';
import StatusBadge from '@/components/ui/StatusBadge';
import StabilityProgressRing from '@/components/ui/StabilityProgressRing';
import Button from '@/components/Button';
import ThemedText from '@/components/ThemedText';

const STABILITY_FRAMES = 5;
const GAP_FRAMES = 12;

export default function TranslateScreen() {
  const { colors } = useTheme();
  const { addTranslation, currentTranslation, setCurrentTranslation } = useTranslation();
  const { width } = useWindowDimensions();
  const isSplitScreen = width >= 900;

  const [isRecording, setIsRecording] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [frameCount, setFrameCount] = useState<number>(0);
  const [candidateLetter, setCandidateLetter] = useState<string | null>(null);
  const [stabilityFrames, setStabilityFrames] = useState<number>(0);
  const [gapFrames, setGapFrames] = useState<number>(0);
  const [justLocked, setJustLocked] = useState<boolean>(false);

  const [speechEnabled, setSpeechEnabled] = useState<boolean>(true);
  const [autoTranslate, setAutoTranslate] = useState<boolean>(true);
  const [hapticEnabled, setHapticEnabled] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const stableRef = useRef({ last: '', count: 0, gap: 0 });
  const wordRef = useRef('');

  useEffect(() => {
    apiClient
      .fetchSettings()
      .then((map) => {
        if (map.speech_enabled !== undefined) setSpeechEnabled(map.speech_enabled === 'true');
        if (map.auto_translate !== undefined) setAutoTranslate(map.auto_translate === 'true');
        if (map.haptic_feedback !== undefined) setHapticEnabled(map.haptic_feedback === 'true');
      })
      .catch(() => {});
  }, []);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleToggleSpeechPref = () => {
    const next = !speechEnabled;
    setSpeechEnabled(next);
    apiClient.updateSettings({ speech_enabled: next }).catch(() => {});
  };

  const handleFrameProcessed = (telemetry: FrameTelemetry) => {
    setActiveSessionId(telemetry.sessionId);
    setFrameCount(telemetry.frameNumber + 1);
  };

  const handleSessionCompleted = (summary: StopRecordingResponse) => {
    showNotice(
      `Session #${summary.session_id} finalized (${summary.frame_count} frames in ${summary.duration_seconds.toFixed(1)}s).`
    );
  };

  const handleTextRecognized = (letter: string | null) => {
    const s = stableRef.current;

    if (letter) {
      if (letter === s.last) {
        s.count += 1;
      } else {
        s.last = letter;
        s.count = 1;
      }
      setCandidateLetter(letter);
      setStabilityFrames(Math.min(s.count, STABILITY_FRAMES));
    } else {
      s.count = 0;
      setCandidateLetter(null);
      setStabilityFrames(0);
    }

    if (letter && s.count === STABILITY_FRAMES) {
      wordRef.current += letter;
      setCurrentTranslation((t) => t + letter);
      addTranslation(letter, 'camera', activeSessionId ?? undefined);
      s.gap = 0;
      setGapFrames(0);
      setJustLocked(true);
      setTimeout(() => setJustLocked(false), 450);

      if (hapticEnabled && Platform.OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      return;
    }

    s.gap += 1;
    setGapFrames(Math.min(s.gap, GAP_FRAMES));
    if (s.gap === GAP_FRAMES && wordRef.current) {
      const completedWord = wordRef.current;
      wordRef.current = '';
      setCurrentTranslation((t) => t + ' ');
      if (speechEnabled && autoTranslate) {
        speakText(completedWord);
      }
    }
  };

  const handleSpeakSentence = () => {
    if (!currentTranslation.trim()) return;
    if (!speechEnabled) {
      showNotice('Voice output is muted. Enable Speech Output to hear audio.');
      return;
    }
    speakText(currentTranslation);
  };

  const handleInsertSpace = () => {
    wordRef.current = '';
    setCurrentTranslation((t) => (t.endsWith(' ') || t.length === 0 ? t : `${t} `));
  };

  const handleBackspace = () => {
    wordRef.current = wordRef.current.slice(0, -1);
    setCurrentTranslation((t) => t.slice(0, -1));
  };

  const handleClear = () => {
    wordRef.current = '';
    stableRef.current = { last: '', count: 0, gap: 0 };
    setStabilityFrames(0);
    setGapFrames(0);
    setCandidateLetter(null);
    setCurrentTranslation('');
  };

  const handleCopy = async () => {
    if (!currentTranslation.trim()) return;
    const ok = await copyToClipboard(currentTranslation);
    if (ok) {
      setCopied(true);
      showNotice('Translation copied to clipboard.');
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSaveSentence = () => {
    const trimmed = currentTranslation.trim();
    if (!trimmed) return;
    addTranslation(trimmed, 'camera_sentence', activeSessionId ?? undefined);
    showNotice('Full sentence saved to Translation History.');
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Studio Header */}
      <View style={styles.studioHeader}>
        <View style={styles.headerText}>
          <ThemedText variant="h1" weight="bold">
            Live AI Sign Translator
          </ThemedText>
          <ThemedText variant="caption" color="secondary">
            Real-time 500ms frame pipeline • 5-frame stability lock • 36 ASL classes (0–9, A–Z)
          </ThemedText>
        </View>

        <View style={styles.headerBadges}>
          <StatusBadge
            label={activeSessionId ? `Session #${activeSessionId}` : 'No Active Session'}
            tone={activeSessionId ? 'live' : 'neutral'}
            pulse={Boolean(activeSessionId)}
          />
          <StatusBadge
            label={`Frames: ${frameCount}`}
            tone={isRecording ? 'processing' : 'neutral'}
          />
          <Button
            title={speechEnabled ? 'TTS Active' : 'TTS Muted'}
            variant={speechEnabled ? 'inclusion' : 'secondary'}
            size="small"
            icon={
              speechEnabled ? (
                <Volume2 size={14} color="#FFFFFF" />
              ) : (
                <VolumeX size={14} color={colors.text} />
              )
            }
            onPress={handleToggleSpeechPref}
          />
        </View>
      </View>

      {statusNotice && (
        <BentoCard
          variant="muted"
          padding="sm"
          elevation="none"
          style={{ backgroundColor: colors.inclusionSoft, borderColor: colors.sage }}
        >
          <ThemedText variant="caption" weight="semibold" style={{ color: colors.primaryDeep }}>
            {statusNotice}
          </ThemedText>
        </BentoCard>
      )}

      {/* Split View: Camera HUD (Left) + Stream & Controls (Right) */}
      <View style={[styles.splitLayout, isSplitScreen && styles.splitLayoutWide]}>
        <View style={[styles.cameraCol, isSplitScreen && styles.cameraColWide]}>
          <CameraWithOverlay
            onTextRecognized={handleTextRecognized}
            onFrameProcessed={handleFrameProcessed}
            onSessionChange={(sid) => {
              setActiveSessionId(sid);
              if (sid) {
                setFrameCount(0);
              }
            }}
            onSessionCompleted={handleSessionCompleted}
            isRecording={isRecording}
            onRecordingChange={setIsRecording}
          />
        </View>

        <View style={[styles.streamCol, isSplitScreen && styles.streamColWide]}>
          {/* Stability Progress Ring Telemetry Card */}
          <BentoCard variant="elevated" padding="lg" style={styles.stabilityCard}>
            <StabilityProgressRing
              currentFrames={stabilityFrames}
              targetFrames={STABILITY_FRAMES}
              candidateLetter={candidateLetter}
              isLocked={justLocked}
            />

            <View style={styles.stabilityMeta}>
              <ThemedText variant="h4" weight="bold">
                {justLocked
                  ? 'Gesture Locked'
                  : candidateLetter
                    ? `Stabilizing "${candidateLetter}"`
                    : isRecording
                      ? 'Waiting for Hand Sign...'
                      : 'Translator Standby'}
              </ThemedText>
              <ThemedText variant="caption" color="secondary">
                Holds for {STABILITY_FRAMES} consecutive frames (~2.5s) to lock a character. Pause{' '}
                {GAP_FRAMES} silent frames for an automatic space.
              </ThemedText>

              {/* Gap progress bar */}
              <View style={styles.gapWrap}>
                <View style={styles.gapLabelRow}>
                  <ThemedText variant="small" color="secondary">
                    Word Space Gap
                  </ThemedText>
                  <ThemedText variant="small" weight="semibold" color="secondary">
                    {gapFrames}/{GAP_FRAMES}
                  </ThemedText>
                </View>
                <View style={[styles.gapTrack, { backgroundColor: colors.surfaceMuted }]}>
                  <View
                    style={[
                      styles.gapFill,
                      {
                        width: `${Math.round((gapFrames / GAP_FRAMES) * 100)}%`,
                        backgroundColor: colors.inclusion,
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          </BentoCard>

          {/* Live Translation Stream & Controls */}
          <BentoCard variant="elevated" padding="lg" style={styles.outputCard}>
            <View style={styles.outputTop}>
              <ThemedText variant="h3" weight="bold">
                Live Translation Stream
              </ThemedText>
              <Button
                title="Speak Sentence"
                variant={speechEnabled ? 'inclusion' : 'secondary'}
                size="small"
                disabled={!currentTranslation.trim()}
                icon={<Volume2 size={15} color={speechEnabled ? '#FFFFFF' : colors.text} />}
                onPress={handleSpeakSentence}
              />
            </View>

            {currentTranslation ? (
              <AnimatedTranslation text={currentTranslation} />
            ) : (
              <View
                style={[
                  styles.emptyOutput,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <ThemedText color="secondary" style={styles.emptyText}>
                  {isRecording
                    ? 'Hold an ASL sign steady in front of the camera to lock letters into the stream...'
                    : 'Press the capture button on the camera HUD to begin recognition.'}
                </ThemedText>
              </View>
            )}

            {/* Manual Editing & Utility Controls */}
            <View style={styles.controlGrid}>
              <Button
                title="Space"
                variant="secondary"
                size="small"
                icon={<Space size={15} color={colors.text} />}
                onPress={handleInsertSpace}
                style={styles.toolBtn}
              />
              <Button
                title="Backspace"
                variant="secondary"
                size="small"
                disabled={!currentTranslation}
                icon={<Delete size={15} color={colors.text} />}
                onPress={handleBackspace}
                style={styles.toolBtn}
              />
              <Button
                title={copied ? 'Copied!' : 'Copy'}
                variant="outline"
                size="small"
                disabled={!currentTranslation.trim()}
                icon={
                  copied ? (
                    <Check size={15} color={colors.inclusion} />
                  ) : (
                    <Copy size={15} color={colors.primaryDeep} />
                  )
                }
                onPress={() => void handleCopy()}
                style={styles.toolBtn}
              />
              <Button
                title="Save Phrase"
                variant="primary"
                size="small"
                disabled={!currentTranslation.trim()}
                icon={<Save size={15} color="#FFFFFF" />}
                onPress={handleSaveSentence}
                style={styles.toolBtn}
              />
              <Button
                title="Clear"
                variant="danger"
                size="small"
                disabled={!currentTranslation}
                icon={<Eraser size={15} color="#FFFFFF" />}
                onPress={handleClear}
                style={styles.toolBtn}
              />
            </View>
          </BentoCard>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    maxWidth: 1240,
    width: '100%',
    alignSelf: 'center',
    flexGrow: 1,
  },
  studioHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerText: {
    gap: 2,
    flex: 1,
    minWidth: 240,
  },
  headerBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  splitLayout: {
    flex: 1,
    gap: Spacing.md,
  },
  splitLayoutWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  cameraCol: {
    minHeight: 380,
  },
  cameraColWide: {
    flex: 1.15,
    minHeight: 520,
  },
  streamCol: {
    gap: Spacing.md,
  },
  streamColWide: {
    flex: 1,
    justifyContent: 'space-between',
  },
  stabilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  stabilityMeta: {
    flex: 1,
    gap: 6,
  },
  gapWrap: {
    gap: 4,
    marginTop: 4,
  },
  gapLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gapTrack: {
    height: 6,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  gapFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  outputCard: {
    flex: 1,
    gap: Spacing.md,
    justifyContent: 'space-between',
  },
  outputTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  emptyOutput: {
    flex: 1,
    minHeight: 140,
    borderRadius: Radii.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  emptyText: {
    textAlign: 'center',
  },
  controlGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  toolBtn: {
    flexGrow: 1,
    minWidth: 96,
  },
});
