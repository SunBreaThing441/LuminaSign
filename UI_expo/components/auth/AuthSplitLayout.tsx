import React from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Pressable,
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Globe, GraduationCap, HeartHandshake, ShieldCheck } from 'lucide-react-native';
import { useTheme } from '@/hooks/useThemeContext';
import { BRAND, Palette, Radii, Spacing, getElevationStyle } from '@/constants/theme';
import BrandMark from '@/components/ui/BrandMark';
import ThemedText from '@/components/ThemedText';

interface AuthSplitLayoutProps {
  badgeText: string;
  headline: string;
  subheadline: string;
  children: React.ReactNode;
}

export default function AuthSplitLayout({
  badgeText,
  headline,
  subheadline,
  children,
}: AuthSplitLayoutProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isSplitScreen = width >= 900;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.canvas }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.layout, isSplitScreen && styles.layoutSplit]}>
          {/* Left Mission Panel (Serene Soft Blue / Muted Green UNESCO Panel) */}
          <View
            style={[
              styles.missionPanel,
              isSplitScreen ? styles.missionPanelSplit : styles.missionPanelCompact,
              {
                backgroundColor: Palette.blueDeepSlate,
              },
            ]}
          >
            <View style={styles.missionTop}>
              <Pressable
                onPress={() => router.push('/')}
                style={({ pressed }) => [
                  styles.backLink,
                  pressed && { opacity: 0.78 },
                ]}
              >
                <ArrowLeft size={16} color={Palette.blueMist} />
                <ThemedText variant="caption" weight="medium" style={{ color: Palette.blueMist }}>
                  Back to Civic Landing
                </ThemedText>
              </Pressable>

              <View style={styles.brandRow}>
                <BrandMark size="md" />
                <View style={[styles.missionPill, { backgroundColor: 'rgba(143, 179, 165, 0.22)' }]}>
                  <Globe size={13} color={Palette.greenSoftMint} />
                  <ThemedText variant="small" weight="semibold" style={{ color: Palette.greenSoftMint }}>
                    {badgeText}
                  </ThemedText>
                </View>
              </View>

              <ThemedText variant="h1" weight="bold" style={styles.missionTitle}>
                {headline}
              </ThemedText>
              <ThemedText variant="body" style={styles.missionSubtitle}>
                {subheadline}
              </ThemedText>
            </View>

            {isSplitScreen && (
              <View style={styles.pillars}>
                <View style={styles.pillarCard}>
                  <GraduationCap size={18} color={Palette.greenSoftMint} />
                  <View style={styles.pillarText}>
                    <ThemedText variant="caption" weight="semibold" style={{ color: '#FFFFFF' }}>
                      UN SDG 4 — Quality Education
                    </ThemedText>
                    <ThemedText variant="small" style={{ color: Palette.blueMist }}>
                      Real-time sign recognition feedback for inclusive learning environments.
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.pillarCard}>
                  <HeartHandshake size={18} color={Palette.greenSoftMint} />
                  <View style={styles.pillarText}>
                    <ThemedText variant="caption" weight="semibold" style={{ color: '#FFFFFF' }}>
                      UN SDG 10 — Reduced Inequalities
                    </ThemedText>
                    <ThemedText variant="small" style={{ color: Palette.blueMist }}>
                      Immediate voice & text bridging for civic services and community access.
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.pillarCard}>
                  <ShieldCheck size={18} color={Palette.greenSoftMint} />
                  <View style={styles.pillarText}>
                    <ThemedText variant="caption" weight="semibold" style={{ color: '#FFFFFF' }}>
                      Session-Protected Workspace
                    </ThemedText>
                    <ThemedText variant="small" style={{ color: Palette.blueMist }}>
                      Salted client-side credential verification with isolated user sessions.
                    </ThemedText>
                  </View>
                </View>
              </View>
            )}

            {isSplitScreen && (
              <ThemedText variant="small" style={styles.footerNote}>
                {BRAND.name} • {BRAND.sdgBadge}
              </ThemedText>
            )}
          </View>

          {/* Right Form Panel */}
          <ScrollView
            style={styles.formScroll}
            contentContainerStyle={styles.formScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View
              style={[
                styles.formCard,
                getElevationStyle('card'),
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {children}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  layout: {
    flex: 1,
  },
  layoutSplit: {
    flexDirection: 'row',
  },
  missionPanel: {
    padding: Spacing.xl,
    justifyContent: 'space-between',
    gap: Spacing.lg,
  },
  missionPanelSplit: {
    width: '44%',
    minWidth: 380,
  },
  missionPanelCompact: {
    paddingVertical: Spacing.lg,
  },
  missionTop: {
    gap: Spacing.md,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  brandRow: {
    gap: Spacing.sm,
    backgroundColor: 'rgba(249, 247, 244, 0.94)',
    padding: Spacing.md,
    borderRadius: Radii.md,
  },
  missionPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  missionTitle: {
    color: '#FFFFFF',
  },
  missionSubtitle: {
    color: Palette.blueMist,
  },
  pillars: {
    gap: Spacing.sm,
  },
  pillarCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: 'rgba(94, 140, 123, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(143, 179, 165, 0.35)',
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  pillarText: {
    flex: 1,
    gap: 2,
  },
  footerNote: {
    color: Palette.greenSoftMint,
    opacity: 0.9,
  },
  formScroll: {
    flex: 1,
  },
  formScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  formCard: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
});
