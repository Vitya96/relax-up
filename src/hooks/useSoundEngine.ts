import { useState, useCallback, useEffect, useRef } from 'react';
import { BreathPhase } from '../types/breathing';
import { audioPlayer, AMBIENT_NORMAL_VOLUME } from '../utils/audioPlayer';
import { voiceGuidance } from '../utils/voiceGuidance';
import { safeHaptic } from '../utils/haptics';

export function useSoundEngine() {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [ambientEnabled, setAmbientEnabled] = useState(true);
  const [ambientVolume, setAmbientVolume] = useState(AMBIENT_NORMAL_VOLUME); // 0.25 calibrated

  const ambientEnabledRef = useRef(ambientEnabled);

  useEffect(() => {
    ambientEnabledRef.current = ambientEnabled;
  }, [ambientEnabled]);

  const toggleSound = useCallback(async () => {
    safeHaptic.toggle(true);
    await audioPlayer.unlockAudio();
    setSoundEnabled((prev) => {
      const next = !prev;
      audioPlayer.setEnabled(next);
      return next;
    });
  }, []);

  const toggleVoice = useCallback(async () => {
    safeHaptic.toggle(true);
    await audioPlayer.unlockAudio();
    setVoiceEnabled((prev) => {
      const next = !prev;
      voiceGuidance.setEnabled(next);
      return next;
    });
  }, []);

  const toggleAmbient = useCallback(async () => {
    safeHaptic.toggle(true);
    await audioPlayer.unlockAudio();
    setAmbientEnabled((prev) => {
      const next = !prev;
      if (!next) {
        audioPlayer.stopAmbient();
      }
      return next;
    });
  }, []);

  const playPhaseAudio = useCallback((phase: BreathPhase, duration: number) => {
    if (phase === 'inhale') {
      audioPlayer.playInhale(duration);
    } else if (phase === 'exhale') {
      audioPlayer.playExhale(duration);
    } else if (phase === 'holdIn' || phase === 'holdOut') {
      audioPlayer.stopActiveBreath();
      audioPlayer.playBell();
    }
  }, []);

  const syncAmbientPlayback = useCallback(
    (isActive: boolean) => {
      if (isActive && ambientEnabledRef.current && audioPlayer.isEnabled()) {
        audioPlayer.startAmbient(ambientVolume);
      } else {
        audioPlayer.stopAmbient();
      }
    },
    [ambientVolume]
  );

  const updateAmbientVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setAmbientVolume(clamped);
    audioPlayer.setAmbientVolume(clamped);
  }, []);

  return {
    soundEnabled,
    voiceEnabled,
    ambientEnabled,
    ambientVolume,
    toggleSound,
    toggleVoice,
    toggleAmbient,
    playPhaseAudio,
    syncAmbientPlayback,
    updateAmbientVolume,
  };
}
