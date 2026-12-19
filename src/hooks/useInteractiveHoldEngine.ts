import { useState, useRef, useCallback, useEffect } from 'react';
import {
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { BreathingPattern } from '../types/breathing';
import { audioPlayer } from '../utils/audioPlayer';
import { safeHaptic } from '../utils/haptics';

export type InteractiveHoldPhase =
  | 'ready'
  | 'inhale'
  | 'holdIn'
  | 'exhale'
  | 'holdOut';

export function isInteractiveEligiblePattern(patternId: string): boolean {
  return patternId === 'box-breathing' || patternId === 'relax-478';
}

export function useInteractiveHoldEngine(pattern: BreathingPattern) {
  const [interactivePhase, setInteractivePhase] =
    useState<InteractiveHoldPhase>('ready');
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [cycleCount, setCycleCount] = useState<number>(0);
  const [hasCompletedCycle, setHasCompletedCycle] = useState<boolean>(false);
  const [releasedEarlyNotice, setReleasedEarlyNotice] = useState<boolean>(false);

  const liquidLevel = useSharedValue(0.0);
  const glowOpacity = useSharedValue(0.35);

  const isPressedRef = useRef<boolean>(false);
  const phaseRef = useRef<InteractiveHoldPhase>('ready');
  const patternRef = useRef<BreathingPattern>(pattern);

  const phaseIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    patternRef.current = pattern;
  }, [pattern]);

  const clearTimers = useCallback(() => {
    if (phaseIntervalRef.current) {
      clearInterval(phaseIntervalRef.current);
      phaseIntervalRef.current = null;
    }
    if (phaseTimeoutRef.current) {
      clearTimeout(phaseTimeoutRef.current);
      phaseTimeoutRef.current = null;
    }
  }, []);

  const getDurations = useCallback((p: BreathingPattern) => {
    const inhaleSec =
      p.phases.find((ph) => ph.phase === 'inhale')?.duration ?? 4;
    const holdInSec =
      p.phases.find((ph) => ph.phase === 'holdIn')?.duration ?? 4;
    const exhaleSec =
      p.phases.find((ph) => ph.phase === 'exhale')?.duration ?? 4;
    const holdOutSec =
      p.phases.find((ph) => ph.phase === 'holdOut')?.duration ?? 0;
    return { inhaleSec, holdInSec, exhaleSec, holdOutSec };
  }, []);

  const startHoldOutOrReady = useCallback(() => {
    clearTimers();
    const currentPattern = patternRef.current;
    const { holdOutSec } = getDurations(currentPattern);

    setCycleCount((c) => c + 1);
    setHasCompletedCycle(true);

    if (holdOutSec > 0) {
      phaseRef.current = 'holdOut';
      setInteractivePhase('holdOut');
      setSecondsLeft(holdOutSec);
      void safeHaptic.light(true);

      let rem = holdOutSec;
      phaseIntervalRef.current = setInterval(() => {
        rem -= 1;
        setSecondsLeft(Math.max(0, rem));
        if (rem <= 0) {
          clearTimers();
          phaseRef.current = 'ready';
          setInteractivePhase('ready');
          setSecondsLeft(0);
        }
      }, 1000);
    } else {
      phaseRef.current = 'ready';
      setInteractivePhase('ready');
      setSecondsLeft(0);
    }
  }, [clearTimers, getDurations]);

  const startExhalePhase = useCallback(() => {
    clearTimers();
    const currentPattern = patternRef.current;
    const { exhaleSec } = getDurations(currentPattern);

    phaseRef.current = 'exhale';
    setInteractivePhase('exhale');
    setSecondsLeft(exhaleSec);
    setReleasedEarlyNotice(false);

    void safeHaptic.light(true);
    audioPlayer.stopProceduralBreath(60);
    audioPlayer.playProceduralBreath('exhale', exhaleSec);

    cancelAnimation(liquidLevel);
    cancelAnimation(glowOpacity);
    liquidLevel.set(
      withTiming(0.0, {
        duration: exhaleSec * 1000,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      })
    );
    glowOpacity.set(
      withTiming(0.35, {
        duration: exhaleSec * 1000,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      })
    );

    let rem = exhaleSec;
    phaseIntervalRef.current = setInterval(() => {
      rem -= 1;
      setSecondsLeft(Math.max(0, rem));
      if (rem <= 0) {
        clearTimers();
        audioPlayer.stopProceduralBreath(80);
        startHoldOutOrReady();
      }
    }, 1000);
  }, [clearTimers, getDurations, glowOpacity, liquidLevel, startHoldOutOrReady]);

  const startHoldInPhase = useCallback(() => {
    clearTimers();
    const currentPattern = patternRef.current;
    const { holdInSec } = getDurations(currentPattern);

    phaseRef.current = 'holdIn';
    setInteractivePhase('holdIn');
    setSecondsLeft(holdInSec);

    void safeHaptic.light(true);
    audioPlayer.stopProceduralBreath(100);
    audioPlayer.playBell();

    cancelAnimation(liquidLevel);
    liquidLevel.set(1.0);
    cancelAnimation(glowOpacity);
    glowOpacity.set(
      withRepeat(
        withSequence(
          withTiming(0.92, { duration: 950, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.62, { duration: 950, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    let rem = holdInSec;
    phaseIntervalRef.current = setInterval(() => {
      rem = Math.max(0, rem - 1);
      setSecondsLeft(rem);
      if (rem <= 0 && phaseIntervalRef.current) {
        clearInterval(phaseIntervalRef.current);
        phaseIntervalRef.current = null;
      }
    }, 1000);
  }, [clearTimers, getDurations, glowOpacity, liquidLevel]);

  const handleHoldStart = useCallback(() => {
    // Allow press-in from ready or post-exhale pause ('holdOut')
    if (
      isPressedRef.current ||
      (phaseRef.current !== 'ready' && phaseRef.current !== 'holdOut')
    ) {
      return;
    }

    isPressedRef.current = true;
    clearTimers();
    setReleasedEarlyNotice(false);

    // Unlock AudioContext immediately on press-in for iOS Safari / Mobile PWA
    void audioPlayer.unlockAudio();
    audioPlayer.startAmbient();
    void safeHaptic.light(true);

    const { inhaleSec } = getDurations(patternRef.current);
    phaseRef.current = 'inhale';
    setInteractivePhase('inhale');
    setSecondsLeft(inhaleSec);

    audioPlayer.playProceduralBreath('inhale', inhaleSec);

    cancelAnimation(liquidLevel);
    cancelAnimation(glowOpacity);
    liquidLevel.set(0.0);
    liquidLevel.set(
      withTiming(1.0, {
        duration: inhaleSec * 1000,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      })
    );
    glowOpacity.set(
      withTiming(0.88, {
        duration: inhaleSec * 1000,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      })
    );

    let rem = inhaleSec;
    phaseIntervalRef.current = setInterval(() => {
      rem = Math.max(0, rem - 1);
      setSecondsLeft(rem);
      if (rem <= 0) {
        if (phaseIntervalRef.current) {
          clearInterval(phaseIntervalRef.current);
          phaseIntervalRef.current = null;
        }
        if (isPressedRef.current && phaseRef.current === 'inhale') {
          startHoldInPhase();
        }
      }
    }, 1000);
  }, [
    clearTimers,
    getDurations,
    glowOpacity,
    liquidLevel,
    startHoldInPhase,
  ]);

  const handleHoldEnd = useCallback(() => {
    if (!isPressedRef.current) return;
    isPressedRef.current = false;

    const current = phaseRef.current;
    if (current === 'holdIn') {
      // Finger lifted during/after Hold -> trigger full Exhale
      startExhalePhase();
    } else if (current === 'inhale') {
      // Early release before vessel filled -> fade out audio and smoothly drain back to 0%
      clearTimers();
      audioPlayer.stopProceduralBreath(120);
      void safeHaptic.light(true);

      phaseRef.current = 'ready';
      setInteractivePhase('ready');
      setSecondsLeft(0);
      setReleasedEarlyNotice(true);

      cancelAnimation(liquidLevel);
      cancelAnimation(glowOpacity);
      liquidLevel.set(
        withTiming(0.0, {
          duration: 420,
          easing: Easing.out(Easing.quad),
        })
      );
      glowOpacity.set(withTiming(0.35, { duration: 420 }));
    }
  }, [clearTimers, glowOpacity, liquidLevel, startExhalePhase]);

  const resetInteractive = useCallback(() => {
    isPressedRef.current = false;
    clearTimers();
    audioPlayer.stopProceduralBreath(90);
    audioPlayer.stopAllChimesAndBell();

    phaseRef.current = 'ready';
    setInteractivePhase('ready');
    setSecondsLeft(0);
    setCycleCount(0);
    setHasCompletedCycle(false);
    setReleasedEarlyNotice(false);

    cancelAnimation(liquidLevel);
    cancelAnimation(glowOpacity);
    liquidLevel.set(withTiming(0.0, { duration: 320 }));
    glowOpacity.set(withTiming(0.35, { duration: 320 }));
  }, [clearTimers, glowOpacity, liquidLevel]);

  // Stop timers and procedural breath audio cleanly when unmounting
  useEffect(() => {
    return () => {
      isPressedRef.current = false;
      clearTimers();
      audioPlayer.stopProceduralBreath(60);
    };
  }, [clearTimers]);

  return {
    interactivePhase,
    secondsLeft,
    cycleCount,
    hasCompletedCycle,
    releasedEarlyNotice,
    liquidLevel,
    glowOpacity,
    isInteractiveActive: interactivePhase !== 'ready',
    handleHoldStart,
    handleHoldEnd,
    resetInteractive,
  };
}
