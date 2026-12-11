import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  ScrollView,
  SafeAreaView,
  Platform,
} from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import {
  LayoutDashboard,
  Camera,
  MessageSquareHeart,
  History,
  UserCircle,
  Settings,
  LogOut,
} from 'lucide-react-native';
import { useTheme } from '@/hooks/useThemeContext';
import { useAuth } from '@/context/AuthContext';
import { apiClient, ConnectionSnapshot } from '@/services/apiClient';
import { Breakpoints, Radii, Spacing } from '@/constants/theme';
import BrandMark from '@/components/ui/BrandMark';
import StatusBadge from '@/components/ui/StatusBadge';
import ThemedText from '@/components/ThemedText';

interface NavItem {
  label: string;
  shortLabel: string;
  href: '/dashboard' | '/translate' | '/phrases' | '/history' | '/profile' | '/settings';
  icon: React.ComponentType<{ size?: number; color?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', shortLabel: 'Home', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Live Translator', shortLabel: 'Translate', href: '/translate', icon: Camera },
  { label: 'Quick Phrases', shortLabel: 'Phrases', href: '/phrases', icon: MessageSquareHeart },
  { label: 'History', shortLabel: 'History', href: '/history', icon: History },
  { label: 'Profile', shortLabel: 'Profile', href: '/profile', icon: UserCircle },
  { label: 'Settings', shortLabel: 'Settings', href: '/settings', icon: Settings },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= Breakpoints.desktop;

  const [connection, setConnection] = useState<ConnectionSnapshot | null>(null);

  useEffect(() => {
    const unsubscribe = apiClient.subscribeHealthMonitor(setConnection, 20_000);
    return unsubscribe;
  }, []);

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  const backendOnline = connection?.state === 'online';

  if (isDesktop) {
    return (
      <View style={[styles.desktopRoot, { backgroundColor: colors.canvas }]}>
        <View
          style={[
            styles.sidebar,
            { backgroundColor: colors.surface, borderRightColor: colors.border },
          ]}
        >
          <View style={styles.sidebarHeader}>
            <BrandMark size="sm" showSdgBadge />
            <StatusBadge
              label={
                connection === null
                  ? 'Connecting...'
                  : backendOnline
                    ? `AI Online • ${connection.latencyMs ?? 0}ms`
                    : 'AI Offline'
              }
              tone={connection === null ? 'processing' : backendOnline ? 'live' : 'alert'}
              pulse={backendOnline}
              style={styles.healthBadge}
            />
          </View>

          <ScrollView style={styles.navList} showsVerticalScrollIndicator={false}>
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Pressable
                  key={item.href}
                  onPress={() => router.push(item.href)}
                  style={({ pressed }) => [
                    styles.navItem,
                    active && {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primary,
                    },
                    pressed && { opacity: 0.82 },
                  ]}
                >
                  <Icon
                    size={19}
                    color={active ? colors.primaryDeep : colors.textSecondary}
                  />
                  <ThemedText
                    variant="caption"
                    weight={active ? 'semibold' : 'medium'}
                    style={{
                      color: active ? colors.primaryDeep : colors.text,
                    }}
                  >
                    {item.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={[styles.sidebarFooter, { borderTopColor: colors.border }]}>
            <Pressable
              onPress={() => router.push('/profile')}
              style={[styles.userCard, { backgroundColor: colors.surfaceMuted }]}
            >
              <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                <ThemedText variant="caption" weight="bold" color="inverse">
                  {(user?.name || 'L').slice(0, 2).toUpperCase()}
                </ThemedText>
              </View>
              <View style={styles.userText}>
                <ThemedText variant="caption" weight="semibold" numberOfLines={1}>
                  {user?.name || 'Civic Member'}
                </ThemedText>
                <ThemedText variant="small" color="secondary" numberOfLines={1}>
                  {user?.role || 'Educator'}
                </ThemedText>
              </View>
            </Pressable>

            <Pressable
              onPress={() => void handleLogout()}
              style={({ pressed }) => [
                styles.logoutBtn,
                { borderColor: colors.border },
                pressed && { opacity: 0.75 },
              ]}
            >
              <LogOut size={16} color={colors.alert} />
              <ThemedText variant="caption" weight="semibold" style={{ color: colors.alert }}>
                Sign Out
              </ThemedText>
            </Pressable>
          </View>
        </View>

        <View style={styles.desktopMain}>{children}</View>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.mobileRoot, { backgroundColor: colors.canvas }]}>
      <View
        style={[
          styles.mobileHeader,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <BrandMark size="sm" />
        <StatusBadge
          label={backendOnline ? 'Online' : 'Offline'}
          tone={backendOnline ? 'live' : 'alert'}
          pulse={backendOnline}
        />
      </View>

      <View style={styles.mobileMain}>{children}</View>

      <View
        style={[
          styles.mobileTabBar,
          { backgroundColor: colors.surface, borderTopColor: colors.border },
        ]}
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Pressable
              key={item.href}
              onPress={() => router.push(item.href)}
              style={styles.mobileTabItem}
            >
              <Icon size={20} color={active ? colors.primary : colors.textSecondary} />
              <ThemedText
                variant="small"
                weight={active ? 'semibold' : 'regular'}
                style={{
                  color: active ? colors.primaryDeep : colors.textSecondary,
                  fontSize: 11,
                }}
              >
                {item.shortLabel}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 268,
    borderRightWidth: 1,
    padding: Spacing.md,
    justifyContent: 'space-between',
  },
  sidebarHeader: {
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  healthBadge: {
    marginTop: 2,
  },
  navList: {
    flex: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 4,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  sidebarFooter: {
    borderTopWidth: 1,
    paddingTop: Spacing.md,
    gap: Spacing.sm,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radii.md,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userText: {
    flex: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  desktopMain: {
    flex: 1,
  },
  mobileRoot: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? 28 : 0,
  },
  mobileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  mobileMain: {
    flex: 1,
  },
  mobileTabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  mobileTabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
});
