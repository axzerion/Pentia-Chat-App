export type ThemeMode = 'light' | 'dark';

export interface AppThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  primary: string;
  primaryMuted: string;
  onPrimary: string;
  danger: string;
  overlay: string;
}

export interface AppTheme {
  mode: ThemeMode;
  colors: AppThemeColors;
}

// Stores the base color palettes used by the theme system.
export const lightTheme: AppTheme = {
  mode: 'light',
  colors: {
    background: '#F5F7FB',
    surface: '#FFFFFF',
    surfaceMuted: '#F9FAFB',
    border: '#E5E7EB',
    text: '#111827',
    textMuted: '#6B7280',
    textSubtle: '#9CA3AF',
    primary: '#2563EB',
    primaryMuted: '#93C5FD',
    onPrimary: '#FFFFFF',
    danger: '#DC2626',
    overlay: 'rgba(17, 24, 39, 0.95)',
  },
};

export const darkTheme: AppTheme = {
  mode: 'dark',
  colors: {
    background: '#0B1220',
    surface: '#111827',
    surfaceMuted: '#182235',
    border: '#263244',
    text: '#F3F4F6',
    textMuted: '#C0C8D4',
    textSubtle: '#94A3B8',
    primary: '#60A5FA',
    primaryMuted: '#274472',
    onPrimary: '#081120',
    danger: '#F87171',
    overlay: 'rgba(2, 6, 23, 0.96)',
  },
};
