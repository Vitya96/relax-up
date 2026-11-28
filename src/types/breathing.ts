export type BreathPhase = 'inhale' | 'holdIn' | 'exhale' | 'holdOut';

export interface PhaseConfig {
  phase: BreathPhase;
  duration: number; // in seconds
  label: string; // e.g., "Inhale", "Hold", "Exhale", "Hold"
  instruction: string;
}

export interface PatternTheme {
  bgDark: string;
  cardBg: string;
  primaryMuted: string;
  primaryGlow: string;
  accentSoft: string;
  textColor: string;
  textSecondary: string;
}

export interface BreathingPattern {
  id: string;
  name: string;
  subtitle: string;
  ratio: string;
  description: string;
  benefits: string[];
  phases: PhaseConfig[];
  theme: PatternTheme;
}

export type SessionDuration = 120 | 300 | 600 | null; // seconds (2m, 5m, 10m, or Free Mode)

export interface SessionStats {
  completedCycles: number;
  totalSeconds: number;
  patternName: string;
}
