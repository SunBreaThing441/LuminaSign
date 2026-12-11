import React, { useState } from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Lock, Mail, User, Building2 } from 'lucide-react-native';
import {
  CivicRole,
  PreferredCommunicationMode,
  useAuth,
} from '@/context/AuthContext';
import { useTheme } from '@/hooks/useThemeContext';
import { Radii, Spacing } from '@/constants/theme';
import AuthSplitLayout from '@/components/auth/AuthSplitLayout';
import InputField from '@/components/ui/InputField';
import ErrorBanner from '@/components/ui/ErrorBanner';
import Button from '@/components/Button';
import ThemedText from '@/components/ThemedText';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export default function RegisterScreen() {
  const { colors } = useTheme();
  const { signUp, error, clearError } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<CivicRole>('Educator');
  const [preferredMode, setPreferredMode] =
    useState<PreferredCommunicationMode>('ASL + Voice Output');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  const validate = (): boolean => {
    const next: Record<string, string | undefined> = {};
    if (name.trim().length < 2) {
      next.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async () => {
    clearError();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await signUp({
        name,
        email,
        password,
        role,
        preferredMode,
        organization,
      });
      router.replace('/dashboard');
    } catch {
      // Inline error handled by AuthContext
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      badgeText="UN SDG 4 & SDG 10 Onboarding"
      headline="Create Your Civic Accessibility Account."
      subheadline="Join educators, civic interpreters, and community members building barrier-free communication."
    >
      <View style={styles.header}>
        <ThemedText variant="h2" weight="bold">
          Create Account
        </ThemedText>
        <ThemedText variant="caption" color="secondary">
          Your profile and salted credentials are stored securely on this device.
        </ThemedText>
      </View>

      {error && <ErrorBanner message={error} tone="alert" onDismiss={clearError} />}

      <InputField
        label="Full Name"
        value={name}
        onChangeText={(val) => {
          setName(val);
          setFieldErrors((e) => ({ ...e, name: undefined }));
        }}
        placeholder="Amina Patel"
        leftIcon={<User size={18} color={colors.textSecondary} />}
        error={fieldErrors.name}
      />

      <InputField
        label="Email Address"
        value={email}
        onChangeText={(val) => {
          setEmail(val);
          setFieldErrors((e) => ({ ...e, email: undefined }));
        }}
        placeholder="amina@civiccenter.org"
        keyboardType="email-address"
        autoCapitalize="none"
        leftIcon={<Mail size={18} color={colors.textSecondary} />}
        error={fieldErrors.email}
      />

      <InputField
        label="Organization (Optional)"
        value={organization}
        onChangeText={setOrganization}
        placeholder="Public Library / Inclusive School"
        leftIcon={<Building2 size={18} color={colors.textSecondary} />}
      />

      <View style={styles.chipSection}>
        <ThemedText variant="caption" weight="semibold">
          Civic Role
        </ThemedText>
        <View style={styles.chipRow}>
          {ROLES.map((item) => {
            const selected = role === item;
            return (
              <Pressable
                key={item}
                onPress={() => setRole(item)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.primarySoft : colors.surfaceMuted,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <ThemedText
                  variant="small"
                  weight={selected ? 'semibold' : 'regular'}
                  style={{ color: selected ? colors.primaryDeep : colors.text }}
                >
                  {item}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.chipSection}>
        <ThemedText variant="caption" weight="semibold">
          Preferred Communication Mode
        </ThemedText>
        <View style={styles.chipRow}>
          {MODES.map((item) => {
            const selected = preferredMode === item;
            return (
              <Pressable
                key={item}
                onPress={() => setPreferredMode(item)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.inclusionSoft : colors.surfaceMuted,
                    borderColor: selected ? colors.inclusion : colors.border,
                  },
                ]}
              >
                <ThemedText
                  variant="small"
                  weight={selected ? 'semibold' : 'regular'}
                  style={{ color: selected ? colors.primaryDeep : colors.text }}
                >
                  {item}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.passwordGroup}>
        <InputField
          label="Password"
          value={password}
          onChangeText={(val) => {
            setPassword(val);
            setFieldErrors((e) => ({ ...e, password: undefined }));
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

      <InputField
        label="Confirm Password"
        value={confirmPassword}
        onChangeText={(val) => {
          setConfirmPassword(val);
          setFieldErrors((e) => ({ ...e, confirmPassword: undefined }));
        }}
        placeholder="Re-enter password"
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        leftIcon={<Lock size={18} color={colors.textSecondary} />}
        error={fieldErrors.confirmPassword}
      />

      <Button
        title="Create LuminaSign Account"
        variant="inclusion"
        size="large"
        loading={submitting}
        onPress={() => void handleRegister()}
      />

      <View style={styles.footerRow}>
        <ThemedText variant="caption" color="secondary">
          Already have an account?
        </ThemedText>
        <Pressable onPress={() => router.push('/login')}>
          <ThemedText variant="caption" weight="semibold" color="tint">
            Sign In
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
  chipSection: {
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
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
});
