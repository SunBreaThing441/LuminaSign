import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect, Stack, usePathname } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/useThemeContext';
import AppShell from '@/components/ui/AppShell';
import ThemedText from '@/components/ThemedText';

export default function ProtectedLayout() {
  const { isAuthenticated, isHydrating } = useAuth();
  const { colors } = useTheme();
  const pathname = usePathname();

  if (isHydrating) {
    return (
      <View style={[styles.guardLoader, { backgroundColor: colors.canvas }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <ThemedText variant="caption" color="secondary">
          Verifying civic session...
        </ThemedText>
      </View>
    );
  }

  // Strict route guard: never mount protected screens or trigger protected APIs unauthenticated
  if (!isAuthenticated) {
    return (
      <Redirect
        href={{
          pathname: '/login',
          params: { redirect: pathname || '/dashboard' },
        }}
      />
    );
  }

  return (
    <AppShell>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="translate" />
        <Stack.Screen name="phrases" />
        <Stack.Screen name="history" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="settings" />
      </Stack>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  guardLoader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
});
