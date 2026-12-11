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
import {
  Activity,
  Award,
  Building2,
  Calendar,
  LogOut,
  Mail,
  MessageSquare,
  Pencil,
  Radio,
  ShieldCheck,
  Video,
} from 'lucide-react-native';
import {
  CivicRole,
  PreferredCommunicationMode,
  useAuth,
} from '@/context/AuthContext';
import { useTheme } from '@/hooks/useThemeContext';
import { apiClient, HealthResponse, RecordingSession } from '@/services/apiClient';
import { Breakpoints, Radii, Spacing } from '@/constants/theme';
import BentoCard from '@/components/ui/BentoCard';
import StatusBadge from '@/components/ui/StatusBadge';
import InputField from '@/components/ui/InputField';
import ErrorBanner from '@/components/ui/ErrorBanner';
import ConfirmModal from '@/components/ui/ConfirmModal';
import Button from '@/components/Button';
import ThemedText from '@/components/ThemedText';

const ROLES: CivicRole[] = [
  'Educator',
  'Civic Interpreter',
  'Community Member',
  'Accessibility Coordinator',
];

const MODES: PreferredCommunicationMode[] = [
  'ASL + Voice Output',
  'ASL Text Only',
  'Quick Phrases + Audio',
];

export default function ProfileScreen() {
  const { colors } = useTheme();
  const { user, session, updateProfile, logout } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= Breakpoints.tablet;

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [recordings, setRecordings] = useState<RecordingSession[]>([]);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [loadingActivity, setLoadingActivity] = useState(true);

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user?.name ?? '');
  const [editOrg, setEditOrg] = useState(user?.organization ?? '');
  const [editRole, setEditRole] = useState<CivicRole>(user?.role ?? 'Educator');
  const [editMode, setEditMode] = useState<PreferredCommunicationMode>(
    user?.preferredMode ?? 'ASL + Voice Output'
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    if (user) {
      setEditName(user.name);
      setEditOrg(user.organization ?? '');
      setEditRole(user.role);
      setEditMode(user.preferredMode);
    }
  }, [user]);

  const loadAccountActivity = useCallback(async () => {
    setLoadingActivity(true);
    setActivityError(null);
    try {
      const [healthRes, recsRes] = await Promise.all([
        apiClient.checkHealth(),
        apiClient.listRecordings(),
      ]);
      setHealth(healthRes);
      setRecordings(recsRes);
    } catch (err) {
      setActivityError(
        err instanceof Error ? err.message : 'Unable to fetch backend activity summary'
      );
    } finally {
      setLoadingActivity(false);
    }
  }, []);

  useEffect(() => {
    void loadAccountActivity();
  }, [loadAccountActivity]);

  const totalFrames = recordings.reduce((sum, rec) => sum + (rec.frame_count || 0), 0);

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setSaveMessage(null);
    try {
      await updateProfile({
        name: editName,
        role: editRole,
        preferredMode: editMode,
        organization: editOrg,
      });
      setIsEditing(false);
      setSaveMessage('Profile updated and saved locally.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleConfirmLogout = async () => {
    setLogoutConfirmOpen(false);
    await logout();
    router.replace('/login');
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.pageHeader}>
        <View style={styles.headerCopy}>
          <ThemedText variant="h1" weight="bold">
            Civic User Profile
          </ThemedText>
          <ThemedText variant="caption" color="secondary">
            Manage your inclusive communication identity, session security, and live activity metrics.
          </ThemedText>
        </View>

        <Button
          title="Sign Out"
          variant="danger"
          size="medium"
          icon={<LogOut size={16} color="#FFFFFF" />}
          onPress={() => setLogoutConfirmOpen(true)}
        />
      </View>

      {activityError && (
        <ErrorBanner
          message={activityError}
          tone="warning"
          onDismiss={() => setActivityError(null)}
        />
      )}

      {saveMessage && (
        <BentoCard
          variant="muted"
          padding="sm"
          elevation="none"
          style={{ backgroundColor: colors.inclusionSoft, borderColor: colors.sage }}
        >
          <ThemedText variant="caption" weight="semibold" style={{ color: colors.primaryDeep }}>
            {saveMessage}
          </ThemedText>
        </BentoCard>
      )}

      {/* Identity & Preferences Grid */}
      <View style={[styles.bentoRow, isWide && styles.bentoRowWide]}>
        <BentoCard variant="elevated" padding="lg" style={styles.identityCard}>
          <View style={styles.identityTop}>
            <View style={[styles.avatarLarge, { backgroundColor: colors.primary }]}>
              <ThemedText variant="h2" weight="bold" color="inverse">
                {(user?.name || 'LS').slice(0, 2).toUpperCase()}
              </ThemedText>
            </View>

            <View style={styles.identityMeta}>
              <View style={styles.nameRow}>
                <ThemedText variant="h2" weight="bold">
                  {user?.name}
                </ThemedText>
                {user?.isDemo && <StatusBadge label="Demo Civic Access" tone="processing" />}
              </View>
              <ThemedText variant="caption" weight="semibold" color="tint">
                {user?.role}
              </ThemedText>
            </View>

            <Button
              title={isEditing ? 'Cancel' : 'Edit Profile'}
              variant="outline"
              size="small"
              icon={<Pencil size={14} color={colors.primaryDeep} />}
              onPress={() => setIsEditing((prev) => !prev)}
            />
          </View>

          {!isEditing ? (
            <View style={styles.detailsGrid}>
              <View style={[styles.detailItem, { backgroundColor: colors.surfaceMuted }]}>
                <Mail size={16} color={colors.primary} />
                <View style={styles.detailText}>
                  <ThemedText variant="small" color="secondary">
                    Email
                  </ThemedText>
                  <ThemedText variant="caption" weight="semibold">
                    {user?.email}
                  </ThemedText>
                </View>
              </View>

              <View style={[styles.detailItem, { backgroundColor: colors.surfaceMuted }]}>
                <Award size={16} color={colors.inclusion} />
                <View style={styles.detailText}>
                  <ThemedText variant="small" color="secondary">
                    Preferred Communication Mode
                  </ThemedText>
                  <ThemedText variant="caption" weight="semibold">
                    {user?.preferredMode}
                  </ThemedText>
                </View>
              </View>

              <View style={[styles.detailItem, { backgroundColor: colors.surfaceMuted }]}>
                <Building2 size={16} color={colors.primary} />
                <View style={styles.detailText}>
                  <ThemedText variant="small" color="secondary">
                    Organization
                  </ThemedText>
                  <ThemedText variant="caption" weight="semibold">
                    {user?.organization || 'Civic Community'}
                  </ThemedText>
                </View>
              </View>

              <View style={[styles.detailItem, { backgroundColor: colors.surfaceMuted }]}>
                <Calendar size={16} color={colors.primary} />
                <View style={styles.detailText}>
                  <ThemedText variant="small" color="secondary">
                    Member Since
                  </ThemedText>
                  <ThemedText variant="caption" weight="semibold">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
                  </ThemedText>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.editForm}>
              <InputField label="Full Name" value={editName} onChangeText={setEditName} />
              <InputField
                label="Organization"
                value={editOrg}
                onChangeText={setEditOrg}
                placeholder="Inclusive Education Center"
              />

              <View style={styles.chipBlock}>
                <ThemedText variant="caption" weight="semibold">
                  Civic Role
                </ThemedText>
                <View style={styles.chipRow}>
                  {ROLES.map((item) => {
                    const active = editRole === item;
                    return (
                      <Pressable
                        key={item}
                        onPress={() => setEditRole(item)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <ThemedText
                          variant="small"
                          weight={active ? 'semibold' : 'regular'}
                          style={{ color: active ? colors.primaryDeep : colors.text }}
                        >
                          {item}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.chipBlock}>
                <ThemedText variant="caption" weight="semibold">
                  Preferred Communication Mode
                </ThemedText>
                <View style={styles.chipRow}>
                  {MODES.map((item) => {
                    const active = editMode === item;
                    return (
                      <Pressable
                        key={item}
                        onPress={() => setEditMode(item)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? colors.inclusionSoft : colors.surfaceMuted,
                            borderColor: active ? colors.inclusion : colors.border,
                          },
                        ]}
                      >
                        <ThemedText
                          variant="small"
                          weight={active ? 'semibold' : 'regular'}
                          style={{ color: active ? colors.primaryDeep : colors.text }}
                        >
                          {item}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Button
                title="Save Profile Changes"
                variant="inclusion"
                size="medium"
                loading={savingProfile}
                onPress={() => void handleSaveProfile()}
              />
            </View>
          )}
        </BentoCard>

        {/* Session & Security Card */}
        <BentoCard variant="glass" padding="lg" style={styles.securityCard}>
          <View style={styles.cardTitleRow}>
            <ShieldCheck size={20} color={colors.inclusion} />
            <ThemedText variant="h4" weight="bold">
              Session Security
            </ThemedText>
          </View>
          <StatusBadge label="Authenticated Session Active" tone="live" pulse />

          <View style={styles.securityMeta}>
            <ThemedText variant="small" color="secondary">
              Session Token Prefix
            </ThemedText>
            <ThemedText variant="caption" weight="semibold">
              {session?.token ? `${session.token.slice(0, 18)}...` : '—'}
            </ThemedText>
          </View>

          <View style={styles.securityMeta}>
            <ThemedText variant="small" color="secondary">
              Session Expires
            </ThemedText>
            <ThemedText variant="caption" weight="semibold">
              {session?.expiresAt ? new Date(session.expiresAt).toLocaleString() : '—'}
            </ThemedText>
          </View>

          <Button
            title="Refresh Activity Metrics"
            variant="secondary"
            size="small"
            loading={loadingActivity}
            onPress={() => void loadAccountActivity()}
          />
        </BentoCard>
      </View>

      {/* Account Activity Summary (GET /health & GET /recordings) */}
      <BentoCard variant="elevated" padding="lg" style={styles.activityCard}>
        <View style={styles.activityHeader}>
          <View style={styles.cardTitleRow}>
            <Activity size={20} color={colors.primary} />
            <ThemedText variant="h3" weight="bold">
              Account Activity Summary
            </ThemedText>
          </View>
          <StatusBadge
            label={health?.status === 'ok' ? 'Backend Connected' : 'Backend Unavailable'}
            tone={health?.status === 'ok' ? 'live' : 'warning'}
          />
        </View>

        <View style={[styles.kpiGrid, isWide && styles.kpiGridWide]}>
          <View style={[styles.kpiTile, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}>
            <Video size={18} color={colors.primaryDeep} />
            <ThemedText variant="h2" weight="bold" style={{ color: colors.primaryDeep }}>
              {health?.counts.recording_sessions ?? recordings.length}
            </ThemedText>
            <ThemedText variant="small" color="secondary">
              Recording Sessions
            </ThemedText>
          </View>

          <View style={[styles.kpiTile, { backgroundColor: colors.inclusionSoft, borderColor: colors.sage }]}>
            <MessageSquare size={18} color={colors.inclusion} />
            <ThemedText variant="h2" weight="bold" style={{ color: colors.primaryDeep }}>
              {health?.counts.translations ?? 0}
            </ThemedText>
            <ThemedText variant="small" color="secondary">
              Saved Translations
            </ThemedText>
          </View>

          <View style={[styles.kpiTile, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
            <Radio size={18} color={colors.primary} />
            <ThemedText variant="h2" weight="bold">
              {totalFrames}
            </ThemedText>
            <ThemedText variant="small" color="secondary">
              Frames Processed
            </ThemedText>
          </View>

          <View style={[styles.kpiTile, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
            <Award size={18} color={colors.inclusion} />
            <ThemedText variant="h2" weight="bold">
              {health?.counts.quick_phrases ?? 0}
            </ThemedText>
            <ThemedText variant="small" color="secondary">
              Civic Quick Phrases
            </ThemedText>
          </View>
        </View>

        {recordings.length > 0 && (
          <View style={styles.recentSessions}>
            <ThemedText variant="h4" weight="semibold">
              Recent Recording Sessions
            </ThemedText>
            {recordings.slice(0, 3).map((rec) => (
              <View
                key={rec.session_id}
                style={[styles.sessionRow, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
              >
                <View style={styles.sessionMain}>
                  <ThemedText variant="caption" weight="semibold">
                    {rec.recognized_text ? `Transcript: ${rec.recognized_text}` : `Session ${rec.session_id}`}
                  </ThemedText>
                  <ThemedText variant="small" color="secondary">
                    {rec.frame_count} frames • {(rec.duration_seconds ?? 0).toFixed(1)}s
                  </ThemedText>
                </View>
                <ThemedText variant="small" color="secondary">
                  {rec.created_at ? new Date(rec.created_at).toLocaleDateString() : rec.session_id}
                </ThemedText>
              </View>
            ))}
          </View>
        )}
      </BentoCard>

      <ConfirmModal
        visible={logoutConfirmOpen}
        title="Sign Out of LuminaSign"
        description="You will be signed out and returned to the login portal."
        confirmLabel="Sign Out"
        destructive
        onConfirm={() => void handleConfirmLogout()}
        onCancel={() => setLogoutConfirmOpen(false)}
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
    gap: Spacing.lg,
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
  },
  pageHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  headerCopy: {
    flex: 1,
    minWidth: 240,
    gap: 4,
  },
  bentoRow: {
    gap: Spacing.md,
  },
  bentoRowWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  identityCard: {
    flex: 1.7,
    gap: Spacing.lg,
  },
  securityCard: {
    flex: 1,
    gap: Spacing.md,
    justifyContent: 'space-between',
  },
  identityTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatarLarge: {
    width: 64,
    height: 64,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityMeta: {
    flex: 1,
    minWidth: 180,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    minWidth: 220,
    flex: 1,
  },
  detailText: {
    flex: 1,
    gap: 2,
  },
  editForm: {
    gap: Spacing.md,
  },
  chipBlock: {
    gap: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  chip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 7,
    borderRadius: Radii.full,
    borderWidth: 1,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  securityMeta: {
    gap: 2,
  },
  activityCard: {
    gap: Spacing.md,
  },
  activityHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  kpiGrid: {
    gap: Spacing.sm,
  },
  kpiGridWide: {
    flexDirection: 'row',
  },
  kpiTile: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: 4,
  },
  recentSessions: {
    gap: Spacing.xs,
    marginTop: 4,
  },
  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  sessionMain: {
    flex: 1,
    gap: 2,
  },
});
