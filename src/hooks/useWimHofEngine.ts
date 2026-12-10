import { useState, useEffect, useRef, useCallback } from 'react';
import {
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  withSpring,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { WimHofPhase, RetentionTarget, RoundResult } from '../types/wimHof';
import { audioPlayer } from '../utils/audioPlayer';
import { voiceGuidance } from '../utils/voiceGuidance';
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

function formatMilestoneMessage(seconds: number, isRemaining: boolean): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  if (mins === 0) {
    return isRemaining ? `Залишилось ${secs} секунд` : `Пройшло ${secs} секунд`;
  }
  if (secs === 0) {
    if (mins === 1) {
      return isRemaining ? 'Залишилась 1 хвилина' : 'Пройшла 1 хвилина';
    }
    const unit = mins >= 2 && mins <= 4 ? 'хвилини' : 'хвилин';
    return isRemaining ? `Залишилось ${mins} ${unit}` : `Пройшло ${mins} ${unit}`;
  }
  return isRemaining
    ? `Залишилось ${mins} хв ${secs} с`
    : `Пройшло ${mins} хв ${secs} с`;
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

  // Retention timing & 30s milestone notice
  const [retentionSecondsLeft, setRetentionSecondsLeft] = useState<number>(
    activeTarget > 0 ? activeTarget : 0
  );
  const [retentionElapsedSeconds, setRetentionElapsedSeconds] = useState<number>(0);
  const [retentionMilestoneText, setRetentionMilestoneText] = useState<string | null>(null);

  // Recovery & summary timing
  const [recoverySecondsLeft, setRecoverySecondsLeft] = useState<number>(RECOVERY_DURATION_S);
  const [roundHistory, setRoundHistory] = useState<RoundResult[]>([]);
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(5);

  // Reanimated Shared Values for 60fps UI Thread Animation
  const breathScale = useSharedValue(1.0);
  const liquidLevel = useSharedValue(0.0);
  const phaseProgress = useSharedValue(0.0);
  const glowOpacity = useSharedValue(0.35);
  const starlightRotation = useSharedValue(0.0);
  const counterScale = useSharedValue(1.0);

  // Timers refs
  const hyperventilationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retentionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recoveryTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const restTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const milestoneClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Synchronous State refs
  const isPlayingRef = useRef<boolean>(false);
  const phaseRef = useRef<WimHofPhase>('idle');
  const breathCountRef = useRef<number>(1);
  const breathSubPhaseRef = useRef<'inhale' | 'exhale'>('inhale');
  const currentRoundRef = useRef<number>(1);
  const totalRoundsRef = useRef<number>(3);
  const activeTargetRef = useRef<RetentionTarget>(activeTarget);
  const retentionElapsedRef = useRef<number>(0);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    phaseRef.current = phase;
    breathCountRef.current = breathCount;
    breathSubPhaseRef.current = breathSubPhase;
    currentRoundRef.current = currentRound;
    totalRoundsRef.current = totalRounds;
    activeTargetRef.current = activeTarget;
    retentionElapsedRef.current = retentionElapsedSeconds;
  }, [
    isPlaying,
    phase,
    breathCount,
    breathSubPhase,
    currentRound,
    totalRounds,
    activeTarget,
    retentionElapsedSeconds,
  ]);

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
    if (milestoneClearTimerRef.current) {
      clearTimeout(milestoneClearTimerRef.current);
      milestoneClearTimerRef.current = null;
    }
  }, []);

  const advanceToNextRoundRef = useRef<() => void>(() => {});
  const runBreathStepRef = useRef<(count: number, subPhase: 'inhale' | 'exhale') => void>(() => {});

  // 1. Recovery Breath Phase (15s Hold on full inhale)
  const startRecoveryPhase = useCallback(() => {
    clearAllTimers();
    setRetentionMilestoneText(null);

    const finalElapsed = retentionElapsedRef.current;
    const currentTarget = activeTargetRef.current;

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

    // Clear bell.mp3 chime + return ambient.mp3 volume back to calibrated baseline (25%)
    audioPlayer.startRecoveryPhase();
    voiceGuidance.speakRetentionFinishRecovery();

    cancelAnimation(breathScale);
    cancelAnimation(liquidLevel);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);
    cancelAnimation(starlightRotation);

    breathScale.set(
      withTiming(1.68, {
        duration: 1600,
        easing: Easing.out(Easing.quad),
      })
    );
    // Vessel fills smoothly to 100% golden glow on 15s recovery inhale
    liquidLevel.set(
      withTiming(1.0, {
        duration: 1500,
        easing: Easing.out(Easing.quad),
      })
    );
    glowOpacity.set(withTiming(0.95, { duration: 1600 }));

    phaseProgress.set(0.0);
    phaseProgress.set(
      withTiming(1.0, {
        duration: RECOVERY_DURATION_S * 1000,
        easing: Easing.linear,
      })
    );

    recoveryTimerRef.current = setInterval(() => {
      setRecoverySecondsLeft((prev) => {
        if (prev <= 1) {
          clearAllTimers();
          safeHaptic.completed(true);

          // Soft release chime + finish voice cue at 0s
          audioPlayer.playSoftReleaseChime();
          voiceGuidance.speakExerciseFinish();

          breathScale.set(
            withTiming(1.0, {
              duration: 1400,
              easing: Easing.bezier(0.4, 0.0, 0.2, 1),
            })
          );
          liquidLevel.set(
            withTiming(0.0, {
              duration: 1200,
              easing: Easing.bezier(0.4, 0.0, 0.2, 1),
            })
          );
          glowOpacity.set(withTiming(0.35, { duration: 1400 }));

          if (currentRoundRef.current >= totalRoundsRef.current) {
            audioPlayer.stopAmbient();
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
  }, [breathScale, clearAllTimers, glowOpacity, liquidLevel, phaseProgress, starlightRotation]);

  // "Вдихнути зараз" button action
  const stopRetention = useCallback(() => {
    safeHaptic.selection(true);
    startRecoveryPhase();
  }, [startRecoveryPhase]);

  // 2. Start Retention Phase (Hold breath on exhale)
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
    setRetentionMilestoneText(null);

    safeHaptic.phaseChange('holdOut', true);

    // Play bell.mp3 & seamlessly duck ambient.mp3 from 0.30 down to 0.10
    audioPlayer.startRetentionHold();

    cancelAnimation(breathScale);
    cancelAnimation(liquidLevel);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);
    cancelAnimation(starlightRotation);

    // Vessel stays empty/transparent during retention
    liquidLevel.set(withTiming(0.0, { duration: 350 }));

    breathScale.set(
      withRepeat(
        withSequence(
          withTiming(1.02, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.98, { duration: 2000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
    glowOpacity.set(0.45);

    starlightRotation.set(0);
    starlightRotation.set(
      withRepeat(
        withTiming(360, { duration: 8000, easing: Easing.linear }),
        -1,
        false
      )
    );

    phaseProgress.set(0.0);
    if (targetSec > 0) {
      phaseProgress.set(
        withTiming(1.0, {
          duration: targetSec * 1000,
          easing: Easing.linear,
        })
      );
    }

    retentionTimerRef.current = setInterval(() => {
      retentionElapsedRef.current += 1;
      const elapsed = retentionElapsedRef.current;
      setRetentionElapsedSeconds(elapsed);

      if (targetSec > 0) {
        const remaining = targetSec - elapsed;
        setRetentionSecondsLeft(Math.max(0, remaining));

        if (remaining <= 0) {
          stopRetention();
          return;
        }

        // Soft rhythmic tick every second
        audioPlayer.playRetentionTick();

        // Every 30-second interval milestone notification
        if (elapsed % 30 === 0) {
          audioPlayer.playMilestoneChime();
          setRetentionMilestoneText(formatMilestoneMessage(remaining, true));
          if (milestoneClearTimerRef.current) clearTimeout(milestoneClearTimerRef.current);
          milestoneClearTimerRef.current = setTimeout(() => {
            setRetentionMilestoneText(null);
          }, 4000);
        }
      } else {
        // Free mode
        if (elapsed >= MAX_FREE_RETENTION_SECONDS) {
          stopRetention();
          return;
        }

        audioPlayer.playRetentionTick();

        if (elapsed % 30 === 0) {
          audioPlayer.playMilestoneChime();
          setRetentionMilestoneText(formatMilestoneMessage(elapsed, false));
          if (milestoneClearTimerRef.current) clearTimeout(milestoneClearTimerRef.current);
          milestoneClearTimerRef.current = setTimeout(() => {
            setRetentionMilestoneText(null);
          }, 4000);
        }
      }
    }, 1000);
  }, [
    breathScale,
    clearAllTimers,
    glowOpacity,
    liquidLevel,
    phaseProgress,
    starlightRotation,
    stopRetention,
  ]);

  // 3. Hyperventilation breath step execution
  const runBreathStep = useCallback(
    (count: number, subPhase: 'inhale' | 'exhale') => {
      if (!isPlayingRef.current || phaseRef.current !== 'hyperventilation') return;

      breathCountRef.current = count;
      setBreathCount(count);
      breathSubPhaseRef.current = subPhase;
      setBreathSubPhase(subPhase);

      const isLastBreath = count >= TOTAL_BREATHS_PER_ROUND;

      if (subPhase === 'inhale') {
        counterScale.set(1.14);
        counterScale.set(withSpring(1.0, { damping: 14, stiffness: 180 }));

        // Balanced inhale.mp3 playback (volume: 0.85)
        audioPlayer.playInhale(INHALE_DURATION_MS / 1000);
        safeHaptic.phaseChange('inhale', true);

        // Key natural Ukrainian voice cues (never spam every breath)
        if (count === 1) {
          voiceGuidance.speakExerciseStart();
        } else if (count === 28) {
          voiceGuidance.speakBeforeFinalBreaths();
        } else if (isLastBreath) {
          voiceGuidance.speakLastBreathAndRetention();
        }

        breathScale.set(
          withTiming(1.65, {
            duration: INHALE_DURATION_MS,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );
        liquidLevel.set(0.0);
        liquidLevel.set(
          withTiming(1.0, {
            duration: INHALE_DURATION_MS,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );
        phaseProgress.set(0);
        phaseProgress.set(
          withTiming(1, {
            duration: INHALE_DURATION_MS,
            easing: Easing.linear,
          })
        );
        glowOpacity.set(withTiming(0.92, { duration: INHALE_DURATION_MS }));

        hyperventilationTimerRef.current = setTimeout(() => {
          runBreathStepRef.current(count, 'exhale');
        }, INHALE_DURATION_MS);
      } else {
        // Balanced exhale.mp3 playback (volume: 0.85)
        audioPlayer.playExhale(EXHALE_DURATION_MS / 1000);
        safeHaptic.phaseChange('exhale', true);

        breathScale.set(
          withTiming(1.0, {
            duration: EXHALE_DURATION_MS,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );
        liquidLevel.set(1.0);
        liquidLevel.set(
          withTiming(0.0, {
            duration: EXHALE_DURATION_MS,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );
        phaseProgress.set(1);
        phaseProgress.set(
          withTiming(0, {
            duration: EXHALE_DURATION_MS,
            easing: Easing.linear,
          })
        );
        glowOpacity.set(withTiming(0.35, { duration: EXHALE_DURATION_MS }));

        hyperventilationTimerRef.current = setTimeout(() => {
          if (isLastBreath) {
            // Exhale #30 completes -> transitions immediately into Retention with bell + ambient duck
            startRetentionPhase();
          } else {
            runBreathStepRef.current(count + 1, 'inhale');
          }
        }, EXHALE_DURATION_MS);
      }
    },
    [breathScale, counterScale, glowOpacity, liquidLevel, phaseProgress, startRetentionPhase]
  );

  useEffect(() => {
    runBreathStepRef.current = runBreathStep;
  }, [runBreathStep]);

  // Start Hyperventilation phase + start ambient.mp3 at 0.30 volume
  const startHyperventilation = useCallback(
    (initialCount: number = 1, initialSubPhase: 'inhale' | 'exhale' = 'inhale') => {
      clearAllTimers();
      setRetentionMilestoneText(null);

      // Start looped background ambient.mp3 immediately at calibrated 25% volume
      audioPlayer.startAmbient();

      isPlayingRef.current = true;
      setIsPlaying(true);
      phaseRef.current = 'hyperventilation';
      setPhase('hyperventilation');

      breathCountRef.current = initialCount;
      setBreathCount(initialCount);
      breathSubPhaseRef.current = initialSubPhase;
      setBreathSubPhase(initialSubPhase);

      runBreathStepRef.current(initialCount, initialSubPhase);
    },
    [clearAllTimers]
  );

  // Advance to next round
  const advanceToNextRound = useCallback(() => {
    clearAllTimers();
    safeHaptic.selection(true);

    const nextRound = currentRoundRef.current + 1;
    currentRoundRef.current = nextRound;
    setCurrentRound(nextRound);

    startHyperventilation(1, 'inhale');
  }, [clearAllTimers, startHyperventilation]);

  useEffect(() => {
    advanceToNextRoundRef.current = advanceToNextRound;
  }, [advanceToNextRound]);

  // Reset entire session
  const resetSession = useCallback(() => {
    clearAllTimers();
    audioPlayer.stopActiveBreath();
    audioPlayer.stopAmbient();
    voiceGuidance.stop();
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
    setRetentionMilestoneText(null);
    const defaultRound1Target = selectedTarget !== null ? selectedTarget : getProgressiveTarget(1);
    setRetentionSecondsLeft(defaultRound1Target > 0 ? defaultRound1Target : 0);
    setRecoverySecondsLeft(RECOVERY_DURATION_S);
    setRoundHistory([]);
    setRestSecondsLeft(5);

    cancelAnimation(breathScale);
    cancelAnimation(liquidLevel);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);
    cancelAnimation(starlightRotation);

    // Vessel stays empty/transparent during retention
    liquidLevel.set(withTiming(0.0, { duration: 350 }));

    breathScale.set(withTiming(1.0, { duration: 400 }));
    phaseProgress.set(0.0);
    glowOpacity.set(0.35);
    starlightRotation.set(0.0);
    counterScale.set(1.0);
  }, [
    breathScale,
    clearAllTimers,
    counterScale,
    glowOpacity,
    liquidLevel,
    phaseProgress,
    selectedTarget,
    starlightRotation,
  ]);

  // Master Play / Pause toggle
  const togglePlayPause = useCallback(async () => {
    safeHaptic.selection(true);

    // Pre-load & unlock HTML5 Audio elements + Web Audio on user interaction
    await audioPlayer.unlockAudio();

    if (phaseRef.current === 'idle') {
      startHyperventilation(1, 'inhale');
    } else if (phaseRef.current === 'hyperventilation') {
      if (isPlayingRef.current) {
        clearAllTimers();
        audioPlayer.stopActiveBreath();
        audioPlayer.stopAmbient();
        voiceGuidance.stop();
        isPlayingRef.current = false;
        setIsPlaying(false);
        cancelAnimation(breathScale);
        cancelAnimation(liquidLevel);
        cancelAnimation(phaseProgress);
        cancelAnimation(glowOpacity);
        breathScale.set(withTiming(1.0, { duration: 300 }));
        liquidLevel.set(withTiming(0.0, { duration: 300 }));
        glowOpacity.set(withTiming(0.35, { duration: 300 }));
      } else {
        startHyperventilation(breathCountRef.current, breathSubPhaseRef.current);
      }
    } else if (phaseRef.current === 'retention') {
      stopRetention();
    } else if (phaseRef.current === 'recovery') {
      clearAllTimers();
      audioPlayer.playSoftReleaseChime();
      voiceGuidance.speakExerciseFinish();
      safeHaptic.completed(true);
      if (currentRoundRef.current >= totalRoundsRef.current) {
        audioPlayer.stopAmbient();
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
    liquidLevel,
    phaseProgress,
    resetSession,
    startHyperventilation,
    stopRetention,
  ]);

  const handleSelectRetentionTarget = useCallback((target: RetentionTarget) => {
    safeHaptic.selection(true);
    setSelectedTarget(target);
    if (phaseRef.current === 'idle') {
      setRetentionSecondsLeft(target > 0 ? target : 0);
      setRetentionElapsedSeconds(0);
      retentionElapsedRef.current = 0;
    }
  }, []);

  const handleSetTotalRounds = useCallback((updater: number | ((prev: number) => number)) => {
    setTotalRounds((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      totalRoundsRef.current = next;
      return next;
    });
  }, []);

  const skipToRetention = useCallback(async () => {
    safeHaptic.selection(true);
    await audioPlayer.unlockAudio();
    voiceGuidance.stop();
    audioPlayer.stopActiveBreath();
    startRetentionPhase();
  }, [startRetentionPhase]);

  useEffect(() => {
    return () => {
      clearAllTimers();
      audioPlayer.stopActiveBreath();
      audioPlayer.stopAmbient();
      voiceGuidance.stop();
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
    retentionMilestoneText,
    recoverySecondsLeft,
    roundHistory,
    restSecondsLeft,
    breathScale,
    liquidLevel,
    phaseProgress,
    glowOpacity,
    starlightRotation,
    counterScale,
    setTotalRounds: handleSetTotalRounds,
    handleSelectRetentionTarget,
    stopRetention,
    skipToRetention,
    advanceToNextRound,
    togglePlayPause,
    resetSession,
  };
}
