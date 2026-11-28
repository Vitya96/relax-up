import { useState, useEffect, useRef, useCallback } from 'react';
import {
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { BreathingPattern, BreathPhase, PhaseConfig, SessionDuration } from '../types/breathing';
import { DEFAULT_PATTERN } from '../constants/patterns';

interface UseBreathingEngineProps {
  initialPattern?: BreathingPattern;
  onPhaseChange?: (phase: BreathPhase, duration: number) => void;
  onSessionComplete?: () => void;
}

export function useBreathingEngine({
  initialPattern = DEFAULT_PATTERN,
  onPhaseChange,
  onSessionComplete,
}: UseBreathingEngineProps = {}) {
  const [pattern, setPattern] = useState<BreathingPattern>(initialPattern);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState<number>(0);
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState<number>(
    initialPattern.phases[0]?.duration ?? 4
  );
  const [cycleCount, setCycleCount] = useState<number>(0);
  const [totalElapsedSeconds, setTotalElapsedSeconds] = useState<number>(0);
  const [targetDuration, setTargetDuration] = useState<SessionDuration>(300); // 5 min default
  const [isSessionComplete, setIsSessionComplete] = useState<boolean>(false);

  // Reanimated Shared Values for 60fps UI Thread Animation
  const breathScale = useSharedValue(1.0);
  const phaseProgress = useSharedValue(0.0);
  const glowOpacity = useSharedValue(0.35);

  const activePhases = pattern.phases;
  const currentPhaseConfig: PhaseConfig =
    activePhases[currentPhaseIndex] || activePhases[0];

  const phaseTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Start animation for a specific phase
  const triggerPhaseAnimation = useCallback(
    (phaseConfig: PhaseConfig) => {
      const durationMs = phaseConfig.duration * 1000;

      // Animate circular progress ring from 0 to 1 over phase duration
      phaseProgress.value = 0;
      phaseProgress.value = withTiming(1, {
        duration: durationMs,
        easing: Easing.linear,
      });

      if (phaseConfig.phase === 'inhale') {
        // Expand smoothly
        breathScale.value = withTiming(1.5, {
          duration: durationMs,
          easing: Easing.inOut(Easing.quad),
        });
        glowOpacity.value = withTiming(0.85, {
          duration: durationMs,
          easing: Easing.inOut(Easing.quad),
        });
      } else if (phaseConfig.phase === 'holdIn') {
        // Gentle micro-pulse while holding full lungs
        breathScale.value = withRepeat(
          withSequence(
            withTiming(1.54, { duration: durationMs / 2, easing: Easing.inOut(Easing.sin) }),
            withTiming(1.48, { duration: durationMs / 2, easing: Easing.inOut(Easing.sin) })
          ),
          1,
          true
        );
        glowOpacity.value = withTiming(0.7, { duration: durationMs });
      } else if (phaseConfig.phase === 'exhale') {
        // Contract smoothly back to resting size
        breathScale.value = withTiming(1.0, {
          duration: durationMs,
          easing: Easing.inOut(Easing.quad),
        });
        glowOpacity.value = withTiming(0.35, {
          duration: durationMs,
          easing: Easing.inOut(Easing.quad),
        });
      } else if (phaseConfig.phase === 'holdOut') {
        // Micro-pulse while empty
        breathScale.value = withRepeat(
          withSequence(
            withTiming(0.96, { duration: durationMs / 2, easing: Easing.inOut(Easing.sin) }),
            withTiming(1.0, { duration: durationMs / 2, easing: Easing.inOut(Easing.sin) })
          ),
          1,
          true
        );
        glowOpacity.value = withTiming(0.25, { duration: durationMs });
      }
    },
    [breathScale, glowOpacity, phaseProgress]
  );

  // Transition to next phase
  const advanceToNextPhase = useCallback(() => {
    setCurrentPhaseIndex((prevIndex) => {
      const nextIndex = (prevIndex + 1) % activePhases.length;
      if (nextIndex === 0) {
        setCycleCount((c) => c + 1);
      }
      const nextPhase = activePhases[nextIndex];
      setPhaseSecondsLeft(nextPhase.duration);
      triggerPhaseAnimation(nextPhase);
      onPhaseChange?.(nextPhase.phase, nextPhase.duration);
      return nextIndex;
    });
  }, [activePhases, onPhaseChange, triggerPhaseAnimation]);

  // Main countdown ticker
  useEffect(() => {
    if (!isActive) {
      if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current);
      return;
    }

    // 1-second interval for countdown & phase shifts
    phaseTimerRef.current = setInterval(() => {
      setPhaseSecondsLeft((prev) => {
        if (prev <= 1) {
          advanceToNextPhase();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Session total timer
    sessionTimerRef.current = setInterval(() => {
      setTotalElapsedSeconds((prev) => {
        const next = prev + 1;
        if (targetDuration !== null && next >= targetDuration) {
          setIsActive(false);
          setIsSessionComplete(true);
          onSessionComplete?.();
        }
        return next;
      });
    }, 1000);

    return () => {
      if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current);
    };
  }, [isActive, targetDuration, advanceToNextPhase, onSessionComplete]);

  // Start or resume session
  const startSession = useCallback(() => {
    setIsSessionComplete(false);
    setIsActive(true);

    const currentPhase = activePhases[currentPhaseIndex];
    triggerPhaseAnimation(currentPhase);
    onPhaseChange?.(currentPhase.phase, currentPhase.duration);
  }, [activePhases, currentPhaseIndex, onPhaseChange, triggerPhaseAnimation]);

  // Pause session
  const pauseSession = useCallback(() => {
    setIsActive(false);
    cancelAnimation(breathScale);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);
  }, [breathScale, glowOpacity, phaseProgress]);

  // Toggle play/pause
  const togglePlayPause = useCallback(() => {
    if (isActive) {
      pauseSession();
    } else {
      startSession();
    }
  }, [isActive, pauseSession, startSession]);

  // Reset session to beginning
  const resetSession = useCallback(() => {
    setIsActive(false);
    cancelAnimation(breathScale);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);

    setCurrentPhaseIndex(0);
    setCycleCount(0);
    setTotalElapsedSeconds(0);
    setIsSessionComplete(false);

    const firstPhase = pattern.phases[0];
    setPhaseSecondsLeft(firstPhase.duration);

    breathScale.value = withTiming(1.0, { duration: 400 });
    phaseProgress.value = withTiming(0, { duration: 300 });
    glowOpacity.value = withTiming(0.35, { duration: 400 });
  }, [breathScale, glowOpacity, pattern.phases, phaseProgress]);

  // Switch breathing pattern
  const selectPattern = useCallback(
    (newPattern: BreathingPattern) => {
      setIsActive(false);
      cancelAnimation(breathScale);
      cancelAnimation(phaseProgress);
      cancelAnimation(glowOpacity);

      setPattern(newPattern);
      setCurrentPhaseIndex(0);
      setPhaseSecondsLeft(newPattern.phases[0].duration);
      setCycleCount(0);
      setTotalElapsedSeconds(0);
      setIsSessionComplete(false);

      breathScale.value = withTiming(1.0, { duration: 400 });
      phaseProgress.value = 0;
      glowOpacity.value = withTiming(0.35, { duration: 400 });
    },
    [breathScale, glowOpacity, phaseProgress]
  );

  return {
    pattern,
    isActive,
    currentPhaseIndex,
    currentPhaseConfig,
    phaseSecondsLeft,
    cycleCount,
    totalElapsedSeconds,
    targetDuration,
    isSessionComplete,
    breathScale,
    phaseProgress,
    glowOpacity,
    startSession,
    pauseSession,
    togglePlayPause,
    resetSession,
    selectPattern,
    setTargetDuration,
    setIsSessionComplete,
  };
}
