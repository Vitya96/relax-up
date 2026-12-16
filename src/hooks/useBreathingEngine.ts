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
import { audioPlayer } from '../utils/audioPlayer';
import { voiceGuide, getCalmIntroCueId } from '../utils/voiceGuide';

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
  const [isIntroSpeaking, setIsIntroSpeaking] = useState<boolean>(false);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState<number>(0);
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState<number>(
    initialPattern.phases[0]?.duration ?? 4
  );
  const [cycleCount, setCycleCount] = useState<number>(0);
  const [totalElapsedSeconds, setTotalElapsedSeconds] = useState<number>(0);
  const [targetDuration, setTargetDuration] = useState<SessionDuration>(300); // 5 min default
  const [isSessionComplete, setIsSessionComplete] = useState<boolean>(false);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);

  // Reanimated Shared Values for 60fps UI Thread Animation
  const breathScale = useSharedValue(1.0);
  const liquidLevel = useSharedValue(0.0);
  const phaseProgress = useSharedValue(0.0);
  const glowOpacity = useSharedValue(0.35);
  const textOpacity = useSharedValue(1.0);

  const activePhases = pattern.phases;
  const currentPhaseConfig: PhaseConfig =
    activePhases[currentPhaseIndex] || activePhases[0];

  const phaseTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transitionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isIntroSpeakingRef = useRef<boolean>(false);
  const hasPlayedIntroRef = useRef<boolean>(false);
  const introTokenRef = useRef<number>(0);

  // Soft text crossfade animation (~250ms)
  const triggerTextCrossfade = useCallback(() => {
    textOpacity.set(
      withSequence(
        withTiming(0.15, { duration: 110, easing: Easing.out(Easing.quad) }),
        withTiming(1.0, { duration: 160, easing: Easing.in(Easing.quad) })
      )
    );
  }, [textOpacity]);

  // Start continuous, physics-based animation for a phase
  const triggerPhaseAnimation = useCallback(
    (phaseConfig: PhaseConfig) => {
      const durationMs = phaseConfig.duration * 1000;
      cancelAnimation(breathScale);
      cancelAnimation(liquidLevel);
      cancelAnimation(phaseProgress);
      cancelAnimation(glowOpacity);

      triggerTextCrossfade();

      if (phaseConfig.phase === 'inhale') {
        phaseProgress.set(0.0);
        phaseProgress.set(
          withTiming(1.0, {
            duration: durationMs,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );

        liquidLevel.set(0.0);
        liquidLevel.set(
          withTiming(1.0, {
            duration: durationMs,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );

        breathScale.set(
          withTiming(1.6, {
            duration: durationMs,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );

        glowOpacity.set(
          withTiming(0.85, {
            duration: durationMs,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );
      } else if (phaseConfig.phase === 'holdIn') {
        phaseProgress.set(0.0);
        phaseProgress.set(
          withTiming(1.0, {
            duration: durationMs,
            easing: Easing.linear,
          })
        );

        liquidLevel.set(1.0);
        breathScale.set(1.6);
        breathScale.set(
          withRepeat(
            withSequence(
              withTiming(1.62, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
              withTiming(1.58, { duration: 1000, easing: Easing.inOut(Easing.sin) })
            ),
            -1,
            true
          )
        );

        glowOpacity.set(0.75);
      } else if (phaseConfig.phase === 'exhale') {
        phaseProgress.set(1.0);
        phaseProgress.set(
          withTiming(0.0, {
            duration: durationMs,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );

        liquidLevel.set(1.0);
        liquidLevel.set(
          withTiming(0.0, {
            duration: durationMs,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );

        breathScale.set(
          withTiming(1.0, {
            duration: durationMs,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );

        glowOpacity.set(
          withTiming(0.35, {
            duration: durationMs,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          })
        );
      } else if (phaseConfig.phase === 'holdOut') {
        phaseProgress.set(0.0);
        phaseProgress.set(
          withTiming(1.0, {
            duration: durationMs,
            easing: Easing.linear,
          })
        );

        liquidLevel.set(0.0);
        breathScale.set(1.0);
        breathScale.set(
          withRepeat(
            withSequence(
              withTiming(1.02, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
              withTiming(0.98, { duration: 1000, easing: Easing.inOut(Easing.sin) })
            ),
            -1,
            true
          )
        );

        glowOpacity.set(0.3);
      }
    },
    [breathScale, glowOpacity, liquidLevel, phaseProgress, triggerTextCrossfade]
  );

  // Transition to next phase with organic micro-pause (~180ms)
  const advanceToNextPhase = useCallback(() => {
    setIsTransitioning(true);

    transitionTimeoutRef.current = setTimeout(() => {
      setIsTransitioning(false);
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
    }, 180);
  }, [activePhases, onPhaseChange, triggerPhaseAnimation]);

  // Main countdown ticker
  useEffect(() => {
    if (!isActive) {
      if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current);
      if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
      return;
    }

    phaseTimerRef.current = setInterval(() => {
      setPhaseSecondsLeft((prev) => {
        if (prev <= 1) {
          advanceToNextPhase();
          return 0;
        }
        triggerTextCrossfade();
        return prev - 1;
      });
    }, 1000);

    sessionTimerRef.current = setInterval(() => {
      setTotalElapsedSeconds((prev) => {
        const next = prev + 1;
        if (targetDuration !== null && next >= targetDuration) {
          hasPlayedIntroRef.current = false;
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
      if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
    };
  }, [isActive, targetDuration, advanceToNextPhase, onSessionComplete, triggerTextCrossfade]);

  // Cleanup pending intro speech on unmount
  useEffect(() => {
    const tokenRef = introTokenRef;
    return () => {
      tokenRef.current += 1;
      isIntroSpeakingRef.current = false;
    };
  }, []);

  // Start or resume session — strictly plays human MP3 intro onended before starting breathing loop
  const startSession = useCallback(async () => {
    if (activePhases.length === 0 || isIntroSpeakingRef.current) return;

    await audioPlayer.unlockAudio();

    if (!hasPlayedIntroRef.current && voiceGuide.isEnabled()) {
      const introCueId = getCalmIntroCueId(pattern.id);
      const token = ++introTokenRef.current;

      isIntroSpeakingRef.current = true;
      setIsIntroSpeaking(true);
      setIsSessionComplete(false);
      setIsActive(false);

      cancelAnimation(breathScale);
      cancelAnimation(liquidLevel);
      cancelAnimation(phaseProgress);
      cancelAnimation(glowOpacity);
      liquidLevel.set(withTiming(0.0, { duration: 250 }));
      glowOpacity.set(withTiming(0.45, { duration: 300 }));

      audioPlayer.duckForVoice(true, 120);
      const cueResult = await voiceGuide.playSequentialCue(
        introCueId,
        undefined,
        120
      );
      if (
        cueResult.cancelled ||
        token !== introTokenRef.current ||
        !isIntroSpeakingRef.current
      ) {
        return;
      }

      hasPlayedIntroRef.current = true;
      isIntroSpeakingRef.current = false;
      setIsIntroSpeaking(false);
    }

    setIsSessionComplete(false);
    setIsActive(true);

    const currentPhase = activePhases[currentPhaseIndex] || activePhases[0];
    triggerPhaseAnimation(currentPhase);
    onPhaseChange?.(currentPhase.phase, currentPhase.duration);
  }, [
    activePhases,
    breathScale,
    currentPhaseIndex,
    glowOpacity,
    liquidLevel,
    onPhaseChange,
    pattern.id,
    phaseProgress,
    triggerPhaseAnimation,
  ]);

  // Pause session (immediately stops intro speaking or active timers/audio cleanly)
  const pauseSession = useCallback(() => {
    introTokenRef.current += 1;
    if (isIntroSpeakingRef.current) {
      isIntroSpeakingRef.current = false;
      setIsIntroSpeaking(false);
      voiceGuide.stop();
    }
    setIsActive(false);
    audioPlayer.stopActiveBreath();
    cancelAnimation(breathScale);
    cancelAnimation(liquidLevel);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);
  }, [breathScale, glowOpacity, liquidLevel, phaseProgress]);

  // Toggle play/pause
  const togglePlayPause = useCallback(() => {
    if (isActive || isIntroSpeakingRef.current) {
      pauseSession();
    } else {
      void startSession();
    }
  }, [isActive, pauseSession, startSession]);

  // Reset session to beginning
  const resetSession = useCallback(() => {
    introTokenRef.current += 1;
    isIntroSpeakingRef.current = false;
    hasPlayedIntroRef.current = false;
    setIsIntroSpeaking(false);
    setIsActive(false);
    voiceGuide.stop();
    audioPlayer.stopActiveBreath();
    cancelAnimation(breathScale);
    cancelAnimation(liquidLevel);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);

    setCurrentPhaseIndex(0);
    setCycleCount(0);
    setTotalElapsedSeconds(0);
    setIsSessionComplete(false);
    setIsTransitioning(false);

    const firstPhase = pattern.phases[0];
    setPhaseSecondsLeft(firstPhase?.duration ?? 4);

    breathScale.set(withTiming(1.0, { duration: 400 }));
    liquidLevel.set(withTiming(0.0, { duration: 350 }));
    phaseProgress.set(withTiming(0.0, { duration: 300 }));
    glowOpacity.set(withTiming(0.35, { duration: 400 }));
    textOpacity.set(withTiming(1.0, { duration: 300 }));
  }, [breathScale, glowOpacity, liquidLevel, pattern.phases, phaseProgress, textOpacity]);

  // Switch breathing pattern cleanly to idle Play state
  const selectPattern = useCallback(
    (newPattern: BreathingPattern) => {
      introTokenRef.current += 1;
      isIntroSpeakingRef.current = false;
      hasPlayedIntroRef.current = false;
      setIsIntroSpeaking(false);
      setIsActive(false);
      voiceGuide.stop();
      audioPlayer.stopActiveBreath();
      cancelAnimation(breathScale);
      cancelAnimation(liquidLevel);
      cancelAnimation(phaseProgress);
      cancelAnimation(glowOpacity);

      setPattern(newPattern);
      setCurrentPhaseIndex(0);
      setPhaseSecondsLeft(newPattern.phases[0]?.duration ?? 4);
      setCycleCount(0);
      setTotalElapsedSeconds(0);
      setIsSessionComplete(false);
      setIsTransitioning(false);

      breathScale.set(withTiming(1.0, { duration: 400 }));
      liquidLevel.set(withTiming(0.0, { duration: 350 }));
      phaseProgress.set(0.0);
      glowOpacity.set(withTiming(0.35, { duration: 400 }));
      textOpacity.set(withTiming(1.0, { duration: 300 }));
    },
    [breathScale, glowOpacity, liquidLevel, phaseProgress, textOpacity]
  );

  return {
    pattern,
    isActive,
    isIntroSpeaking,
    currentPhaseIndex,
    currentPhaseConfig,
    phaseSecondsLeft,
    cycleCount,
    totalElapsedSeconds,
    targetDuration,
    isSessionComplete,
    isTransitioning,
    breathScale,
    liquidLevel,
    phaseProgress,
    glowOpacity,
    textOpacity,
    startSession,
    pauseSession,
    togglePlayPause,
    resetSession,
    selectPattern,
    setTargetDuration,
    setIsSessionComplete,
  };
}
