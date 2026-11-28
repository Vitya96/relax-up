import { VisualTheme } from '../types/soundscapes';

export const VISUAL_THEMES: VisualTheme[] = [
  {
    id: 'golden-aura',
    name: 'Golden Aura',
    subtitle: 'Солнечное сияние и тепло',
    gradientColors: ['#FFF8ED', '#FEEFD6', '#FAD9B5'],
    glowColor: '#F5A623',
    accentColor: '#D97706',
    textColor: '#451A03',
    subtextColor: '#78350F',
    cardBg: 'rgba(255, 255, 255, 0.72)',
    cardBorder: 'rgba(245, 166, 35, 0.28)',
  },
  {
    id: 'liquid-serenity',
    name: 'Liquid Serenity',
    subtitle: 'Морская гладь и бирюза',
    gradientColors: ['#F0FDFB', '#E0F7F6', '#BAE6FD'],
    glowColor: '#06B6D4',
    accentColor: '#0284C7',
    textColor: '#082F49',
    subtextColor: '#0369A1',
    cardBg: 'rgba(255, 255, 255, 0.75)',
    cardBorder: 'rgba(6, 182, 212, 0.25)',
  },
  {
    id: 'ethereal-blossom',
    name: 'Ethereal Blossom',
    subtitle: 'Дыхание лотоса и прана',
    gradientColors: ['#FFF5F8', '#FCE7F3', '#DDD6FE'],
    glowColor: '#EC4899',
    accentColor: '#DB2777',
    textColor: '#4C0519',
    subtextColor: '#831843',
    cardBg: 'rgba(255, 255, 255, 0.75)',
    cardBorder: 'rgba(236, 72, 153, 0.25)',
  },
  {
    id: 'cosmic-stillness',
    name: 'Cosmic Stillness',
    subtitle: 'Звёздный покой и тишина',
    gradientColors: ['#F5F3FF', '#EDE9FE', '#C7D2FE'],
    glowColor: '#8B5CF6',
    accentColor: '#6D28D9',
    textColor: '#1E1B4B',
    subtextColor: '#4338CA',
    cardBg: 'rgba(255, 255, 255, 0.75)',
    cardBorder: 'rgba(139, 92, 246, 0.25)',
  },
];

export const DEFAULT_THEME = VISUAL_THEMES[0];
