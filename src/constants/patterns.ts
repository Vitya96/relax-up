import { BreathingPattern } from '../types/breathing';

export const BREATHING_PATTERNS: BreathingPattern[] = [
  {
    id: 'wim-hof',
    name: 'Метод Віма Хофа',
    tagline: 'Енергія та внутрішній фокус',
    ratio: '30 / 1–5м / 15с',
    badge: '3 раунди',
    description:
      '30 глибоких вдихів → затримка на видиху (1–5 хв) → відновлювальний вдих на 15 секунд. Глибока оксигенація та перезавантаження нервової системи.',
    phases: [], // Handled by useWimHofEngine state machine
    theme: {
      id: 'ice-fire',
      name: 'Альпійський мороз',
      accent: '#88C0D0', // Glacier Ice
      accentGlow: 'rgba(136, 192, 208, 0.35)',
      badgeBg: 'rgba(136, 192, 208, 0.12)',
      badgeText: '#A3D5E4',
    },
  },
  {
    id: 'box-breathing',
    name: 'Квадратне дихання',
    tagline: 'Фокус і баланс',
    ratio: '4-4-4-4',
    badge: '5–10 циклів',
    description:
      'Вдих на 4 секунди → затримка на 4 → видих на 4 → затримка на 4. Повертає ясність, витримку та рівновагу перед важливими рішеннями.',
    phases: [
      {
        phase: 'inhale',
        duration: 4,
        label: 'Вдих',
        instruction: 'Рівномірний глибокий вдих',
      },
      {
        phase: 'holdIn',
        duration: 4,
        label: 'Затримка',
        instruction: 'Утримуйте повітря спокійно',
      },
      {
        phase: 'exhale',
        duration: 4,
        label: 'Видих',
        instruction: 'Плавний контрольований видих',
      },
      {
        phase: 'holdOut',
        duration: 4,
        label: 'Затримка',
        instruction: 'Тиша на повному видиху',
      },
    ],
    theme: {
      id: 'deep-forest',
      name: 'Фокус і баланс',
      accent: '#A3D5E4', // Alpine Frost
      accentGlow: 'rgba(136, 192, 208, 0.30)',
      badgeBg: 'rgba(136, 192, 208, 0.12)',
      badgeText: '#88C0D0',
    },
  },
  {
    id: 'relax-478',
    name: 'Дихання 4–7–8',
    tagline: 'Глибокий сон та релакс',
    ratio: '4-7-8',
    badge: 'До 4 циклів',
    description:
      'Вдих через ніс на 4 секунди, затримка на 7 секунд, повільний видих на 8 секунд. Розчиняє напругу перед сном.',
    phases: [
      {
        phase: 'inhale',
        duration: 4,
        label: 'Вдих',
        instruction: 'Тихий вдих через ніс',
      },
      {
        phase: 'holdIn',
        duration: 7,
        label: 'Затримка',
        instruction: 'М’яко утримуйте дихання',
      },
      {
        phase: 'exhale',
        duration: 8,
        label: 'Видих',
        instruction: 'Довге плавне розслаблення',
      },
    ],
    theme: {
      id: 'twilight-calm',
      name: 'Світанок у горах',
      accent: '#E5C88A', // Dawn Gold
      accentGlow: 'rgba(214, 181, 117, 0.24)',
      badgeBg: 'rgba(214, 181, 117, 0.10)',
      badgeText: '#E5C88A',
    },
  },
  {
    id: 'extended-exhale',
    name: 'Подовжений видих',
    tagline: 'Зняття стресу',
    ratio: '4–6',
    badge: '2–5 хвилин',
    description:
      'Вдих через ніс на 4 секунди, плавний видих на 6 секунд. Швидко активує парасимпатичний спокій та знижує напруження.',
    phases: [
      {
        phase: 'inhale',
        duration: 4,
        label: 'Вдих',
        instruction: 'Повільний вдих через ніс',
      },
      {
        phase: 'exhale',
        duration: 6,
        label: 'Видих',
        instruction: 'М’який подовжений видих',
      },
    ],
    theme: {
      id: 'morning-mist',
      name: 'Гірський туман',
      accent: '#88C0D0',
      accentGlow: 'rgba(136, 192, 208, 0.30)',
      badgeBg: 'rgba(136, 192, 208, 0.12)',
      badgeText: '#A3D5E4',
    },
  },
];

export const DEFAULT_PATTERN = BREATHING_PATTERNS[0];
