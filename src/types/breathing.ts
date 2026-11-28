export type BreathPhase = 'inhale' | 'holdIn' | 'exhale' | 'holdOut';

export interface PhaseConfig {
  phase: BreathPhase;
  duration: number; // in seconds
  label: string; // Ukrainian: "Вдих", "Затримка", "Видих"
  instruction: string;
}

export interface TechniqueTheme {
  id: string;
  name: string;
  accent: string;
  accentGlow: string;
  badgeBg: string;
  badgeText: string;
}

export interface BreathingPattern {
  id: string;
  name: string;
  tagline: string;
  ratio: string;
  description: string;
  badge: string; // e.g. "2–5 хвилин", "5–10 циклів"
  phases: PhaseConfig[];
  theme: TechniqueTheme;
}

export type SessionDuration = 120 | 300 | 600 | null; // seconds
