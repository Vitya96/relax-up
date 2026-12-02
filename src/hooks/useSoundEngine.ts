import { useState, useCallback, useEffect, useRef } from 'react';
import { BreathPhase } from '../types/breathing';
import { breathAudioEngine } from '../utils/breathAudioEngine';
import { safeHaptic } from '../utils/haptics';

export function useSoundEngine() {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [ambientEnabled, setAmbientEnabled] = useState(true);
  const [ambientVolume, setAmbientVolume] = useState(0.20);

  const ambientEnabledRef = useRef(ambientEnabled);

  useEffect(() => {
    ambientEnabledRef.current = ambientEnabled;
  }, [ambientEnabled]);

  const toggleSound = useCallback(async () => {
    safeHaptic.toggle(true);
    await breathAudioEngine.unlockAudio();
    setSoundEnabled((prev) => {
      const next = !prev;
      breathAudioEngine.setEnabled(next);
      return next;
    });
  }, []);

  const toggleAmbient = useCallback(async () => {
    safeHaptic.toggle(true);
    await breathAudioEngine.unlockAudio();
    setAmbientEnabled((prev) => {
      const next = !prev;
      if (!next) {
        breathAudioEngine.stopAmbient();
      }
      return next;
    });
  }, []);

  const playPhaseAudio = useCallback((phase: BreathPhase, duration: number) => {
    if (phase === 'inhale') {
      breathAudioEngine.playInhale(duration);
    } else if (phase === 'exhale') {
      breathAudioEngine.playExhale(duration);
    } else if (phase === 'holdIn' || phase === 'holdOut') {
      breathAudioEngine.stopActiveBreath();
      breathAudioEngine.playHoldTransitionChime();
    }
  }, []);

  const syncAmbientPlayback = useCallback(
    (isActive: boolean) => {
      if (isActive && ambientEnabledRef.current && breathAudioEngine.isEnabled()) {
        breathAudioEngine.startAmbient(ambientVolume);
      } else {
        breathAudioEngine.stopAmbient();
      }
    },
    [ambientVolume]
  );

  const updateAmbientVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setAmbientVolume(clamped);
    breathAudioEngine.setAmbientVolume(clamped);
  }, []);

  return {
    soundEnabled,
    ambientEnabled,
    ambientVolume,
    toggleSound,
    toggleAmbient,
    playPhaseAudio,
    syncAmbientPlayback,
    updateAmbientVolume,
  };
}
