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

// Progressive default retention targets: Round 1 = 1:30, Round 2 = 2:00, Round 3 = 3:00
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

  // State refs for async callbacks
  const phaseRef = useRef<WimHofPhase>(phase);
  phaseRef.current = phase;

  const currentRoundRef = useRef<number>(currentRound);
  currentRoundRef.current = currentRound;

  const totalRoundsRef = useRef<number>(totalRounds);
  totalRoundsRef.current = totalRounds;

  const activeTargetRef = useRef<RetentionTarget>(activeTarget);
  activeTargetRef.current = activeTarget;

  const retentionElapsedRef = useRef<number>(retentionElapsedSeconds);
  retentionElapsedRef.current = retentionElapsedSeconds;

  // Clear all background timers
  const clearAllTimers = useCallback(() => {
    if (hyperventilationTimerRef.current) clearTimeout(hyperventilationTimerRef.current);
    if (retentionTimerRef.current) clearInterval(retentionTimerRef.current);
    if (recoveryTimerRef.current) clearInterval(recoveryTimerRef.current);
    if (restTimerRef.current) clearInterval(restTimerRef.current);
  }, []);

  // Update retention seconds left when target changes in idle mode
  useEffect(() => {
    if (phase === 'idle') {
      setRetentionSecondsLeft(activeTarget > 0 ? activeTarget : 0);
      setRetentionElapsedSeconds(0);
    }
  }, [activeTarget, phase]);

  // 1. Advance to Recovery Breath Phase (15s Hold on full inhale)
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

    setPhase('recovery');
    setRecoverySecondsLeft(RECOVERY_DURATION_S);
    safeHaptic.phaseChange('inhale', true);

    // Play recovery bell at start
    wimHofAudioEngine.playRecoveryBell();

    cancelAnimation(breathScale);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);
    cancelAnimation(starlightRotation);

    // Quick expansion to maximum scale 1.7 with warm golden aura that holds steady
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
          // Recovery finished!
          clearAllTimers();
          safeHaptic.completed(true);
          wimHofAudioEngine.playRecoveryBell(); // Tibetan singing bowl marking end

          // Gentle contraction back to baseline
          breathScale.value = withTiming(1.0, {
            duration: 1400,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          });
          glowOpacity.value = withTiming(0.35, { duration: 1400 });

          // Check if session complete
          if (currentRoundRef.current >= totalRoundsRef.current) {
            setPhase('sessionComplete');
          } else {
            setPhase('roundSummary');
            setRestSecondsLeft(5);

            // 5-second gentle recovery intermission before next round starts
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
  }, [breathScale, clearAllTimers, glowOpacity, phaseProgress, starlightRotation]);

  // "Вдихнути зараз" Emergency Override Action
  const stopRetention = useCallback(() => {
    safeHaptic.selection(true);
    startRecoveryPhase();
  }, [startRecoveryPhase]);

  // 2. Start Retention Phase (Hold breath on exhale 1:00 - 5:00 min)
  const startRetentionPhase = useCallback(() => {
    clearAllTimers();
    setPhase('retention');

    const targetSec = activeTargetRef.current;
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

    // Slow hypnotic celestial starlight rotation (8s per revolution)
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
      setRetentionElapsedSeconds((prevElapsed) => {
        const nextElapsed = prevElapsed + 1;

        if (targetSec > 0) {
          // Countdown mode
          setRetentionSecondsLeft((prevLeft) => {
            const nextLeft = prevLeft - 1;
            if (nextLeft <= 0) {
              // Timer expired automatically!
              stopRetention();
              return 0;
            }
            return nextLeft;
          });
        } else {
          // Free mode: safety cap at 5 minutes
          if (nextElapsed >= MAX_FREE_RETENTION_SECONDS) {
            stopRetention();
            return nextElapsed;
          }
        }

        return nextElapsed;
      });
    }, 1000);
  }, [
    breathScale,
    clearAllTimers,
    glowOpacity,
    phaseProgress,
    starlightRotation,
    stopRetention,
  ]);

  // 3. Hyperventilation breath loop (30 deep paced breaths)
  const runBreathStep = useCallback(
    (count: number, subPhase: 'inhale' | 'exhale') => {
      if (phaseRef.current !== 'hyperventilation') return;

      setBreathCount(count);
      setBreathSubPhase(subPhase);

      const isLastBreath = count >= TOTAL_BREATHS_PER_ROUND;

      if (subPhase === 'inhale') {
        // Inhale: Airy rising sweep 180 -> 420 Hz over 1.8s
        wimHofAudioEngine.playInhale(1.8);
        safeHaptic.phaseChange('inhale', true);

        // Pulsating orb expanding rapidly from 1.0 to 1.65 with bright radial light bloom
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

        // Softly contracting back to 1.0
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
            // Harmonic singing bowl / double chime cue (528 Hz / 432 Hz)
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
  const startHyperventilation = useCallback(() => {
    clearAllTimers();
    wimHofAudioEngine.stopRetentionDrone();
    setPhase('hyperventilation');
    setBreathCount(1);
    setBreathSubPhase('inhale');

    // Run breath #1
    runBreathStep(1, 'inhale');
  }, [clearAllTimers, runBreathStep]);

  // Advance to next round
  const advanceToNextRound = useCallback(() => {
    clearAllTimers();
    wimHofAudioEngine.stopRetentionDrone();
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

  // Master Play / Pause / Next toggle
  const togglePlayPause = useCallback(() => {
    safeHaptic.selection(true);
    wimHofAudioEngine.unlockAudio();

    if (phase === 'idle') {
      startHyperventilation();
    } else if (phase === 'hyperventilation') {
      // Pause
      clearAllTimers();
      setPhase('idle');
      cancelAnimation(breathScale);
      cancelAnimation(phaseProgress);
      cancelAnimation(glowOpacity);
      cancelAnimation(starlightRotation);
      breathScale.value = withTiming(1.0, { duration: 300 });
      glowOpacity.value = withTiming(0.35, { duration: 300 });
    } else if (phase === 'retention') {
      stopRetention();
    } else if (phase === 'roundSummary') {
      if (restTimerRef.current) clearInterval(restTimerRef.current);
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
    starlightRotation,
    startHyperventilation,
    stopRetention,
  ]);

  // Reset entire session
  const resetSession = useCallback(() => {
    clearAllTimers();
    wimHofAudioEngine.stopRetentionDrone();
    safeHaptic.selection(true);

    setPhase('idle');
    setCurrentRound(1);
    setBreathCount(1);
    setBreathSubPhase('inhale');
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
      if (phase === 'idle') {
        setRetentionSecondsLeft(target > 0 ? target : 0);
        setRetentionElapsedSeconds(0);
      }
    },
    [phase]
  );

  // Clean up audio & timers on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
      wimHofAudioEngine.stopRetentionDrone();
    };
  }, [clearAllTimers]);

  return {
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
