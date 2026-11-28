export type SoundCategoryId =
  | 'water'
  | 'elements'
  | 'nature'
  | 'instruments'
  | 'frequencies'
  | 'cozy';

export interface SoundItem {
  id: string;
  categoryId: SoundCategoryId;
  title: string; // Russian title
  subtitle: string; // English subtitle / description
  icon: string; // Ionicons icon name
  defaultVolume: number; // 0.0 - 1.0
  type: 'synth-noise' | 'synth-tone' | 'synth-binaural' | 'synth-bell' | 'synth-nature' | 'synth-cozy';
  synthConfig?: {
    baseFreq?: number;
    binauralOffset?: number;
    filterType?: BiquadFilterType;
    filterFreq?: number;
    modulationRate?: number;
    harmonics?: number[];
  };
}

export interface SoundCategory {
  id: SoundCategoryId;
  title: string;
  icon: string;
  sounds: SoundItem[];
}

export type VisualThemeId = 'golden-aura' | 'liquid-serenity' | 'ethereal-blossom' | 'cosmic-stillness';

export interface VisualTheme {
  id: VisualThemeId;
  name: string;
  subtitle: string;
  gradientColors: [string, string, string];
  glowColor: string;
  accentColor: string;
  textColor: string;
  subtextColor: string;
  cardBg: string;
  cardBorder: string;
}

export type TimerPreset = 10 | 20 | 45 | 60 | null; // minutes or null for infinite
