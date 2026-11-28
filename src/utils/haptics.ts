import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { BreathPhase } from '../types/breathing';

export const safeHaptic = {
  phaseChange: async (phase: BreathPhase, enabled: boolean = true) => {
    if (!enabled || Platform.OS === 'web') return;
    try {
      if (phase === 'inhale') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } else if (phase === 'holdIn' || phase === 'holdOut') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else if (phase === 'exhale') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch {
      // Gracefully swallow if hardware doesn't support
    }
  },

  selection: async (enabled: boolean = true) => {
    if (!enabled || Platform.OS === 'web') return;
    try {
      await Haptics.selectionAsync();
    } catch {
      // Graceful fallback
    }
  },

  toggle: async (enabled: boolean = true) => {
    if (!enabled || Platform.OS === 'web') return;
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      // Graceful fallback
    }
  },

  completed: async (enabled: boolean = true) => {
    if (!enabled || Platform.OS === 'web') return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Graceful fallback
    }
  },
};
