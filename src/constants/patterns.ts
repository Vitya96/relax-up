import { BreathingPattern } from '../types/breathing';

export const BREATHING_PATTERNS: BreathingPattern[] = [
  {
    id: 'wim-hof',
    name: 'Метод Віма Хофа',
    tagline: 'Енергія та імунітет',
    ratio: '30 / 1–5м / 15с',
    badge: '3 раунди',
    description:
      '30 глибоких вдихів → затримка на видиху (1–5 хв) → відновлювальний вдих на 15 секунд. Активує внутрішню енергію, зміцнює судини та дарує ясність розуму.',
    phases: [], // Handled by useWimHofEngine state machine
    theme: {
      id: 'ice-fire',
      name: 'Холод та світло',
      accent: '#2563EB', // Electric royal ice blue
      accentGlow: 'rgba(96, 165, 250, 0.78)',
      badgeBg: 'rgba(191, 219, 254, 0.48)',
      badgeText: '#1E3A8A',
    },
  },
  {
    id: 'box-breathing',
    name: 'Квадратне дихання',
    tagline: 'Фокус і баланс',
    ratio: '4-4-4-4',
    badge: '5–10 циклів',
    description:
      'Вдих на 4 секунди → затримка на 4 → видих на 4 → затримка на 4. Виконайте 5–10 циклів перед важливою справою для повернення концентрації та рівноваги.',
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
        instruction: 'Затримайте подих із наповненими легенями',
      },
      {
        phase: 'exhale',
        duration: 4,
        label: 'Видих',
        instruction: 'Спокійний контрольований видих',
      },
      {
        phase: 'holdOut',
        duration: 4,
        label: 'Затримка',
        instruction: 'Пауза на повному видиху перед вдихом',
      },
    ],
    theme: {
      id: 'deep-forest',
      name: 'Фокус і баланс',
      accent: '#234E52', // Deep teal
      accentGlow: 'rgba(129, 230, 217, 0.7)',
      badgeBg: 'rgba(129, 230, 217, 0.35)',
      badgeText: '#183B3F',
    },
  },
  {
    id: 'relax-478',
    name: 'Дихання 4–7–8',
    tagline: 'Глибокий сон та релакс',
    ratio: '4-7-8',
    badge: 'До 4 циклів',
    description:
      'Вдих через ніс на 4 секунди, затримка на 7 секунд, плавний видих через рот на 8 секунд. Зробіть до 4 циклів ввечері для легкого засинання та глибокого спокою.',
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
        instruction: 'М’яко утримуйте повітря всередині',
      },
      {
        phase: 'exhale',
        duration: 8,
        label: 'Видих',
        instruction: 'Довгий видих із відчуттям полегшення',
      },
    ],
    theme: {
      id: 'twilight-calm',
      name: 'Глибокий сон та релакс',
      accent: '#B83280', // Blush pink / rose
      accentGlow: 'rgba(255, 211, 182, 0.75)',
      badgeBg: 'rgba(255, 211, 182, 0.45)',
      badgeText: '#702459',
    },
  },
  {
    id: 'extended-exhale',
    name: 'Подовжений видих',
    tagline: 'Зняття стресу',
    ratio: '4–6',
    badge: '2–5 хвилин',
    description:
      'Вдихніть через ніс на 4 секунди, плавно видихніть на 6 секунд. Повторюйте 2–5 хвилин для швидкого зняття напруги та заспокоєння нервової системи.',
    phases: [
      {
        phase: 'inhale',
        duration: 4,
        label: 'Вдих',
        instruction: 'Повільно вдихайте через ніс',
      },
      {
        phase: 'exhale',
        duration: 6,
        label: 'Видих',
        instruction: 'М’яко та плавно видихайте через рот',
      },
    ],
    theme: {
      id: 'morning-mist',
      name: 'Зняття стресу',
      accent: '#2C7A7B', // Soft mint / teal
      accentGlow: 'rgba(168, 230, 207, 0.7)',
      badgeBg: 'rgba(168, 230, 207, 0.35)',
      badgeText: '#1D4044',
    },
  },
];

export const DEFAULT_PATTERN = BREATHING_PATTERNS[0];
