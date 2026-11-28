import { BreathingPattern } from '../types/breathing';

export const BREATHING_PATTERNS: BreathingPattern[] = [
  {
    id: 'box-breathing',
    name: 'Box Breathing',
    subtitle: 'Focus & Stress Reduction',
    ratio: '4-4-4-4',
    description:
      'Used by Navy SEALs to achieve peak calm under extreme pressure. Equalizes mental clarity and soothes the autonomic nervous system.',
    benefits: ['Reduces cortisol', 'Sharpens mental focus', 'Regulates heart rate'],
    phases: [
      {
        phase: 'inhale',
        duration: 4,
        label: 'Inhale',
        instruction: 'Breathe in deeply through your nose',
      },
      {
        phase: 'holdIn',
        duration: 4,
        label: 'Hold',
        instruction: 'Retain the breath with lungs comfortably full',
      },
      {
        phase: 'exhale',
        duration: 4,
        label: 'Exhale',
        instruction: 'Release slowly and smoothly through your mouth',
      },
      {
        phase: 'holdOut',
        duration: 4,
        label: 'Hold',
        instruction: 'Pause gently with lungs empty before inhaling',
      },
    ],
    theme: {
      bgDark: '#0E1716',
      cardBg: '#13211F',
      primaryMuted: '#2D5A52',
      primaryGlow: '#7FB3A8',
      accentSoft: '#B4DDD5',
      textColor: '#FFFFFF',
      textSecondary: '#8B9C98',
    },
  },
  {
    id: 'relax-478',
    name: '4-7-8 Relax & Sleep',
    subtitle: 'Deep Relaxation & Insomnia Relief',
    ratio: '4-7-8',
    description:
      'Dr. Andrew Weil’s natural tranquilizer for the nervous system. Prolonged exhalation signals immediate safety to your brain.',
    benefits: ['Promotes rapid sleep', 'Eases acute anxiety', 'Lowers blood pressure'],
    phases: [
      {
        phase: 'inhale',
        duration: 4,
        label: 'Inhale',
        instruction: 'Quietly inhale through your nose',
      },
      {
        phase: 'holdIn',
        duration: 7,
        label: 'Hold',
        instruction: 'Hold your breath gently without straining',
      },
      {
        phase: 'exhale',
        duration: 8,
        label: 'Exhale',
        instruction: 'Make a gentle whoosh sound as you exhale completely',
      },
    ],
    theme: {
      bgDark: '#0A0C16',
      cardBg: '#131627',
      primaryMuted: '#2B2E4A',
      primaryGlow: '#9088D4',
      accentSoft: '#C2BEF2',
      textColor: '#FFFFFF',
      textSecondary: '#8F90AB',
    },
  },
  {
    id: 'calm-flow',
    name: 'Calm Flow',
    subtitle: 'Vagus Nerve Reset',
    ratio: '4-6',
    description:
      'A continuous, rhythmic flow with extended exhalation. Stimulates parasympathetic tone without holding breath.',
    benefits: ['Eases restlessness', 'Stimulates vagal tone', 'Gentle for beginners'],
    phases: [
      {
        phase: 'inhale',
        duration: 4,
        label: 'Inhale',
        instruction: 'Draw air softly into your belly',
      },
      {
        phase: 'exhale',
        duration: 6,
        label: 'Exhale',
        instruction: 'Smooth, steady release to trigger rest mode',
      },
    ],
    theme: {
      bgDark: '#0C140F',
      cardBg: '#132219',
      primaryMuted: '#1F3D2B',
      primaryGlow: '#6DA37A',
      accentSoft: '#A8DBB3',
      textColor: '#FFFFFF',
      textSecondary: '#8C9F92',
    },
  },
  {
    id: 'awake-energy',
    name: 'Awake / Energy',
    subtitle: 'Vitality & Morning Clarity',
    ratio: '3-2-3',
    description:
      'Invigorating cadence that oxygenates blood and awakens the senses without causing hyperventilation or tension.',
    benefits: ['Boosts energy & alertness', 'Clears brain fog', 'Pre-workout activation'],
    phases: [
      {
        phase: 'inhale',
        duration: 3,
        label: 'Inhale',
        instruction: 'Crisp, energizing breath into the chest',
      },
      {
        phase: 'holdIn',
        duration: 2,
        label: 'Hold',
        instruction: 'Feel the oxygen surge through your body',
      },
      {
        phase: 'exhale',
        duration: 3,
        label: 'Exhale',
        instruction: 'Controlled exhale, staying primed and alert',
      },
    ],
    theme: {
      bgDark: '#18110D',
      cardBg: '#271B14',
      primaryMuted: '#4A2818',
      primaryGlow: '#E08A56',
      accentSoft: '#F6B995',
      textColor: '#FFFFFF',
      textSecondary: '#A98F81',
    },
  },
];

export const DEFAULT_PATTERN = BREATHING_PATTERNS[0];
