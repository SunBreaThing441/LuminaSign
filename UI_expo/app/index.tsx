import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Cpu,
  Globe,
  GraduationCap,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Volume2,
} from 'lucide-react-native';
import { useTheme } from '@/hooks/useThemeContext';
import { useAuth } from '@/context/AuthContext';
import { apiClient, ConnectionSnapshot } from '@/services/apiClient';
import { BRAND, Breakpoints, Palette, Radii, Spacing } from '@/constants/theme';
import BrandMark from '@/components/ui/BrandMark';
import BentoCard from '@/components/ui/BentoCard';
import StatusBadge from '@/components/ui/StatusBadge';
import Button from '@/components/Button';
import ThemedText from '@/components/ThemedText';

export default function CivicLandingScreen() {
  const { colors } = useTheme();
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= Breakpoints.tablet;
  const isDesktop = width >= Breakpoints.desktop;

  const [connection, setConnection] = useState<ConnectionSnapshot | null>(null);

  useEffect(() => {
    const unsubscribe = apiClient.subscribeHealthMonitor(setConnection, 15_000);
    return unsubscribe;
  }, []);

  const backendOnline = connection?.state === 'online';
  const healthCounts = connection?.health?.counts;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.canvas }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          {/* Top Civic Header */}
          <View style={styles.navbar}>
            <BrandMark size="md" />
            <View style={styles.navRight}>
              <StatusBadge
                label={
                  connection === null
                    ? 'Probing AI & MediaPipe Engine...'
                    : backendOnline
                      ? `AI Engine & MediaPipe Ready • ${connection.latencyMs ?? 0}ms`
                      : 'AI Engine Standby (Offline)'
                }
                tone={connection === null ? 'processing' : backendOnline ? 'live' : 'warning'}
                pulse={backendOnline}
              />

              {isAuthenticated ? (
                <Button
                  title={`Workspace (${user?.name?.split(' ')[0] || 'Open'})`}
                  variant="primary"
                  size="small"
                  icon={<ArrowRight size={15} color="#FFFFFF" />}
                  iconPosition="right"
                  onPress={() => router.push('/dashboard')}
                />
              ) : (
                <View style={styles.navButtons}>
                  <Button
                    title="Launch Protected Workspace"
                    variant="primary"
                    size="small"
                    onPress={() => router.push('/login')}
                  />
                  <Button
                    title="Create Civic Account"
                    variant="outline"
                    size="small"
                    onPress={() => router.push('/register')}
                  />
                </View>
              )}
            </View>
          </View>

          {/* Hero Bento Section */}
          <View style={[styles.heroGrid, isDesktop && styles.heroGridDesktop]}>
            <BentoCard
              variant="elevated"
              padding="xl"
              elevation="card"
              style={[styles.heroPrimary, isDesktop && styles.heroPrimaryDesktop]}
            >
              <View
                style={[
                  styles.sdgPill,
                  { backgroundColor: colors.inclusionSoft, borderColor: colors.sage },
                ]}
              >
                <Globe size={14} color={colors.inclusion} />
                <ThemedText variant="small" weight="semibold" style={{ color: colors.primaryDeep }}>
                  {BRAND.sdgBadge}
                </ThemedText>
              </View>

              <ThemedText variant="display" weight="bold" style={styles.heroHeadline}>
                A Universal, Zero-Barrier AI Sign-to-Speech Bridge.
              </ThemedText>

              <ThemedText variant="body" color="secondary" style={styles.heroLead}>
                {BRAND.name} empowers classrooms, civic counters, hospitals, and community spaces
                with instant ASL hand-keypoint translation, high-clarity speech synthesis, and
                privacy-first local AI processing.
              </ThemedText>

              <View style={styles.ctaRow}>
                <Button
                  title={isAuthenticated ? 'Enter Protected Workspace' : 'Launch Protected Workspace'}
                  variant="primary"
                  size="large"
                  icon={<ArrowRight size={18} color="#FFFFFF" />}
                  iconPosition="right"
                  onPress={() => router.push(isAuthenticated ? '/dashboard' : '/login')}
                />
                <Button
                  title="Create Civic Account"
                  variant="inclusion"
                  size="large"
                  onPress={() => router.push('/register')}
                />
              </View>

              {/* Live Engine Telemetry Strip */}
              <View
                style={[
                  styles.telemetryStrip,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <View style={styles.telemetryItem}>
                  <ThemedText variant="small" color="secondary">
                    Engine Status
                  </ThemedText>
                  <ThemedText variant="caption" weight="bold" style={{ color: backendOnline ? colors.live : colors.warning }}>
                    {backendOnline ? 'ONLINE (Flask + MediaPipe)' : 'STANDBY'}
                  </ThemedText>
                </View>
                <View style={[styles.telemetryDivider, { backgroundColor: colors.border }]} />
                <View style={styles.telemetryItem}>
                  <ThemedText variant="small" color="secondary">
                    Model Coverage
                  </ThemedText>
                  <ThemedText variant="caption" weight="bold">
                    36 ASL Classes (0–9, A–Z)
                  </ThemedText>
                </View>
                <View style={[styles.telemetryDivider, { backgroundColor: colors.border }]} />
                <View style={styles.telemetryItem}>
                  <ThemedText variant="small" color="secondary">
                    Civic Knowledge Base
                  </ThemedText>
                  <ThemedText variant="caption" weight="bold">
                    {healthCounts
                      ? `${healthCounts.quick_phrases} Phrases • ${healthCounts.translations} Logs`
                      : 'Local SQLite Ready'}
                  </ThemedText>
                </View>
              </View>
            </BentoCard>

            {/* Right Hero Column: UNESCO SDG Pillars */}
            <View style={[styles.heroSide, isDesktop && styles.heroSideDesktop]}>
              <BentoCard
                variant="accent"
                padding="lg"
                elevation="subtle"
                style={styles.sdgCard}
              >
                <View style={styles.sdgHeader}>
                  <View style={[styles.sdgIcon, { backgroundColor: colors.surface }]}>
                    <GraduationCap size={20} color={colors.primaryDeep} />
                  </View>
                  <View style={styles.sdgTitleWrap}>
                    <ThemedText variant="small" weight="bold" style={{ color: colors.primaryDeep }}>
                      UNESCO SDG 4
                    </ThemedText>
                    <ThemedText variant="h4" weight="bold">
                      Quality Education
                    </ThemedText>
                  </View>
                </View>
                <ThemedText variant="caption" color="secondary">
                  Equips educators and deaf or hard-of-hearing students with real-time visual
                  gesture feedback and accessible classroom transcripts.
                </ThemedText>
              </BentoCard>

              <BentoCard
                variant="elevated"
                padding="lg"
                elevation="subtle"
                style={[
                  styles.sdgCard,
                  { backgroundColor: colors.inclusionSoft, borderColor: colors.sage },
                ]}
              >
                <View style={styles.sdgHeader}>
                  <View style={[styles.sdgIcon, { backgroundColor: colors.surface }]}>
                    <HeartHandshake size={20} color={colors.inclusion} />
                  </View>
                  <View style={styles.sdgTitleWrap}>
                    <ThemedText variant="small" weight="bold" style={{ color: colors.inclusion }}>
                      UNESCO SDG 10
                    </ThemedText>
                    <ThemedText variant="h4" weight="bold">
                      Reduced Inequalities
                    </ThemedText>
                  </View>
                </View>
                <ThemedText variant="caption" color="secondary">
                  Removes communication barriers at municipal offices, transit hubs, healthcare
                  desks, and civic gatherings.
                </ThemedText>
              </BentoCard>
            </View>
          </View>

          {/* UNESCO Impact Bento Grid (4 Core Pillars) */}
          <View style={styles.sectionHeader}>
            <ThemedText variant="h2" weight="bold">
              UNESCO Impact Architecture
            </ThemedText>
            <ThemedText variant="caption" color="secondary">
              Engineered for human dignity, WCAG AAA clarity, and zero-cloud privacy.
            </ThemedText>
          </View>

          <View style={[styles.bentoGrid, isWide && styles.bentoGridWide]}>
            <BentoCard variant="elevated" padding="lg" elevation="subtle" style={styles.impactCard}>
              <View style={[styles.impactIcon, { backgroundColor: colors.primarySoft }]}>
                <Cpu size={22} color={colors.primaryDeep} />
              </View>
              <ThemedText variant="h4" weight="bold">
                Real-Time ASL Keypoint Recognition
              </ThemedText>
              <ThemedText variant="caption" color="secondary">
                Extracts 21 normalized 3D hand landmarks via MediaPipe Hands and classifies all 36
                alphanumeric ASL gestures (0–9, A–Z) with frame stabilization.
              </ThemedText>
            </BentoCard>

            <BentoCard variant="elevated" padding="lg" elevation="subtle" style={styles.impactCard}>
              <View style={[styles.impactIcon, { backgroundColor: colors.inclusionSoft }]}>
                <GraduationCap size={22} color={colors.inclusion} />
              </View>
              <ThemedText variant="h4" weight="bold">
                Inclusive Classroom & Public Service Access
              </ThemedText>
              <ThemedText variant="caption" color="secondary">
                Purpose-built for schools, libraries, and municipal front desks with high-contrast
                typography, scalable fonts, and categorized civic phraseboards.
              </ThemedText>
            </BentoCard>
          </View>

          <View style={[styles.bentoGrid, isWide && styles.bentoGridWide]}>
            <BentoCard variant="elevated" padding="lg" elevation="subtle" style={styles.impactCard}>
              <View style={[styles.impactIcon, { backgroundColor: colors.inclusionSoft }]}>
                <Volume2 size={22} color={colors.inclusion} />
              </View>
              <ThemedText variant="h4" weight="bold">
                Instant Speech Synthesis
              </ThemedText>
              <ThemedText variant="caption" color="secondary">
                Converts recognized signs and curated quick phrases into clear spoken audio at the
                tap of a button, closing the loop between visual and auditory communication.
              </ThemedText>
            </BentoCard>

            <BentoCard variant="elevated" padding="lg" elevation="subtle" style={styles.impactCard}>
              <View style={[styles.impactIcon, { backgroundColor: colors.primarySoft }]}>
                <Lock size={22} color={colors.primaryDeep} />
              </View>
              <ThemedText variant="h4" weight="bold">
                Privacy-First Local Processing
              </ThemedText>
              <ThemedText variant="caption" color="secondary">
                All camera frames, ML inference, and SQLite translation histories remain inside your
                local host environment—never sent to third-party cloud trackers.
              </ThemedText>
            </BentoCard>
          </View>

          {/* Footer Bar */}
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <View style={styles.footerLeft}>
              <ShieldCheck size={16} color={colors.inclusion} />
              <ThemedText variant="small" color="secondary">
                {BRAND.name} v{BRAND.version} • {BRAND.tagline}
              </ThemedText>
            </View>
            <ThemedText variant="small" color="secondary">
              Palette: Soft Civic Slate ({Palette.bluePrimary}) & Inclusion Sage ({Palette.greenPrimary})
            </ThemedText>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
  },
  container: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  navbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  navRight: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  navButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  heroGrid: {
    gap: Spacing.md,
  },
  heroGridDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  heroPrimary: {
    gap: Spacing.md,
  },
  heroPrimaryDesktop: {
    flex: 1.6,
  },
  heroSide: {
    gap: Spacing.md,
  },
  heroSideDesktop: {
    flex: 1,
  },
  sdgPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  heroHeadline: {
    marginTop: 2,
  },
  heroLead: {
    maxWidth: 660,
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  telemetryStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  telemetryItem: {
    gap: 2,
    minWidth: 140,
  },
  telemetryDivider: {
    width: 1,
    height: 28,
  },
  sdgCard: {
    flex: 1,
    gap: Spacing.sm,
    justifyContent: 'center',
  },
  sdgHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sdgIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sdgTitleWrap: {
    gap: 1,
  },
  sectionHeader: {
    gap: 4,
    marginTop: Spacing.xs,
  },
  bentoGrid: {
    gap: Spacing.md,
  },
  bentoGridWide: {
    flexDirection: 'row',
  },
  impactCard: {
    flex: 1,
    gap: Spacing.xs,
  },
  impactIcon: {
    width: 42,
    height: 42,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  footer: {
    borderTopWidth: 1,
    paddingTop: Spacing.md,
    marginTop: Spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
