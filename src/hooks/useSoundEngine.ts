import { useState, useCallback, useEffect, useRef } from 'react';
import { natureAudioEngine } from '../utils/webAudioEngine';
import { safeHaptic } from '../utils/haptics';

export function useSoundEngine() {
  const [ambientEnabled, setAmbientEnabled] = useState(true);
  const [chimeEnabled, setChimeEnabled] = useState(true);
  // Calibrated baseline volume (-25% lower: 0.26 instead of 0.35)
  const [ambientVolume, setAmbientVolume] = useState(0.26);

  const ambientEnabledRef = useRef(ambientEnabled);
  ambientEnabledRef.current = ambientEnabled;

  const toggleAmbient = useCallback(() => {
    safeHaptic.toggle(true);
    natureAudioEngine.unlockAudio();
    setAmbientEnabled((prev) => {
      const next = !prev;
      if (!next) {
        natureAudioEngine.stopAmbient();
      }
      return next;
    });
  }, []);

  const toggleChime = useCallback(() => {
    safeHaptic.toggle(true);
    setChimeEnabled((prev) => !prev);
  }, []);

  const playPhaseChime = useCallback(() => {
    if (chimeEnabled) {
      natureAudioEngine.playPhaseChime();
    }
  }, [chimeEnabled]);

  const syncAmbientPlayback = useCallback((isActive: boolean) => {
    if (isActive && ambientEnabledRef.current) {
      natureAudioEngine.startAmbient(ambientVolume);
    } else {
      natureAudioEngine.stopAmbient();
    }
  }, [ambientVolume]);

  const updateAmbientVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setAmbientVolume(clamped);
    natureAudioEngine.setAmbientVolume(clamped);
  }, []);

  return {
    ambientEnabled,
    chimeEnabled,
    ambientVolume,
    toggleAmbient,
    toggleChime,
    playPhaseChime,
    syncAmbientPlayback,
    updateAmbientVolume,
  };
}
