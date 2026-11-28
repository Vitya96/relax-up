import { useState, useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { SoundItem, TimerPreset } from '../types/soundscapes';
import { ALL_SOUNDS, SOUND_MAP } from '../constants/sounds';
import { webAudioEngine } from '../utils/webAudioEngine';
import { safeHaptic } from '../utils/haptics';

export function useSoundEngine() {
  // Map of active soundId -> volume (0.0 to 1.0)
  const [activeSoundVolumes, setActiveSoundVolumes] = useState<Record<string, number>>({
    ocean_surf: 0.65, // default pleasant warm ocean
    ambient_pad: 0.5, // default gentle pad
  });

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [timerPreset, setTimerPreset] = useState<TimerPreset>(null);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number | null>(null);

  const activeSoundVolumesRef = useRef(activeSoundVolumes);
  activeSoundVolumesRef.current = activeSoundVolumes;

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Toggle master play/pause
  const toggleMasterPlay = useCallback(() => {
    safeHaptic.selection(true);
    webAudioEngine.unlockAudio();

    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        // Start playing all currently active sounds
        webAudioEngine.setMasterVolume(1.0, 0.4);
        Object.entries(activeSoundVolumesRef.current).forEach(([id, vol]) => {
          const sound = SOUND_MAP[id];
          if (sound) {
            webAudioEngine.startSound(sound, vol);
          }
        });
      } else {
        // Smoothly fade out and pause
        webAudioEngine.setMasterVolume(0, 0.3);
        setTimeout(() => {
          if (!isPlayingRef.current) {
            webAudioEngine.stopAll();
          }
        }, 350);
      }
      return next;
    });
  }, []);

  // Toggle individual sound in mixer
  const toggleSound = useCallback((sound: SoundItem) => {
    safeHaptic.toggle(true);
    webAudioEngine.unlockAudio();

    setActiveSoundVolumes((prev) => {
      const next = { ...prev };
      if (next[sound.id] !== undefined) {
        // Remove sound
        delete next[sound.id];
        webAudioEngine.stopSound(sound.id);
      } else {
        // Add sound
        const vol = sound.defaultVolume;
        next[sound.id] = vol;
        if (isPlayingRef.current) {
          webAudioEngine.startSound(sound, vol);
        }
      }
      return next;
    });
  }, []);

  // Change volume for an active sound
  const setSoundVolume = useCallback((soundId: string, volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    setActiveSoundVolumes((prev) => {
      if (prev[soundId] === undefined) return prev;
      return { ...prev, [soundId]: clamped };
    });
    webAudioEngine.setSoundVolume(soundId, clamped);
  }, []);

  // Mute / Stop all active sounds
  const clearAllSounds = useCallback(() => {
    safeHaptic.selection(true);
    setActiveSoundVolumes({});
    webAudioEngine.stopAll();
  }, []);

  // Set timer preset (10, 20, 45, 60 or null)
  const selectTimerPreset = useCallback((preset: TimerPreset) => {
    safeHaptic.selection(true);
    setTimerPreset(preset);
    if (preset === null) {
      setTimerSecondsLeft(null);
    } else {
      setTimerSecondsLeft(preset * 60);
    }
  }, []);

  // Countdown timer effect with smooth fade-out at end
  useEffect(() => {
    if (!isPlaying || timerSecondsLeft === null) return;

    const interval = setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          // Timer finished! Gentle 4-second audio fade-out
          webAudioEngine.setMasterVolume(0, 4.0);
          setTimeout(() => {
            setIsPlaying(false);
            webAudioEngine.stopAll();
            safeHaptic.completed(true);
          }, 4200);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, timerSecondsLeft]);

  return {
    isPlaying,
    activeSoundVolumes,
    activeSoundsCount: Object.keys(activeSoundVolumes).length,
    timerPreset,
    timerSecondsLeft,
    toggleMasterPlay,
    toggleSound,
    setSoundVolume,
    clearAllSounds,
    selectTimerPreset,
  };
}
