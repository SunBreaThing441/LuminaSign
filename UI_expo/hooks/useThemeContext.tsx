import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ThemeMode, ThemePalette, Themes } from '@/constants/theme';
import { secureStorage } from '@/utils/storage';

export type FontScalePreset = 'normal' | 'large' | 'xl';

export const FONT_SCALE_FACTORS: Record<FontScalePreset, number> = {
  normal: 1,
  large: 1.15,
  xl: 1.3,
};

interface ThemePreferences {
  theme: ThemeMode;
  fontScale: FontScalePreset;
  highContrast: boolean;
}

interface ThemeContextType {
  theme: ThemeMode;
  isDark: boolean;
  fontScale: FontScalePreset;
  fontScaleFactor: number;
  highContrast: boolean;
  colors: ThemePalette;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setFontScale: (scale: FontScalePreset) => void;
  setHighContrast: (enabled: boolean) => void;
  toggleHighContrast: () => void;
}

const PREFS_STORAGE_KEY = 'luminasign_a11y_prefs_v1';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function applyHighContrast(base: ThemePalette): ThemePalette {
  if (base.mode === 'light') {
    return {
      ...base,
      canvas: '#FFFFFF',
      background: '#FFFFFF',
      surface: '#FFFFFF',
      card: '#FFFFFF',
      surfaceMuted: '#F2EFE9',
      glassSurface: '#FFFFFF',
      border: '#2C4A5E',
      borderStrong: '#1F2933',
      text: '#0B0F14',
      textSecondary: '#1F2933',
      primary: '#1E4660',
      primaryDeep: '#102838',
      primarySoft: '#DCEAF2',
      tint: '#1E4660',
      inclusion: '#2A5E4B',
      inclusionSoft: '#DCEEE6',
      live: '#2A5E4B',
      processing: '#1E4660',
    };
  }
  return {
    ...base,
    canvas: '#080D11',
    background: '#080D11',
    surface: '#101A21',
    card: '#101A21',
    surfaceMuted: '#172630',
    glassSurface: '#101A21',
    border: '#9BBCD1',
    borderStrong: '#FFFFFF',
    text: '#FFFFFF',
    textSecondary: '#E6EFF5',
    primary: '#8EC5E8',
    primaryDeep: '#FFFFFF',
    primarySoft: '#1A3447',
    tint: '#8EC5E8',
    inclusion: '#8AD1B5',
    inclusionSoft: '#16382E',
    live: '#8AD1B5',
    processing: '#8EC5E8',
  };
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [fontScale, setFontScaleState] = useState<FontScalePreset>('normal');
  const [highContrast, setHighContrastState] = useState<boolean>(false);

  useEffect(() => {
    secureStorage
      .getItem(PREFS_STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<ThemePreferences>;
        if (parsed.theme === 'light' || parsed.theme === 'dark') {
          setThemeState(parsed.theme);
        }
        if (parsed.fontScale === 'normal' || parsed.fontScale === 'large' || parsed.fontScale === 'xl') {
          setFontScaleState(parsed.fontScale);
        }
        if (typeof parsed.highContrast === 'boolean') {
          setHighContrastState(parsed.highContrast);
        }
      })
      .catch(() => {});
  }, []);

  const persistPrefs = (next: ThemePreferences) => {
    void secureStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  };

  const setTheme = (nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
    persistPrefs({ theme: nextTheme, fontScale, highContrast });
  };

  const toggleTheme = () => {
    const nextTheme: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
  };

  const setFontScale = (nextScale: FontScalePreset) => {
    setFontScaleState(nextScale);
    persistPrefs({ theme, fontScale: nextScale, highContrast });
  };

  const setHighContrast = (enabled: boolean) => {
    setHighContrastState(enabled);
    persistPrefs({ theme, fontScale, highContrast: enabled });
  };

  const toggleHighContrast = () => {
    setHighContrast(!highContrast);
  };

  const colors = useMemo(() => {
    const base = Themes[theme];
    return highContrast ? applyHighContrast(base) : base;
  }, [theme, highContrast]);

  const value: ThemeContextType = {
    theme,
    isDark: theme === 'dark',
    fontScale,
    fontScaleFactor: FONT_SCALE_FACTORS[fontScale],
    highContrast,
    colors,
    setTheme,
    toggleTheme,
    setFontScale,
    setHighContrast,
    toggleHighContrast,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
