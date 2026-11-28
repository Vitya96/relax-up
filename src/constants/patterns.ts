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
      accent: '#7EAA92',
      accentGlow: 'rgba(126, 170, 146, 0.45)',
      badgeBg: 'rgba(126, 170, 146, 0.14)',
      badgeText: '#A8D5BD',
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
      accent: '#4E8777',
      accentGlow: 'rgba(78, 135, 119, 0.45)',
      badgeBg: 'rgba(78, 135, 119, 0.16)',
      badgeText: '#86BFB0',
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
      accent: '#718096',
      accentGlow: 'rgba(113, 128, 150, 0.45)',
      badgeBg: 'rgba(113, 128, 150, 0.16)',
      badgeText: '#CBD5E0',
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
      accent: '#E0B075',
      accentGlow: 'rgba(224, 176, 117, 0.45)',
      badgeBg: 'rgba(224, 176, 117, 0.16)',
      badgeText: '#F7D7A8',
    },
  },
];

export const DEFAULT_PATTERN = BREATHING_PATTERNS[0];
