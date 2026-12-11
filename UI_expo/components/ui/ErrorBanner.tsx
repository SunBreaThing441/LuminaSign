import React from 'react';
import { View, StyleSheet, Pressable, ViewStyle } from 'react-native';
import { AlertCircle, AlertTriangle, X } from 'lucide-react-native';
import ThemedText from '@/components/ThemedText';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useThemeContext';

interface ErrorBannerProps {
  message: string;
  tone?: 'alert' | 'warning';
  onDismiss?: () => void;
  style?: ViewStyle;
}

export default function ErrorBanner({
  message,
  tone = 'alert',
  onDismiss,
  style,
}: ErrorBannerProps) {
  const { colors } = useTheme();
  const isWarning = tone === 'warning';
  const accentColor = isWarning ? colors.warning : colors.alert;
  const bgColor = isWarning ? colors.warningSoft : colors.alertSoft;

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        {
          backgroundColor: bgColor,
          borderColor: accentColor,
        },
        style,
      ]}
    >
      <View style={styles.content}>
        {isWarning ? (
          <AlertTriangle size={18} color={accentColor} />
        ) : (
          <AlertCircle size={18} color={accentColor} />
        )}
        <ThemedText variant="caption" weight="medium" style={[styles.text, { color: colors.text }]}>
          {message}
        </ThemedText>
      </View>

      {onDismiss && (
        <Pressable
          onPress={onDismiss}
          accessibilityLabel="Dismiss notification"
          style={styles.closeBtn}
        >
          <X size={16} color={colors.textSecondary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  text: {
    flex: 1,
  },
  closeBtn: {
    padding: 4,
    borderRadius: Radii.full,
  },
});
