import React, { useState } from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Eye, EyeOff, Lock, Mail, Sparkles } from 'lucide-react-native';
import { DEMO_ACCOUNT, useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/useThemeContext';
import { Radii, Spacing } from '@/constants/theme';
import AuthSplitLayout from '@/components/auth/AuthSplitLayout';
import InputField from '@/components/ui/InputField';
import ErrorBanner from '@/components/ui/ErrorBanner';
import Button from '@/components/Button';
import ThemedText from '@/components/ThemedText';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { colors } = useTheme();
  const { signIn, signInDemo, error, clearError } = useAuth();
  const router = useRouter();
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const targetDestination =
    typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/dashboard';

  const validate = (): boolean => {
    const nextErrors: { email?: string; password?: string } = {};
    if (!EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    clearError();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await signIn(email, password);
      router.replace(targetDestination as any);
    } catch {
      // Inline error handled by AuthContext
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    clearError();
    setDemoLoading(true);
    try {
      await signInDemo();
      router.replace(targetDestination as any);
    } catch {
      // Inline error handled by AuthContext
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      badgeText="UNESCO Civic Access Portal"
      headline="Welcome Back to Inclusive Communication."
      subheadline="Sign in to access your real-time ASL translator, categorized civic quick-phrases, and session history."
    >
      <View style={styles.header}>
        <ThemedText variant="h2" weight="bold">
          Sign In
        </ThemedText>
        <ThemedText variant="caption" color="secondary">
          Enter your credentials or launch instant Demo Civic Access.
        </ThemedText>
      </View>

      {error && <ErrorBanner message={error} tone="alert" onDismiss={clearError} />}

      <InputField
        label="Email Address"
        value={email}
        onChangeText={(val) => {
          setEmail(val);
          if (fieldErrors.email) setFieldErrors((e) => ({ ...e, email: undefined }));
          if (error) clearError();
        }}
        placeholder="you@organization.org"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        leftIcon={<Mail size={18} color={colors.textSecondary} />}
        error={fieldErrors.email}
      />

      <View style={styles.passwordGroup}>
        <InputField
          label="Password"
          value={password}
          onChangeText={(val) => {
            setPassword(val);
            if (fieldErrors.password) setFieldErrors((e) => ({ ...e, password: undefined }));
            if (error) clearError();
          }}
          placeholder="Minimum 8 characters"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          leftIcon={<Lock size={18} color={colors.textSecondary} />}
          error={fieldErrors.password}
        />
        <Pressable
          onPress={() => setShowPassword((prev) => !prev)}
          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
          style={styles.eyeToggle}
        >
          {showPassword ? (
            <EyeOff size={18} color={colors.textSecondary} />
          ) : (
            <Eye size={18} color={colors.textSecondary} />
          )}
        </Pressable>
      </View>

      <Button
        title="Sign In"
        variant="primary"
        size="large"
        loading={submitting}
        onPress={() => void handleSubmit()}
      />

      <View style={[styles.dividerRow]}>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        <ThemedText variant="small" color="secondary">
          OR
        </ThemedText>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
      </View>

      <View
        style={[
          styles.demoBox,
          { backgroundColor: colors.inclusionSoft, borderColor: colors.sage },
        ]}
      >
        <View style={styles.demoInfo}>
          <ThemedText variant="caption" weight="semibold" style={{ color: colors.primaryDeep }}>
            Demo Civic Access Account
          </ThemedText>
          <ThemedText variant="small" color="secondary">
            {DEMO_ACCOUNT.name} ({DEMO_ACCOUNT.role}) • {DEMO_ACCOUNT.email}
          </ThemedText>
        </View>
        <Button
          title="Demo Civic Access"
          variant="inclusion"
          size="medium"
          loading={demoLoading}
          icon={<Sparkles size={16} color="#FFFFFF" />}
          onPress={() => void handleDemoLogin()}
        />
      </View>

      <View style={styles.footerRow}>
        <ThemedText variant="caption" color="secondary">
          New to LuminaSign?
        </ThemedText>
        <Pressable onPress={() => router.push('/register')}>
          <ThemedText variant="caption" weight="semibold" color="tint">
            Create Civic Account
          </ThemedText>
        </Pressable>
      </View>
    </AuthSplitLayout>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 4,
  },
  passwordGroup: {
    position: 'relative',
  },
  eyeToggle: {
    position: 'absolute',
    right: 14,
    top: 38,
    padding: 4,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  demoBox: {
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  demoInfo: {
    gap: 2,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
});
