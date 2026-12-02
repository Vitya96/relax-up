import { useState, useCallback, useEffect, useRef } from 'react';
import { BreathPhase } from '../types/breathing';
import { proceduralAudio } from '../utils/proceduralAudio';
import { voiceCues } from '../utils/voiceCues';
import { safeHaptic } from '../utils/haptics';

export function useSoundEngine() {
  const [ambientEnabled, setAmbientEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [ambientVolume, setAmbientVolume] = useState(0.24);

  const ambientEnabledRef = useRef(ambientEnabled);

  useEffect(() => {
    ambientEnabledRef.current = ambientEnabled;
  }, [ambientEnabled]);

  const toggleAmbient = useCallback(() => {
    safeHaptic.toggle(true);
    proceduralAudio.unlockAudio();
    setAmbientEnabled((prev) => {
      const next = !prev;
      if (!next) {
        proceduralAudio.stopAmbient();
      }
      return next;
    });
  }, []);

  const toggleVoice = useCallback(() => {
    safeHaptic.toggle(true);
    proceduralAudio.unlockAudio();
    setVoiceEnabled((prev) => {
      const next = !prev;
      voiceCues.setEnabled(next);
      return next;
    });
  }, []);

  const playPhaseAudio = useCallback((phase: BreathPhase, duration: number) => {
    if (phase === 'inhale') {
      proceduralAudio.playInhale(duration);
    } else if (phase === 'exhale') {
      proceduralAudio.playExhale(duration);
    } else if (phase === 'holdIn' || phase === 'holdOut') {
      // Gentle ultra-soft bowl resonance marking hold transition
      proceduralAudio.playSingingBowl(432, 2.2);
    }
  }, []);

  const syncAmbientPlayback = useCallback(
    (isActive: boolean) => {
      if (isActive && ambientEnabledRef.current) {
        proceduralAudio.startAmbient(ambientVolume);
      } else {
        proceduralAudio.stopAmbient();
      }
    },
    [ambientVolume]
  );

  const updateAmbientVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setAmbientVolume(clamped);
    proceduralAudio.setAmbientVolume(clamped);
  }, []);

  return {
    ambientEnabled,
    voiceEnabled,
    ambientVolume,
    toggleAmbient,
    toggleVoice,
    playPhaseAudio,
    syncAmbientPlayback,
    updateAmbientVolume,
  };
}
