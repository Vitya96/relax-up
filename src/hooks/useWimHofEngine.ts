import { useState, useEffect, useRef, useCallback } from 'react';
import {
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { WimHofPhase, RetentionTarget, RoundResult } from '../types/wimHof';
import { wimHofAudioEngine } from '../utils/wimHofAudio';
import { safeHaptic } from '../utils/haptics';

export const TOTAL_BREATHS_PER_ROUND = 30;
export const INHALE_DURATION_MS = 1800;
export const EXHALE_DURATION_MS = 1400;
export const RECOVERY_DURATION_S = 15;
export const MAX_FREE_RETENTION_SECONDS = 300; // 5:00 safety limit

export const RETENTION_TARGET_OPTIONS: { label: string; value: RetentionTarget }[] = [
  { label: '1:00', value: 60 },
  { label: '1:30', value: 90 },
  { label: '2:00', value: 120 },
  { label: '2:30', value: 150 },
  { label: '3:00', value: 180 },
  { label: '4:00', value: 240 },
  { label: '5:00', value: 300 },
  { label: 'Вільний', value: 0 },
];

export function getProgressiveTarget(round: number): RetentionTarget {
  switch (round) {
    case 1:
      return 90; // 1:30
    case 2:
      return 120; // 2:00
    case 3:
      return 180; // 3:00
    case 4:
      return 240; // 4:00
    case 5:
      return 300; // 5:00
    default:
      return 120;
  }
}

export function useWimHofEngine() {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [totalRounds, setTotalRounds] = useState<number>(3);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [phase, setPhase] = useState<WimHofPhase>('idle');
  const [breathCount, setBreathCount] = useState<number>(1);
  const [breathSubPhase, setBreathSubPhase] = useState<'inhale' | 'exhale'>('inhale');

  // Custom retention target chosen by user (null = use progressive default)
  const [selectedTarget, setSelectedTarget] = useState<RetentionTarget | null>(null);

  // Active target for current round
  const activeTarget: RetentionTarget =
    selectedTarget !== null ? selectedTarget : getProgressiveTarget(currentRound);

  // Retention timing
  const [retentionSecondsLeft, setRetentionSecondsLeft] = useState<number>(
    activeTarget > 0 ? activeTarget : 0
  );
  const [retentionElapsedSeconds, setRetentionElapsedSeconds] = useState<number>(0);

  // Recovery & summary timing
  const [recoverySecondsLeft, setRecoverySecondsLeft] = useState<number>(RECOVERY_DURATION_S);
  const [roundHistory, setRoundHistory] = useState<RoundResult[]>([]);
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(5);

  // Reanimated Shared Values for 60fps UI Thread Animation
  const breathScale = useSharedValue(1.0);
  const phaseProgress = useSharedValue(0.0);
  const glowOpacity = useSharedValue(0.35);
  const starlightRotation = useSharedValue(0.0);

  // Timers refs
  const hyperventilationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retentionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recoveryTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const restTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Synchronous State refs (prevent stale closure lock)
  const isPlayingRef = useRef<boolean>(false);
  const phaseRef = useRef<WimHofPhase>('idle');
  const breathCountRef = useRef<number>(1);
  const breathSubPhaseRef = useRef<'inhale' | 'exhale'>('inhale');
  const currentRoundRef = useRef<number>(1);
  const totalRoundsRef = useRef<number>(3);
  const activeTargetRef = useRef<RetentionTarget>(activeTarget);
  const retentionElapsedRef = useRef<number>(0);

  // Sync refs with reactive state
  isPlayingRef.current = isPlaying;
  phaseRef.current = phase;
  breathCountRef.current = breathCount;
  breathSubPhaseRef.current = breathSubPhase;
  currentRoundRef.current = currentRound;
  totalRoundsRef.current = totalRounds;
  activeTargetRef.current = activeTarget;
  retentionElapsedRef.current = retentionElapsedSeconds;

  // Clear all background timers
  const clearAllTimers = useCallback(() => {
    if (hyperventilationTimerRef.current) {
      clearTimeout(hyperventilationTimerRef.current);
      hyperventilationTimerRef.current = null;
    }
    if (retentionTimerRef.current) {
      clearInterval(retentionTimerRef.current);
      retentionTimerRef.current = null;
    }
    if (recoveryTimerRef.current) {
      clearInterval(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
    }
    if (restTimerRef.current) {
      clearInterval(restTimerRef.current);
      restTimerRef.current = null;
    }
  }, []);

  // Update retention seconds left when target changes in idle mode
  useEffect(() => {
    if (phase === 'idle') {
      setRetentionSecondsLeft(activeTarget > 0 ? activeTarget : 0);
      setRetentionElapsedSeconds(0);
      retentionElapsedRef.current = 0;
    }
  }, [activeTarget, phase]);

  // Forward declaration of advanceToNextRound ref for recursion in rest timer
  const advanceToNextRoundRef = useRef<() => void>(() => {});

  // 1. Recovery Breath Phase (15s Hold on full inhale)
  const startRecoveryPhase = useCallback(() => {
    clearAllTimers();
    wimHofAudioEngine.stopRetentionDrone();

    const finalElapsed = retentionElapsedRef.current;
    const currentTarget = activeTargetRef.current;

    // Save round result
    setRoundHistory((prev) => [
      ...prev,
      {
        roundNumber: currentRoundRef.current,
        retentionSeconds: finalElapsed,
        targetSeconds: currentTarget,
      },
    ]);

    phaseRef.current = 'recovery';
    setPhase('recovery');
    isPlayingRef.current = true;
    setIsPlaying(true);
    setRecoverySecondsLeft(RECOVERY_DURATION_S);

    safeHaptic.phaseChange('inhale', true);

    // Play recovery bell at start
    wimHofAudioEngine.playRecoveryBell();

    cancelAnimation(breathScale);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);
    cancelAnimation(starlightRotation);

    // Quick expansion to maximum scale 1.7 with warm golden aura
    breathScale.value = withTiming(1.7, {
      duration: 1600,
      easing: Easing.out(Easing.quad),
    });
    glowOpacity.value = withTiming(0.95, { duration: 1600 });

    // 15-second arc countdown progress ring
    phaseProgress.value = 0.0;
    phaseProgress.value = withTiming(1.0, {
      duration: RECOVERY_DURATION_S * 1000,
      easing: Easing.linear,
    });

    recoveryTimerRef.current = setInterval(() => {
      setRecoverySecondsLeft((prev) => {
        if (prev <= 1) {
          clearAllTimers();
          safeHaptic.completed(true);
          wimHofAudioEngine.playRecoveryBell();

          // Gentle contraction back to baseline
          breathScale.value = withTiming(1.0, {
            duration: 1400,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          });
          glowOpacity.value = withTiming(0.35, { duration: 1400 });

          if (currentRoundRef.current >= totalRoundsRef.current) {
            phaseRef.current = 'sessionComplete';
            setPhase('sessionComplete');
            isPlayingRef.current = false;
            setIsPlaying(false);
          } else {
            phaseRef.current = 'roundSummary';
            setPhase('roundSummary');
            setRestSecondsLeft(5);

            // 5-second gentle recovery intermission before next round
            restTimerRef.current = setInterval(() => {
              setRestSecondsLeft((r) => {
                if (r <= 1) {
                  if (restTimerRef.current) clearInterval(restTimerRef.current);
                  advanceToNextRoundRef.current();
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
  }, [breathScale, clearAllTimers, glowOpacity, phaseProgress, starlightRotation]);

  // "Вдихнути зараз" Emergency Override Action
  const stopRetention = useCallback(() => {
    safeHaptic.selection(true);
    startRecoveryPhase();
  }, [startRecoveryPhase]);

  // 2. Start Retention Phase (Hold breath on exhale 1:00 - 5:00 min)
  const startRetentionPhase = useCallback(() => {
    clearAllTimers();
    phaseRef.current = 'retention';
    setPhase('retention');
    isPlayingRef.current = true;
    setIsPlaying(true);

    const targetSec = activeTargetRef.current;
    retentionElapsedRef.current = 0;
    setRetentionElapsedSeconds(0);
    setRetentionSecondsLeft(targetSec > 0 ? targetSec : 0);

    safeHaptic.phaseChange('holdOut', true);

    // Start theta binaural drone (~6 Hz)
    wimHofAudioEngine.startRetentionDrone();

    cancelAnimation(breathScale);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);
    cancelAnimation(starlightRotation);

    // Settle into peaceful resting baseline 1.0 with slow hypnotic shimmer
    breathScale.value = withRepeat(
      withSequence(
        withTiming(1.02, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.98, { duration: 2000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
    glowOpacity.value = 0.45;

    // Slow hypnotic celestial starlight rotation
    starlightRotation.value = 0;
    starlightRotation.value = withRepeat(
      withTiming(360, { duration: 8000, easing: Easing.linear }),
      -1,
      false
    );

    // Circular timer progress ring filling up
    phaseProgress.value = 0.0;
    if (targetSec > 0) {
      phaseProgress.value = withTiming(1.0, {
        duration: targetSec * 1000,
        easing: Easing.linear,
      });
    }

    retentionTimerRef.current = setInterval(() => {
      retentionElapsedRef.current += 1;
      setRetentionElapsedSeconds(retentionElapsedRef.current);

      if (targetSec > 0) {
        setRetentionSecondsLeft((prevLeft) => {
          const nextLeft = prevLeft - 1;
          if (nextLeft <= 0) {
            stopRetention();
            return 0;
          }
          return nextLeft;
        });
      } else {
        if (retentionElapsedRef.current >= MAX_FREE_RETENTION_SECONDS) {
          stopRetention();
        }
      }
    }, 1000);
  }, [
    breathScale,
    clearAllTimers,
    glowOpacity,
    phaseProgress,
    starlightRotation,
    stopRetention,
  ]);

  // 3. Hyperventilation breath step execution
  const runBreathStep = useCallback(
    (count: number, subPhase: 'inhale' | 'exhale') => {
      // Must be actively playing and in hyperventilation phase
      if (!isPlayingRef.current || phaseRef.current !== 'hyperventilation') return;

      breathCountRef.current = count;
      setBreathCount(count);
      breathSubPhaseRef.current = subPhase;
      setBreathSubPhase(subPhase);

      const isLastBreath = count >= TOTAL_BREATHS_PER_ROUND;

      if (subPhase === 'inhale') {
        // Inhale: Airy rising sweep 180 -> 420 Hz over 1.8s
        wimHofAudioEngine.playInhale(1.8);
        safeHaptic.phaseChange('inhale', true);

        // Orb expands from 1.0 to 1.65
        breathScale.value = withTiming(1.65, {
          duration: INHALE_DURATION_MS,
          easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        });
        phaseProgress.value = 0;
        phaseProgress.value = withTiming(1, {
          duration: INHALE_DURATION_MS,
          easing: Easing.linear,
        });
        glowOpacity.value = withTiming(0.9, { duration: INHALE_DURATION_MS });

        hyperventilationTimerRef.current = setTimeout(() => {
          runBreathStep(count, 'exhale');
        }, INHALE_DURATION_MS);
      } else {
        // Exhale: Gentle warm falling whoosh 320 -> 120 Hz over 1.4s
        wimHofAudioEngine.playExhale(1.4);
        safeHaptic.phaseChange('exhale', true);

        // Orb contracts back to 1.0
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
            wimHofAudioEngine.playFinalBreathCue();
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
  const startHyperventilation = useCallback(
    (initialCount: number = 1, initialSubPhase: 'inhale' | 'exhale' = 'inhale') => {
      clearAllTimers();
      wimHofAudioEngine.stopRetentionDrone();

      // Synchronously set running flags
      isPlayingRef.current = true;
      setIsPlaying(true);
      phaseRef.current = 'hyperventilation';
      setPhase('hyperventilation');

      breathCountRef.current = initialCount;
      setBreathCount(initialCount);
      breathSubPhaseRef.current = initialSubPhase;
      setBreathSubPhase(initialSubPhase);

      runBreathStep(initialCount, initialSubPhase);
    },
    [clearAllTimers, runBreathStep]
  );

  // Advance to next round
  const advanceToNextRound = useCallback(() => {
    clearAllTimers();
    wimHofAudioEngine.stopRetentionDrone();
    safeHaptic.selection(true);

    const nextRound = currentRoundRef.current + 1;
    currentRoundRef.current = nextRound;
    setCurrentRound(nextRound);

    startHyperventilation(1, 'inhale');
  }, [clearAllTimers, startHyperventilation]);

  advanceToNextRoundRef.current = advanceToNextRound;

  // Master Play / Pause toggle
  const togglePlayPause = useCallback(async () => {
    safeHaptic.selection(true);

    // CRITICAL: Unlock/Resume AudioContext synchronously on user gesture
    await wimHofAudioEngine.unlockAudio();

    if (phaseRef.current === 'idle') {
      startHyperventilation(1, 'inhale');
    } else if (phaseRef.current === 'hyperventilation') {
      if (isPlayingRef.current) {
        // Pause hyperventilation
        clearAllTimers();
        isPlayingRef.current = false;
        setIsPlaying(false);
        cancelAnimation(breathScale);
        cancelAnimation(phaseProgress);
        cancelAnimation(glowOpacity);
        breathScale.value = withTiming(1.0, { duration: 300 });
        glowOpacity.value = withTiming(0.35, { duration: 300 });
      } else {
        // Resume hyperventilation from current breath count & subphase
        startHyperventilation(breathCountRef.current, breathSubPhaseRef.current);
      }
    } else if (phaseRef.current === 'retention') {
      // In retention, master button immediately advances to recovery
      stopRetention();
    } else if (phaseRef.current === 'recovery') {
      // Allow user to finish recovery breath early
      clearAllTimers();
      wimHofAudioEngine.playRecoveryBell();
      safeHaptic.completed(true);
      if (currentRoundRef.current >= totalRoundsRef.current) {
        phaseRef.current = 'sessionComplete';
        setPhase('sessionComplete');
        isPlayingRef.current = false;
        setIsPlaying(false);
      } else {
        phaseRef.current = 'roundSummary';
        setPhase('roundSummary');
        setRestSecondsLeft(5);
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
    } else if (phaseRef.current === 'roundSummary') {
      if (restTimerRef.current) clearInterval(restTimerRef.current);
      advanceToNextRound();
    } else if (phaseRef.current === 'sessionComplete') {
      resetSession();
    }
  }, [
    advanceToNextRound,
    breathScale,
    clearAllTimers,
    glowOpacity,
    phaseProgress,
    startHyperventilation,
    stopRetention,
  ]);

  // Reset entire session
  const resetSession = useCallback(() => {
    clearAllTimers();
    wimHofAudioEngine.stopRetentionDrone();
    safeHaptic.selection(true);

    isPlayingRef.current = false;
    setIsPlaying(false);
    phaseRef.current = 'idle';
    setPhase('idle');
    currentRoundRef.current = 1;
    setCurrentRound(1);
    breathCountRef.current = 1;
    setBreathCount(1);
    breathSubPhaseRef.current = 'inhale';
    setBreathSubPhase('inhale');
    retentionElapsedRef.current = 0;
    setRetentionElapsedSeconds(0);
    setRetentionSecondsLeft(activeTarget > 0 ? activeTarget : 0);
    setRecoverySecondsLeft(RECOVERY_DURATION_S);
    setRoundHistory([]);
    setRestSecondsLeft(5);

    cancelAnimation(breathScale);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);
    cancelAnimation(starlightRotation);

    breathScale.value = withTiming(1.0, { duration: 400 });
    phaseProgress.value = 0.0;
    glowOpacity.value = 0.35;
    starlightRotation.value = 0.0;
  }, [
    activeTarget,
    breathScale,
    clearAllTimers,
    glowOpacity,
    phaseProgress,
    starlightRotation,
  ]);

  // Change retention target option
  const handleSelectRetentionTarget = useCallback(
    (target: RetentionTarget) => {
      safeHaptic.selection(true);
      setSelectedTarget(target);
      if (phaseRef.current === 'idle') {
        setRetentionSecondsLeft(target > 0 ? target : 0);
        setRetentionElapsedSeconds(0);
        retentionElapsedRef.current = 0;
      }
    },
    []
  );

  // Clean up audio & timers on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
      wimHofAudioEngine.stopRetentionDrone();
    };
  }, [clearAllTimers]);

  return {
    isPlaying,
    totalRounds,
    currentRound,
    phase,
    breathCount,
    breathSubPhase,
    activeTarget,
    selectedTarget,
    retentionSecondsLeft,
    retentionElapsedSeconds,
    recoverySecondsLeft,
    roundHistory,
    restSecondsLeft,
    breathScale,
    phaseProgress,
    glowOpacity,
    starlightRotation,
    setTotalRounds,
    handleSelectRetentionTarget,
    stopRetention,
    advanceToNextRound,
    togglePlayPause,
    resetSession,
  };
}
