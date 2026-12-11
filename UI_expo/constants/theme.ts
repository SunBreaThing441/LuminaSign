import { Dimensions, Platform, ViewStyle } from 'react-native';

export const BRAND = {
  name: 'LuminaSign',
  tagline:
    'A UNESCO-Aligned Civic Inclusive Communication & Sign Language Accessibility Platform',
  sdgBadge: 'UN SDG 4: Quality Education • UN SDG 10: Reduced Inequalities',
  sdgGoals: [
    {
      code: 'SDG 4',
      title: 'Quality Education',
      description: 'Accessible real-time sign language literacy & learning feedback',
    },
    {
      code: 'SDG 10',
      title: 'Reduced Inequalities',
      description: 'Frictionless civic communication across deaf, hard-of-hearing, and hearing communities',
    },
  ],
  version: '2.0.0',
} as const;

/**
 * Color Psychology Palette — LuminaSign Civic-Tech Design System
 * Contrast verified for WCAG AAA readability on Canvas (#F9F7F4) and Surface (#FFFFFF).
 */
export const Palette = {
  // Soft Blues — Trust, Focus & Clarity
  bluePrimary: '#4A7C9B',
  blueDeepSlate: '#2C4A5E',
  blueMist: '#E8F1F5',

  // Muted Greens — Inclusion, Calm & Confirmation
  greenPrimary: '#5E8C7B',
  greenSage: '#8FB3A5',
  greenSoftMint: '#EDF4F1',

  // Warm Neutrals — Humanity & Comfort
  warmCanvas: '#F9F7F4',
  elevatedSurface: '#FFFFFF',
  warmSand: '#EFECE6',
  warmBorder: '#E2DDD5',
  charcoalText: '#1F2933',
  mutedSlate: '#52606D',

  // Semantic Status
  statusLive: '#5E8C7B',
  statusProcessing: '#4A7C9B',
  statusWarning: '#D99B43',
  statusAlert: '#C85A53',

  // Semantic Soft Tints
  warningTint: '#FDF6E9',
  alertTint: '#FBEFEE',

  // Dark Civic Slate Surface Tokens
  darkCanvas: '#131D24',
  darkSurface: '#1B2832',
  darkElevated: '#233440',
  darkBorder: '#2F4454',
  darkText: '#F9F7F4',
  darkTextMuted: '#B6C4CF',
  darkMistBlue: '#1E3545',
  darkSoftMint: '#1B342D',
} as const;

export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  mode: ThemeMode;
  canvas: string;
  background: string;
  surface: string;
  card: string;
  surfaceMuted: string;
  glassSurface: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textInverse: string;
  primary: string;
  primaryDeep: string;
  primarySoft: string;
  tint: string;
  inclusion: string;
  sage: string;
  inclusionSoft: string;
  live: string;
  processing: string;
  warning: string;
  warningSoft: string;
  alert: string;
  alertSoft: string;
  error: string;
  success: string;
  tabIconDefault: string;
  tabIconSelected: string;
}

export const LightTheme: ThemePalette = {
  mode: 'light',
  canvas: Palette.warmCanvas,
  background: Palette.warmCanvas,
  surface: Palette.elevatedSurface,
  card: Palette.elevatedSurface,
  surfaceMuted: Palette.warmSand,
  glassSurface: 'rgba(255, 255, 255, 0.84)',
  border: Palette.warmBorder,
  borderStrong: '#D3CCC1',
  text: Palette.charcoalText,
  textSecondary: Palette.mutedSlate,
  textInverse: '#FFFFFF',
  primary: Palette.bluePrimary,
  primaryDeep: Palette.blueDeepSlate,
  primarySoft: Palette.blueMist,
  tint: Palette.bluePrimary,
  inclusion: Palette.greenPrimary,
  sage: Palette.greenSage,
  inclusionSoft: Palette.greenSoftMint,
  live: Palette.statusLive,
  processing: Palette.statusProcessing,
  warning: Palette.statusWarning,
  warningSoft: Palette.warningTint,
  alert: Palette.statusAlert,
  alertSoft: Palette.alertTint,
  error: Palette.statusAlert,
  success: Palette.statusLive,
  tabIconDefault: Palette.mutedSlate,
  tabIconSelected: Palette.blueDeepSlate,
};

export const DarkTheme: ThemePalette = {
  mode: 'dark',
  canvas: Palette.darkCanvas,
  background: Palette.darkCanvas,
  surface: Palette.darkSurface,
  card: Palette.darkSurface,
  surfaceMuted: Palette.darkElevated,
  glassSurface: 'rgba(27, 40, 50, 0.86)',
  border: Palette.darkBorder,
  borderStrong: '#3D5668',
  text: Palette.darkText,
  textSecondary: Palette.darkTextMuted,
  textInverse: '#FFFFFF',
  primary: '#6FA3C2',
  primaryDeep: Palette.blueMist,
  primarySoft: Palette.darkMistBlue,
  tint: '#6FA3C2',
  inclusion: '#7CB09D',
  sage: Palette.greenSage,
  inclusionSoft: Palette.darkSoftMint,
  live: '#7CB09D',
  processing: '#6FA3C2',
  warning: '#E5AE5D',
  warningSoft: 'rgba(217, 155, 67, 0.16)',
  alert: '#DF7A73',
  alertSoft: 'rgba(200, 90, 83, 0.16)',
  error: '#DF7A73',
  success: '#7CB09D',
  tabIconDefault: Palette.darkTextMuted,
  tabIconSelected: '#8FBCD6',
};

export const Themes: Record<ThemeMode, ThemePalette> = {
  light: LightTheme,
  dark: DarkTheme,
};

export const FontFamilies = {
  regular: Platform.select({
    web: 'Inter_400Regular, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    default: 'Inter_400Regular',
  }) as string,
  medium: Platform.select({
    web: 'Inter_500Medium, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    default: 'Inter_500Medium',
  }) as string,
  semibold: Platform.select({
    web: 'Inter_600SemiBold, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    default: 'Inter_600SemiBold',
  }) as string,
  bold: Platform.select({
    web: 'Inter_700Bold, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    default: 'Inter_700Bold',
  }) as string,
} as const;

export const Spacing = {
  xxs: 4,
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const Radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  full: 9999,
} as const;

const windowDims = Dimensions.get('window');

export const Breakpoints = {
  tablet: 768,
  desktop: 1024,
  wide: 1280,
  currentWidth: windowDims.width,
} as const;

export const Typography = {
  size: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    xxxl: 36,
    display: 44,
  },
  lineHeight: {
    xs: 18,
    sm: 20,
    md: 24,
    lg: 28,
    xl: 30,
    xxl: 36,
    xxxl: 44,
    display: 52,
  },
} as const;

/**
 * Platform-safe elevation helper using CSS `boxShadow` on Web (avoiding deprecated shadow* props)
 * and native shadow tokens on iOS/Android.
 */
export function getElevationStyle(level: 'none' | 'subtle' | 'card' | 'floating' = 'card'): ViewStyle {
  if (level === 'none') {
    return {};
  }

  if (Platform.OS === 'web') {
    const webShadows: Record<'subtle' | 'card' | 'floating', string> = {
      subtle: '0 1px 3px rgba(31, 41, 51, 0.05)',
      card: '0 6px 20px rgba(44, 74, 94, 0.07), 0 1px 3px rgba(31, 41, 51, 0.04)',
      floating: '0 14px 36px rgba(44, 74, 94, 0.12), 0 2px 6px rgba(31, 41, 51, 0.06)',
    };
    return {
      boxShadow: webShadows[level],
    } as ViewStyle;
  }

  const nativeShadows: Record<'subtle' | 'card' | 'floating', ViewStyle> = {
    subtle: {
      shadowColor: Palette.blueDeepSlate,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 3,
      elevation: 1,
    },
    card: {
      shadowColor: Palette.blueDeepSlate,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 3,
    },
    floating: {
      shadowColor: Palette.blueDeepSlate,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
      elevation: 6,
    },
  };
  return nativeShadows[level];
}

export function getGlassStyle(theme: ThemePalette): ViewStyle {
  const base: ViewStyle = {
    backgroundColor: theme.glassSurface,
    borderWidth: 1,
    borderColor: theme.border,
  };
  if (Platform.OS === 'web') {
    return {
      ...base,
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
    } as ViewStyle;
  }
  return base;
}
