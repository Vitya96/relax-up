export interface NatureAtmosphere {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  defaultVolume: number;
}

export const NATURE_ATMOSPHERES: NatureAtmosphere[] = [
  {
    id: 'forest-whisper',
    name: 'Лісовий шепіт',
    subtitle: 'Warm Forest Drone',
    icon: 'leaf-outline',
    defaultVolume: 0.35,
  },
  {
    id: 'morning-rain',
    name: 'Ранковий дощ',
    subtitle: 'Gentle Rain Drops',
    icon: 'rainy-outline',
    defaultVolume: 0.3,
  },
  {
    id: 'tibetan-bowls',
    name: 'Тибетські чаші',
    subtitle: '432 Hz Singing Bowls',
    icon: 'radio-button-on-outline',
    defaultVolume: 0.4,
  },
  {
    id: 'river-calm',
    name: 'Гірський потік',
    subtitle: 'Mountain Stream',
    icon: 'water-outline',
    defaultVolume: 0.35,
  },
];
