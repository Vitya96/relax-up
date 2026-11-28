import { useState, useEffect, useRef, useCallback } from 'react';
import {
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { WimHofPhase, RoundResult } from '../types/wimHof';
import { natureAudioEngine } from '../utils/webAudioEngine';
import { safeHaptic } from '../utils/haptics';

export const TOTAL_BREATHS_PER_ROUND = 30;
export const INHALE_DURATION_MS = 1800;
export const EXHALE_DURATION_MS = 1400;
export const RECOVERY_DURATION_S = 15;
export const MAX_RETENTION_SECONDS = 270; // 4:30 safety limit

export function useWimHofEngine() {
  const [totalRounds, setTotalRounds] = useState<number>(3);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [phase, setPhase] = useState<WimHofPhase>('idle');
  const [breathCount, setBreathCount] = useState<number>(1);
  const [breathSubPhase, setBreathSubPhase] = useState<'inhale' | 'exhale'>('inhale');
  const [retentionSeconds, setRetentionSeconds] = useState<number>(0);
  const [recoverySecondsLeft, setRecoverySecondsLeft] = useState<number>(RECOVERY_DURATION_S);
  const [roundHistory, setRoundHistory] = useState<RoundResult[]>([]);
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(5);

  // Reanimated Shared Values for 60fps UI Thread Animation
  const breathScale = useSharedValue(1.0);
  const phaseProgress = useSharedValue(0.0);
  const glowOpacity = useSharedValue(0.35);

  const hyperventilationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retentionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recoveryTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const restTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const phaseRef = useRef<WimHofPhase>(phase);
  phaseRef.current = phase;

  const breathCountRef = useRef<number>(breathCount);
  breathCountRef.current = breathCount;

  const currentRoundRef = useRef<number>(currentRound);
  currentRoundRef.current = currentRound;

  const totalRoundsRef = useRef<number>(totalRounds);
  totalRoundsRef.current = totalRounds;

  const retentionSecondsRef = useRef<number>(retentionSeconds);
  retentionSecondsRef.current = retentionSeconds;

  // Clear all timers
  const clearAllTimers = useCallback(() => {
    if (hyperventilationTimerRef.current) clearTimeout(hyperventilationTimerRef.current);
    if (retentionTimerRef.current) clearInterval(retentionTimerRef.current);
    if (recoveryTimerRef.current) clearInterval(recoveryTimerRef.current);
    if (restTimerRef.current) clearInterval(restTimerRef.current);
  }, []);

  // 1. Start / Advance Retention Phase (Hold on exhale)
  const startRetentionPhase = useCallback(() => {
    clearAllTimers();
    setPhase('retention');
    setRetentionSeconds(0);
    safeHaptic.phaseChange('holdOut', true);

    cancelAnimation(breathScale);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);

    // Circle rests at baseline 1.0 with hypnotic starlight shimmer
    breathScale.value = withRepeat(
      withSequence(
        withTiming(1.03, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.97, { duration: 1500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
    glowOpacity.value = 0.35;
    phaseProgress.value = 0.0;

    retentionTimerRef.current = setInterval(() => {
      setRetentionSeconds((prev) => {
        const next = prev + 1;
        // Safety cap at 4:30
        if (next >= MAX_RETENTION_SECONDS) {
          stopRetention();
          return next;
        }
        return next;
      });
    }, 1000);
  }, [breathScale, clearAllTimers, glowOpacity, phaseProgress]);

  // 2. Start Recovery Breath Phase (15s Hold on full inhale)
  const startRecoveryPhase = useCallback(() => {
    clearAllTimers();
    const recordedTime = retentionSecondsRef.current;

    // Save round result
    setRoundHistory((prev) => [
      ...prev,
      { roundNumber: currentRoundRef.current, retentionSeconds: recordedTime },
    ]);

    setPhase('recovery');
    setRecoverySecondsLeft(RECOVERY_DURATION_S);
    safeHaptic.phaseChange('inhale', true);
    natureAudioEngine.playPhaseChime();

    cancelAnimation(breathScale);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);

    // Expand to 1.6 and hold steady with warm golden glow
    breathScale.value = withTiming(1.6, {
      duration: 1800,
      easing: Easing.out(Easing.quad),
    });
    glowOpacity.value = withTiming(0.85, { duration: 1800 });

    phaseProgress.value = 0.0;
    phaseProgress.value = withTiming(1.0, {
      duration: RECOVERY_DURATION_S * 1000,
      easing: Easing.linear,
    });

    recoveryTimerRef.current = setInterval(() => {
      setRecoverySecondsLeft((prev) => {
        if (prev <= 1) {
          // Recovery finished!
          clearAllTimers();
          safeHaptic.completed(true);
          natureAudioEngine.playSingingBowl();

          // Move to round summary or session complete
          if (currentRoundRef.current >= totalRoundsRef.current) {
            setPhase('sessionComplete');
          } else {
            setPhase('roundSummary');
            setRestSecondsLeft(5);
            // Auto-advance rest timer (5s countdown)
            restTimerRef.current = setInterval(() => {
              setRestSecondsLeft((r) => {
                if (r <= 1) {
                  if (restTimerRef.current) clearInterval(restTimerRef.current);
                  advanceToNextRound();
                  return 0;
                }
                return r - 1;
              });
            }, 1000);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [breathScale, clearAllTimers, glowOpacity, phaseProgress]);

  // "Я готовий вдихнути" action button
  const stopRetention = useCallback(() => {
    safeHaptic.selection(true);
    startRecoveryPhase();
  }, [startRecoveryPhase]);

  // 3. Hyperventilation breath loop (30 deep paced breaths)
  const runBreathStep = useCallback(
    (count: number, subPhase: 'inhale' | 'exhale') => {
      if (phaseRef.current !== 'hyperventilation') return;

      setBreathCount(count);
      setBreathSubPhase(subPhase);

      const isLastBreath = count >= TOTAL_BREATHS_PER_ROUND;

      if (subPhase === 'inhale') {
        natureAudioEngine.playBreathWhoosh('inhale');
        safeHaptic.phaseChange('inhale', true);

        // Smooth expand from 1.0 to 1.6 in 1.8s
        breathScale.value = withTiming(1.6, {
          duration: INHALE_DURATION_MS,
          easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        });
        phaseProgress.value = 0;
        phaseProgress.value = withTiming(1, {
          duration: INHALE_DURATION_MS,
          easing: Easing.linear,
        });
        glowOpacity.value = withTiming(0.85, { duration: INHALE_DURATION_MS });

        hyperventilationTimerRef.current = setTimeout(() => {
          runBreathStep(count, 'exhale');
        }, INHALE_DURATION_MS);
      } else {
        // Exhale
        natureAudioEngine.playBreathWhoosh('exhale');
        safeHaptic.phaseChange('exhale', true);

        // Smooth contract from 1.6 to 1.0 in 1.4s
        breathScale.value = withTiming(1.0, {
          duration: EXHALE_DURATION_MS,
          easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        });
        phaseProgress.value = 1;
        phaseProgress.value = withTiming(0, {
          duration: EXHALE_DURATION_MS,
          easing: Easing.linear,
        });
        glowOpacity.value = withTiming(0.35, { duration: EXHALE_DURATION_MS });

        hyperventilationTimerRef.current = setTimeout(() => {
          if (isLastBreath) {
            // Distinct double-chime on breath #30
            natureAudioEngine.playDoubleChime();
            startRetentionPhase();
          } else {
            runBreathStep(count + 1, 'inhale');
          }
        }, EXHALE_DURATION_MS);
      }
    },
    [breathScale, glowOpacity, phaseProgress, startRetentionPhase]
  );

  // Start Hyperventilation phase
  const startHyperventilation = useCallback(() => {
    clearAllTimers();
    setPhase('hyperventilation');
    setBreathCount(1);
    setBreathSubPhase('inhale');

    // Start with breath 1 inhale
    runBreathStep(1, 'inhale');
  }, [clearAllTimers, runBreathStep]);

  // Advance to next round
  const advanceToNextRound = useCallback(() => {
    clearAllTimers();
    safeHaptic.selection(true);
    setCurrentRound((prev) => {
      const next = prev + 1;
      return next;
    });
    setPhase('hyperventilation');
    setBreathCount(1);
    setBreathSubPhase('inhale');
    runBreathStep(1, 'inhale');
  }, [clearAllTimers, runBreathStep]);

  // Master start / pause
  const togglePlayPause = useCallback(() => {
    safeHaptic.selection(true);
    natureAudioEngine.unlockAudio();

    if (phase === 'idle') {
      startHyperventilation();
    } else if (phase === 'hyperventilation') {
      // Pause
      clearAllTimers();
      setPhase('idle');
      cancelAnimation(breathScale);
      cancelAnimation(phaseProgress);
      cancelAnimation(glowOpacity);
    } else if (phase === 'retention') {
      // User can immediately stop retention
      stopRetention();
    } else if (phase === 'roundSummary') {
      advanceToNextRound();
    } else if (phase === 'sessionComplete') {
      resetSession();
    }
  }, [
    advanceToNextRound,
    breathScale,
    clearAllTimers,
    glowOpacity,
    phase,
    phaseProgress,
    startHyperventilation,
    stopRetention,
  ]);

  // Reset entire Wim Hof session
  const resetSession = useCallback(() => {
    clearAllTimers();
    safeHaptic.selection(true);
    setPhase('idle');
    setCurrentRound(1);
    setBreathCount(1);
    setBreathSubPhase('inhale');
    setRetentionSeconds(0);
    setRecoverySecondsLeft(RECOVERY_DURATION_S);
    setRoundHistory([]);
    setRestSecondsLeft(5);

    cancelAnimation(breathScale);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);
    breathScale.value = withTiming(1.0, { duration: 400 });
    phaseProgress.value = 0.0;
    glowOpacity.value = withTiming(0.35, { duration: 400 });
  }, [breathScale, clearAllTimers, glowOpacity, phaseProgress]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  return {
    totalRounds,
    currentRound,
    phase,
    breathCount,
    breathSubPhase,
    retentionSeconds,
    recoverySecondsLeft,
    roundHistory,
    restSecondsLeft,
    breathScale,
    phaseProgress,
    glowOpacity,
    setTotalRounds,
    startHyperventilation,
    stopRetention,
    advanceToNextRound,
    togglePlayPause,
    resetSession,
  };
}
