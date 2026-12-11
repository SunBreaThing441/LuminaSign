import React, { useState } from 'react';
import { View, TextInput, TextInputProps, StyleSheet, ViewStyle } from 'react-native';
import ThemedText from '@/components/ThemedText';
import { FontFamilies, Radii, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useThemeContext';

interface InputFieldProps extends TextInputProps {
  label: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  containerStyle?: ViewStyle;
}

export default function InputField({
  label,
  error,
  helperText,
  leftIcon,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...props
}: InputFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? colors.alert
    : focused
      ? colors.primary
      : colors.border;

  return (
    <View style={[styles.container, containerStyle]}>
      <ThemedText variant="caption" weight="semibold" style={styles.label}>
        {label}
      </ThemedText>

      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: colors.surface,
            borderColor,
          },
        ]}
      >
        {leftIcon && <View style={styles.iconSlot}>{leftIcon}</View>}
        <TextInput
          placeholderTextColor={colors.textSecondary}
          style={[
            styles.input,
            {
              color: colors.text,
              fontFamily: FontFamilies.regular,
            },
            style,
          ]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
      </View>

      {error ? (
        <ThemedText variant="small" color="error" style={styles.helper}>
          {error}
        </ThemedText>
      ) : helperText ? (
        <ThemedText variant="small" color="secondary" style={styles.helper}>
          {helperText}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    marginBottom: 0,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    minHeight: 46,
  },
  iconSlot: {
    marginRight: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: Typography.size.md,
    paddingVertical: Spacing.sm,
  },
  helper: {
    marginTop: 2,
  },
});
