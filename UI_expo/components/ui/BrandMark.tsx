import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Rect, Path, Circle } from 'react-native-svg';
import ThemedText from '@/components/ThemedText';
import { BRAND, Palette, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useThemeContext';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  showSdgBadge?: boolean;
  style?: ViewStyle;
}

export default function BrandMark({
  size = 'md',
  showTagline = false,
  showSdgBadge = false,
  style,
}: BrandMarkProps) {
  const { colors } = useTheme();
  const iconSize = size === 'sm' ? 30 : size === 'lg' ? 48 : 38;
  const titleVariant = size === 'sm' ? 'h4' : size === 'lg' ? 'h2' : 'h3';

  return (
    <View style={[styles.wrapper, style]}>
      <View style={styles.row}>
        <View
          style={[
            styles.iconFrame,
            {
              width: iconSize,
              height: iconSize,
              borderRadius: size === 'sm' ? Radii.xs : Radii.sm,
              backgroundColor: colors.primarySoft,
              borderColor: colors.border,
            },
          ]}
        >
          <Svg width={iconSize * 0.68} height={iconSize * 0.68} viewBox="0 0 32 32" fill="none">
            <Rect x="3" y="3" width="26" height="26" rx="8" fill={Palette.blueDeepSlate} />
            <Path
              d="M9 17.5C9 13.5 12.2 10.5 16 10.5C19.8 10.5 23 13.5 23 17.5"
              stroke={Palette.greenSoftMint}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <Path
              d="M12.5 20.5C12.5 17.8 14 16 16 16C18 16 19.5 17.8 19.5 20.5"
              stroke={Palette.greenSage}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <Circle cx="16" cy="22" r="2.2" fill={Palette.warmCanvas} />
          </Svg>
        </View>

        <View style={styles.textGroup}>
          <ThemedText variant={titleVariant} weight="bold" style={styles.title}>
            {BRAND.name}
          </ThemedText>
          {showTagline && (
            <ThemedText variant="caption" color="secondary" numberOfLines={2}>
              {BRAND.tagline}
            </ThemedText>
          )}
        </View>
      </View>

      {showSdgBadge && (
        <View
          style={[
            styles.sdgPill,
            {
              backgroundColor: colors.inclusionSoft,
              borderColor: colors.sage,
            },
          ]}
        >
          <View style={[styles.sdgDot, { backgroundColor: colors.inclusion }]} />
          <ThemedText variant="small" weight="semibold" style={{ color: colors.primaryDeep }}>
            {BRAND.sdgBadge}
          </ThemedText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  textGroup: {
    flexShrink: 1,
  },
  title: {
    marginBottom: 0,
    letterSpacing: -0.3,
  },
  sdgPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  sdgDot: {
    width: 7,
    height: 7,
    borderRadius: Radii.full,
  },
});
