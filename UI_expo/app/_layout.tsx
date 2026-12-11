import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, usePathname, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import '@/styles/global.css';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import useCachedResources from '@/hooks/useCachedResources';
import { ThemeProvider, useTheme } from '@/hooks/useThemeContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { TranslationProvider } from '@/context/TranslationContext';

const PROTECTED_PATH_PREFIXES = [
  '/dashboard',
  '/translate',
  '/phrases',
  '/history',
  '/profile',
  '/settings',
];

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isHydrating } = useAuth();
  const segments = useSegments();
  const pathname = usePathname();
  const router = useRouter();

  const inProtectedGroup =
    segments[0] === '(protected)' ||
    PROTECTED_PATH_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  const inAuthScreen = pathname === '/login' || pathname === '/register';

  useEffect(() => {
    if (isHydrating) return;

    if (!isAuthenticated && inProtectedGroup) {
      router.replace({
        pathname: '/login',
        params: { redirect: pathname || '/dashboard' },
      });
      return;
    }

    if (isAuthenticated && inAuthScreen) {
      router.replace('/dashboard');
    }
  }, [isHydrating, isAuthenticated, inProtectedGroup, inAuthScreen, pathname, router]);

  return <>{children}</>;
}

function RootStack() {
  const { colors, isDark } = useTheme();
  const { isLoadingComplete } = useCachedResources();

  if (!isLoadingComplete) {
    return (
      <View style={[styles.bootLoader, { backgroundColor: colors.canvas }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <AuthGate>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ headerShown: false }} />
        <Stack.Screen name="(protected)" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" options={{ title: 'Not Found' }} />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </AuthGate>
  );
}

export default function RootLayout() {
  useFrameworkReady();

  return (
    <GestureHandlerRootView style={styles.container}>
      <ThemeProvider>
        <AuthProvider>
          <TranslationProvider>
            <RootStack />
          </TranslationProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bootLoader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
