import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, View, Platform, Pressable } from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { Camera, SwitchCamera, ShieldCheck, Circle, Square } from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useThemeContext';
import { Palette, Radii, Spacing, getElevationStyle } from '@/constants/theme';
import { apiClient, StopRecordingResponse } from '@/services/apiClient';
import ThemedText from './ThemedText';
import Button from './Button';
import StatusBadge from './ui/StatusBadge';
import ErrorBanner from './ui/ErrorBanner';

export interface FrameTelemetry {
  sessionId: string;
  frameNumber: number;
  letter: string | null;
}

interface CameraWithOverlayProps {
  onTextRecognized: (text: string | null) => void;
  onFrameProcessed?: (telemetry: FrameTelemetry) => void;
  onSessionChange?: (sessionId: string | null) => void;
  onSessionCompleted?: (summary: StopRecordingResponse) => void;
  isProcessing?: boolean;
  isRecording: boolean;
  onRecordingChange: (recording: boolean) => void;
}

const FRAME_CAPTURE_INTERVAL = 500;

export default function CameraWithOverlay({
  onTextRecognized,
  onFrameProcessed,
  onSessionChange,
  onSessionCompleted,
  isRecording,
  onRecordingChange,
}: CameraWithOverlayProps) {
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [frameCount, setFrameCount] = useState<number>(0);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);

  const sessionIdRef = useRef<string | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const frameTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isCapturingRef = useRef<boolean>(false);
  const cameraRef = useRef<any>(null);
  const recordingPulse = useSharedValue(1);
  const startSessionRef = useRef<() => Promise<void>>(async () => {});
  const stopSessionRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    if (isRecording) {
      recordingPulse.value = withRepeat(
        withSequence(
          withTiming(1.16, { duration: 850, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 850, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );

      void startSessionRef.current();
      setElapsedTime(0);
      timerIntervalRef.current = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    } else {
      cancelAnimation(recordingPulse);
      recordingPulse.value = withTiming(1);
      void stopSessionRef.current();
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }

    return () => {
      if (frameTimerRef.current) {
        clearInterval(frameTimerRef.current);
        frameTimerRef.current = null;
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [isRecording, recordingPulse]);

  const animatedRecordingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: recordingPulse.value }],
  }));

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const startNewRecordingSession = async () => {
    setIsConnecting(true);
    setCaptureError(null);
    setFrameCount(0);

    try {
      // Pre-flight reachability check required by backend pipeline
      await apiClient.listRecordings();

      const started = await apiClient.startRecording({
        deviceType: Platform.OS,
        cameraFacing: facing,
        timestamp: new Date().toISOString(),
      });

      sessionIdRef.current = started.session_id;
      setActiveSessionId(started.session_id);
      onSessionChange?.(started.session_id);

      frameTimerRef.current = setInterval(() => {
        void captureFrame();
      }, FRAME_CAPTURE_INTERVAL);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Unable to connect to the ASL recognition server (port 5050).';
      setCaptureError(msg);
      onRecordingChange(false);
    } finally {
      setIsConnecting(false);
    }
  };

  const stopCurrentRecordingSession = async () => {
    if (frameTimerRef.current) {
      clearInterval(frameTimerRef.current);
      frameTimerRef.current = null;
    }

    const activeId = sessionIdRef.current;
    sessionIdRef.current = null;
    setActiveSessionId(null);
    onSessionChange?.(null);

    if (!activeId) return;

    try {
      const summary = await apiClient.stopRecording(activeId);
      onSessionCompleted?.(summary);
    } catch (error) {
      console.warn('Failed to stop recording cleanly:', error);
    }
  };

  startSessionRef.current = startNewRecordingSession;
  stopSessionRef.current = stopCurrentRecordingSession;

  const captureFrame = async () => {
    if (!cameraRef.current || !isRecording || isCapturingRef.current) return;
    isCapturingRef.current = true;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.5,
        base64: true,
        exif: false,
        skipProcessing: true,
      });

      if (!photo?.base64) return;
      const sid = sessionIdRef.current ?? undefined;
      const result = await apiClient.processFrame(photo.base64, sid);

      const rawLabel = result?.letter;
      const validLabel =
        typeof rawLabel === 'string' && rawLabel.length === 1 && /^[0-9A-Z]$/.test(rawLabel)
          ? rawLabel
          : null;

      setFrameCount(result.frame_number + 1);
      onFrameProcessed?.({
        sessionId: result.session_id,
        frameNumber: result.frame_number,
        letter: validLabel,
      });
      onTextRecognized(validLabel);
    } catch (err) {
      setCaptureError(err instanceof Error ? err.message : 'Error capturing frame');
    } finally {
      isCapturingRef.current = false;
    }
  };

  if (!permission) {
    return (
      <View
        style={[
          styles.permissionContainer,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <ThemedText color="secondary">Checking camera permissions...</ThemedText>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View
        style={[
          styles.permissionContainer,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.onboardingIcon, { backgroundColor: colors.primarySoft }]}>
          <Camera size={32} color={colors.primaryDeep} />
        </View>
        <ThemedText variant="h3" weight="bold" style={styles.permissionText}>
          Enable Camera for Sign Translation
        </ThemedText>
        <ThemedText variant="caption" color="secondary" style={styles.permissionSubtext}>
          LuminaSign captures a frame every 500ms and sends it exclusively to your local Flask +
          MediaPipe backend to classify ASL gestures (0–9, A–Z).
        </ThemedText>
        <View style={[styles.privacyNote, { backgroundColor: colors.inclusionSoft, borderColor: colors.sage }]}>
          <ShieldCheck size={16} color={colors.inclusion} />
          <ThemedText variant="small" weight="semibold" style={{ color: colors.primaryDeep }}>
            Privacy-First Local Processing • No External Cloud Upload
          </ThemedText>
        </View>
        <Button
          title="Grant Camera Access"
          onPress={requestPermission}
          variant="primary"
          size="large"
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { borderColor: colors.border }]}>
      <CameraView style={styles.camera} facing={facing} ref={cameraRef}>
        <View style={styles.overlay}>
          {/* Top Camera HUD Bar */}
          <View style={styles.hudTop}>
            <View style={styles.hudBadges}>
              <StatusBadge
                label={
                  isConnecting
                    ? 'Starting Session...'
                    : isRecording
                      ? `REC • ${formatTime(elapsedTime)}`
                      : 'Camera Ready'
                }
                tone={isConnecting ? 'processing' : isRecording ? 'live' : 'neutral'}
                pulse={isRecording}
              />

              {activeSessionId && (
                <View style={[styles.metaPill, { backgroundColor: colors.glassSurface, borderColor: colors.border }]}>
                  <ThemedText variant="small" weight="semibold">
                    Session #{activeSessionId}
                  </ThemedText>
                </View>
              )}

              {isRecording && (
                <View style={[styles.metaPill, { backgroundColor: colors.glassSurface, borderColor: colors.border }]}>
                  <ThemedText variant="small" weight="semibold">
                    Frames: {frameCount}
                  </ThemedText>
                </View>
              )}
            </View>

            {isRecording && (
              <Animated.View style={[styles.liveRing, animatedRecordingStyle]}>
                <View style={[styles.liveDot, { backgroundColor: Palette.statusAlert }]} />
              </Animated.View>
            )}
          </View>

          {captureError && (
            <ErrorBanner
              message={captureError}
              tone="alert"
              onDismiss={() => setCaptureError(null)}
            />
          )}

          {/* Bottom Capture Controls */}
          <View style={styles.controls}>
            <Pressable
              style={[
                styles.recordButton,
                getElevationStyle('floating'),
                {
                  borderColor: isRecording ? Palette.statusAlert : '#FFFFFF',
                  backgroundColor: isRecording
                    ? 'rgba(200, 90, 83, 0.35)'
                    : 'rgba(74, 124, 155, 0.55)',
                },
              ]}
              onPress={() => {
                if (captureError && !isRecording) setCaptureError(null);
                onRecordingChange(!isRecording);
              }}
              accessibilityLabel={isRecording ? 'Stop live recognition' : 'Start live recognition'}
            >
              {isRecording ? (
                <Square size={24} color="#FFFFFF" fill="#FFFFFF" />
              ) : (
                <Circle size={28} color="#FFFFFF" />
              )}
            </Pressable>

            <Pressable
              style={[
                styles.controlButton,
                getElevationStyle('card'),
                { backgroundColor: colors.glassSurface, borderColor: colors.border },
              ]}
              onPress={() => setFacing((c) => (c === 'front' ? 'back' : 'front'))}
              accessibilityLabel="Switch camera facing"
            >
              <SwitchCamera size={22} color={colors.primaryDeep} />
            </Pressable>
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.blueDeepSlate,
    borderRadius: Radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
    minHeight: 360,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(19, 29, 36, 0.22)',
    padding: Spacing.md,
    justifyContent: 'space-between',
  },
  hudTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  hudBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.xs,
    flex: 1,
  },
  metaPill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  liveRing: {
    width: 24,
    height: 24,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: Radii.full,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.lg,
    paddingBottom: Spacing.xs,
  },
  controlButton: {
    width: 48,
    height: 48,
    borderRadius: Radii.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  recordButton: {
    width: 72,
    height: 72,
    borderRadius: Radii.full,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  permissionContainer: {
    flex: 1,
    minHeight: 360,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  onboardingIcon: {
    width: 68,
    height: 68,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  permissionText: {
    textAlign: 'center',
  },
  permissionSubtext: {
    textAlign: 'center',
    maxWidth: 420,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
    borderWidth: 1,
    marginVertical: Spacing.xs,
  },
});
