import { BreathingPattern } from '../types/breathing';

export const BREATHING_PATTERNS: BreathingPattern[] = [
  {
    id: 'extended-exhale',
    name: 'Подовжений видих',
    tagline: 'Ранковий туман',
    ratio: '4–6',
    badge: '2–5 хвилин',
    description:
      'Вдихніть через ніс на 4 секунди, плавно видихніть на 6 секунд. Повторюйте 2–5 хвилин для швидкого заспокоєння нервової системи.',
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
      name: 'Ранковий туман',
      accent: '#2C7A7B', // Soft mint / teal
      accentGlow: 'rgba(168, 230, 207, 0.7)',
      badgeBg: 'rgba(168, 230, 207, 0.35)',
      badgeText: '#1D4044',
    },
  },
  {
    id: 'box-breathing',
    name: 'Квадратне дихання',
    tagline: 'Глибокий ліс',
    ratio: '4-4-4-4',
    badge: '5–10 циклів',
    description:
      'Вдих на 4 секунди → затримка на 4 → видих на 4 → затримка на 4. Виконайте 5–10 циклів перед важливою зустріччю чи складним завданням для повернення концентрації.',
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
      name: 'Глибокий ліс',
      accent: '#234E52', // Deep teal
      accentGlow: 'rgba(129, 230, 217, 0.7)',
      badgeBg: 'rgba(129, 230, 217, 0.35)',
      badgeText: '#183B3F',
    },
  },
  {
    id: 'relax-478',
    name: 'Дихання 4–7–8',
    tagline: 'Вечірній спокій',
    ratio: '4-7-8',
    badge: 'До 4 циклів',
    description:
      'Вдих через ніс на 4 секунди, затримка на 7 секунд, плавний видих через рот на 8 секунд. Зробіть до 4 циклів ввечері для легкого засинання чи зняття хвилювання.',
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
        instruction: 'Довгий видих із легким звуком полегшення',
      },
    ],
    theme: {
      id: 'twilight-calm',
      name: 'Вечірній спокій',
      accent: '#B83280', // Blush pink / rose
      accentGlow: 'rgba(255, 211, 182, 0.75)',
      badgeBg: 'rgba(255, 211, 182, 0.45)',
      badgeText: '#702459',
    },
  },
  {
    id: 'diaphragmatic',
    name: 'Діафрагмальне дихання',
    tagline: 'Тепла земля',
    ratio: '4-2-4-2',
    badge: '5–10 хвилин',
    description:
      'Покладіть одну руку на груди, іншу — на живіт. Вдихайте носом так, щоб плавно піднімався живіт, а грудна клітка залишалася спокійною.',
    phases: [
      {
        phase: 'inhale',
        duration: 4,
        label: 'Вдих',
        instruction: 'Вдихайте, наповнюючи нижню частину живота',
      },
      {
        phase: 'holdIn',
        duration: 2,
        label: 'Затримка',
        instruction: 'Коротка пауза на розслабленні',
      },
      {
        phase: 'exhale',
        duration: 4,
        label: 'Видих',
        instruction: 'Опускайте живіт, відпускаючи все повітря',
      },
      {
        phase: 'holdOut',
        duration: 2,
        label: 'Затримка',
        instruction: 'Природна пауза перед наступною хвилею',
      },
    ],
    theme: {
      id: 'amber-clay',
      name: 'Тепла земля',
      accent: '#C05621', // Warm sunlight amber
      accentGlow: 'rgba(254, 215, 148, 0.75)',
      badgeBg: 'rgba(254, 215, 148, 0.45)',
      badgeText: '#652B19',
    },
  },
  {
    id: 'wim-hof',
    name: 'Метод Віма Хофа',
    tagline: 'Енергія та імунітет',
    ratio: '30 / ∞ / 15',
    badge: '3 раунди',
    description:
      '30 глибоких вдихів → затримка на видиху → відновлювальний вдих на 15 секунд. Активує нервову систему, підвищує рівень енергії та імунітет.',
    phases: [], // Handled by useWimHofEngine state machine
    theme: {
      id: 'ice-fire',
      name: 'Холод та вогонь',
      accent: '#2B6CB0', // Electric ice blue
      accentGlow: 'rgba(144, 205, 244, 0.8)',
      badgeBg: 'rgba(190, 227, 248, 0.45)',
      badgeText: '#1A365D',
    },
  },
];

export const DEFAULT_PATTERN = BREATHING_PATTERNS[0];
