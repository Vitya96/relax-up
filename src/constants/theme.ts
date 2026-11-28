export const THEME = {
  colors: {
    black: '#000000',
    deepBackground: '#060809',
    surfaceOverlay: 'rgba(255, 255, 255, 0.05)',
    surfaceBorder: 'rgba(255, 255, 255, 0.1)',
    textPrimary: '#FFFFFF',
    textSecondary: '#9AA5A8',
    textMuted: '#5C676A',
  },
  typography: {
    hero: {
      fontSize: 42,
      fontWeight: '300' as const,
      letterSpacing: 1.5,
    },
    title: {
      fontSize: 24,
      fontWeight: '600' as const,
      letterSpacing: 0.5,
    },
    phaseTitle: {
      fontSize: 32,
      fontWeight: '300' as const,
      letterSpacing: 2,
    },
    timer: {
      fontSize: 64,
      fontWeight: '200' as const,
      letterSpacing: 0,
    },
    subtitle: {
      fontSize: 15,
      fontWeight: '400' as const,
      letterSpacing: 0.3,
    },
    caption: {
      fontSize: 12,
      fontWeight: '500' as const,
      letterSpacing: 1,
      textTransform: 'uppercase' as const,
    },
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  radius: {
    sm: 8,
    md: 16,
    lg: 24,
    full: 9999,
  },
};

export const SESSION_DURATIONS: { label: string; value: number | null }[] = [
  { label: '2 min', value: 120 },
  { label: '5 min', value: 300 },
  { label: '10 min', value: 600 },
  { label: 'Free ∞', value: null },
];
