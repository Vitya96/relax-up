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
import { audioPlayer, AMBIENT_VOICE_DUCK_VOLUME } from '../utils/audioPlayer';
import { voiceGuide, VOICE_VOLUME } from '../utils/voiceGuide';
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

export function isSpeakingPhase(phase: WimHofPhase): boolean {
  return (
    phase === 'introSpeaking' ||
    phase === 'retentionIntroSpeaking' ||
    phase === 'recoveryIntroSpeaking' ||
    phase === 'outroSpeaking'
  );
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
  const enterRecoveryWithVoiceIntroRef = useRef<() => Promise<void>>(async () => {});

  // Step 4: Completion Voice Cue -> Show SessionResultModal or advance after onended
  const enterOutroAndComplete = useCallback(async () => {
    clearAllTimers();
    audioPlayer.stopActiveBreath();
    audioPlayer.stopAllChimesAndBell();
    safeHaptic.completed(true);

    breathScale.set(
      withTiming(1.0, {
        duration: 1200,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      })
    );
    liquidLevel.set(
      withTiming(0.0, {
        duration: 1200,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      })
    );
    glowOpacity.set(withTiming(0.35, { duration: 1200 }));

    const isFinalRound = currentRoundRef.current >= totalRoundsRef.current;

    // Enter OUTRO_SPEAKING state & await completion or next-round audio.onended
    phaseRef.current = 'outroSpeaking';
    setPhase('outroSpeaking');
    audioPlayer.duckForVoice(true, 120);

    const cueResult = await voiceGuide.playSequentialCue(
      isFinalRound ? 'finish' : 'nextRound',
      undefined,
      120
    );
    if (cueResult.cancelled || phaseRef.current !== 'outroSpeaking') {
      return;
    }

    if (isFinalRound) {
      audioPlayer.stopAmbient();
      audioPlayer.playSoftReleaseChime();
      phaseRef.current = 'sessionComplete';
      setPhase('sessionComplete');
      isPlayingRef.current = false;
      setIsPlaying(false);
    } else {
      advanceToNextRoundRef.current();
    }
  }, [breathScale, clearAllTimers, glowOpacity, liquidLevel]);

  // Active 15s Recovery Phase (runs strictly AFTER recovery voice cue completes)
  const startRecoveryPhase = useCallback(() => {
    clearAllTimers();
    setRetentionMilestoneText(null);

    phaseRef.current = 'recovery';
    setPhase('recovery');
    isPlayingRef.current = true;
    setIsPlaying(true);
    setRecoverySecondsLeft(RECOVERY_DURATION_S);

    safeHaptic.phaseChange('inhale', true);

    // Clear bell.mp3 chime + restore ambient.mp3 to 25%
    audioPlayer.startRecoveryPhase();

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
    // Fill vessel to 100% golden glow
    liquidLevel.set(
      withTiming(1.0, {
        duration: 1400,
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
          void enterOutroAndComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [
    breathScale,
    clearAllTimers,
    enterOutroAndComplete,
    glowOpacity,
    liquidLevel,
    phaseProgress,
    starlightRotation,
  ]);

  // Step 3: Retention Finish (or early skip) -> Cancel cues/chimes -> Duck ambient 5% -> Play 03_recovery.mp3 onended -> Start 15s Hold
  const enterRecoveryWithVoiceIntro = useCallback(async () => {
    if (phaseRef.current !== 'retention') {
      return;
    }
    clearAllTimers();
    voiceGuide.stop();
    audioPlayer.stopActiveBreath();
    audioPlayer.stopAllChimesAndBell();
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

    phaseRef.current = 'recoveryIntroSpeaking';
    setPhase('recoveryIntroSpeaking');
    isPlayingRef.current = true;
    setIsPlaying(true);

    // Immediately duck ambient to 5% over 120ms and play 03_recovery.mp3 in isolation
    audioPlayer.duckForVoice(true, 120);
    const cueResult = await voiceGuide.playSequentialCue('recovery', undefined, 120);
    if (cueResult.cancelled || phaseRef.current !== 'recoveryIntroSpeaking') {
      return;
    }

    startRecoveryPhase();
  }, [clearAllTimers, startRecoveryPhase]);

  useEffect(() => {
    enterRecoveryWithVoiceIntroRef.current = enterRecoveryWithVoiceIntro;
  }, [enterRecoveryWithVoiceIntro]);

  // "Вдихнути зараз" early retention skip action
  const handleSkipRetention = useCallback(() => {
    if (phaseRef.current !== 'retention') return;
    safeHaptic.selection(true);
    audioPlayer.stopAllChimesAndBell();
    audioPlayer.duckForVoice(true, 120);
    void enterRecoveryWithVoiceIntro();
  }, [enterRecoveryWithVoiceIntro]);

  // Active Retention Phase (runs strictly AFTER retention voice intro finishes)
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

    // Play bell.mp3 & lower background ambient sound to 20%
    audioPlayer.startRetentionHold();

    cancelAnimation(breathScale);
    cancelAnimation(liquidLevel);
    cancelAnimation(phaseProgress);
    cancelAnimation(glowOpacity);
    cancelAnimation(starlightRotation);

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
          void enterRecoveryWithVoiceIntroRef.current();
          return;
        }

        audioPlayer.playRetentionTick();

        if (targetSec > 10 && remaining === 4 && voiceGuide.isEnabled()) {
          voiceGuide.playOverlayCue('preRecovery', undefined, VOICE_VOLUME);
        }

        if (elapsed % 30 === 0) {
          audioPlayer.playMilestoneChime();
          setRetentionMilestoneText(formatMilestoneMessage(remaining, true));
          if (milestoneClearTimerRef.current) clearTimeout(milestoneClearTimerRef.current);
          milestoneClearTimerRef.current = setTimeout(() => {
            setRetentionMilestoneText(null);
          }, 4000);
        }
      } else {
        if (elapsed >= MAX_FREE_RETENTION_SECONDS) {
          void enterRecoveryWithVoiceIntroRef.current();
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
  ]);

  // Step 2: 30th Exhale Completes -> Duck ambient to 5% (150ms) -> Play 02_retention.mp3 onended -> Start Hold & 25% Retention Ambient
  const enterRetentionWithVoiceIntro = useCallback(async () => {
    clearAllTimers();
    voiceGuide.stop();
    audioPlayer.stopActiveBreath();
    audioPlayer.stopAllChimesAndBell();

    phaseRef.current = 'retentionIntroSpeaking';
    setPhase('retentionIntroSpeaking');
    isPlayingRef.current = true;
    setIsPlaying(true);

    cancelAnimation(liquidLevel);
    liquidLevel.set(withTiming(0.0, { duration: 300 }));
    glowOpacity.set(withTiming(0.42, { duration: 300 }));

    audioPlayer.duckForVoice(true, 150);
    const cueResult = await voiceGuide.playSequentialCue('retention', undefined, 150);
    if (cueResult.cancelled || phaseRef.current !== 'retentionIntroSpeaking') {
      return;
    }

    startRetentionPhase();
  }, [clearAllTimers, glowOpacity, liquidLevel, startRetentionPhase]);

  // 3. Active Hyperventilation breath loop (1 to 30 breaths)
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

        audioPlayer.playInhale(INHALE_DURATION_MS / 1000);
        safeHaptic.phaseChange('inhale', true);

        if (count === 20 && voiceGuide.isEnabled()) {
          voiceGuide.playOverlayCue('tenLeft', undefined, VOICE_VOLUME);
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
            // Strictly wait for Retention Start voice instruction before starting timer
            void enterRetentionWithVoiceIntro();
          } else {
            runBreathStepRef.current(count + 1, 'inhale');
          }
        }, EXHALE_DURATION_MS);
      }
    },
    [
      breathScale,
      counterScale,
      enterRetentionWithVoiceIntro,
      glowOpacity,
      liquidLevel,
      phaseProgress,
    ]
  );

  useEffect(() => {
    runBreathStepRef.current = runBreathStep;
  }, [runBreathStep]);

  // Start Active Breathing Phase directly (after intro finishes or on resume)
  const startHyperventilation = useCallback(
    (initialCount: number = 1, initialSubPhase: 'inhale' | 'exhale' = 'inhale') => {
      clearAllTimers();
      setRetentionMilestoneText(null);

      audioPlayer.startAmbient();
      if (!voiceGuide.isVoiceSpeaking) {
        audioPlayer.duckForVoice(false);
      }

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

  // Step 1: Exercise Start (Play tapped) -> Voice Intro FIRST -> Then start 1 / 30
  const startRoundWithVoiceIntro = useCallback(async () => {
    clearAllTimers();
    setRetentionMilestoneText(null);

    phaseRef.current = 'introSpeaking';
    setPhase('introSpeaking');
    isPlayingRef.current = true;
    setIsPlaying(true);
    breathCountRef.current = 1;
    setBreathCount(1);
    breathSubPhaseRef.current = 'inhale';
    setBreathSubPhase('inhale');

    cancelAnimation(liquidLevel);
    liquidLevel.set(withTiming(0.0, { duration: 250 }));
    glowOpacity.set(withTiming(0.45, { duration: 300 }));

    // Start ambient quietly at 10% while start voice cue speaks
    if (voiceGuide.isEnabled()) {
      audioPlayer.startAmbient(AMBIENT_VOICE_DUCK_VOLUME);
    } else {
      audioPlayer.startAmbient();
    }

    const cueResult = await voiceGuide.playSequentialCue('start', undefined, 120);
    if (cueResult.cancelled || phaseRef.current !== 'introSpeaking') {
      return;
    }

    if (voiceGuide.isEnabled()) {
      voiceGuide.playOverlayCue('rhythm', undefined, VOICE_VOLUME);
    }
    startHyperventilation(1, 'inhale');
  }, [clearAllTimers, glowOpacity, liquidLevel, startHyperventilation]);

  // Advance to next round immediately after 05_next_round.mp3 completes
  const advanceToNextRound = useCallback(() => {
    clearAllTimers();
    safeHaptic.selection(true);

    const nextRound = currentRoundRef.current + 1;
    currentRoundRef.current = nextRound;
    setCurrentRound(nextRound);

    startHyperventilation(1, 'inhale');
  }, [clearAllTimers, startHyperventilation]);

  // Restart current round directly at Breath 1 / 30 (aborts active retention/phase cleanly)
  const restartCurrentRound = useCallback(async () => {
    clearAllTimers();
    voiceGuide.stop();
    audioPlayer.stopActiveBreath();
    audioPlayer.stopAllChimesAndBell();
    safeHaptic.selection(true);
    await audioPlayer.unlockAudio();

    setRetentionMilestoneText(null);
    retentionElapsedRef.current = 0;
    setRetentionElapsedSeconds(0);
    const currentTarget = activeTargetRef.current;
    setRetentionSecondsLeft(currentTarget > 0 ? currentTarget : 0);
    setRecoverySecondsLeft(RECOVERY_DURATION_S);

    startHyperventilation(1, 'inhale');
  }, [clearAllTimers, startHyperventilation]);

  useEffect(() => {
    advanceToNextRoundRef.current = advanceToNextRound;
  }, [advanceToNextRound]);

  // Reset entire session
  const resetSession = useCallback(() => {
    clearAllTimers();
    voiceGuide.stop();
    audioPlayer.stopActiveBreath();
    audioPlayer.stopAllChimesAndBell();
    audioPlayer.stopAmbient();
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

    // Pre-load & unlock HTML5 Audio elements + Web Audio + SpeechSynthesis on initial Play tap
    await audioPlayer.unlockAudio();

    if (phaseRef.current === 'idle') {
      void startRoundWithVoiceIntro();
    } else if (isSpeakingPhase(phaseRef.current)) {
      // Allow pausing/cancelling smoothly if user taps Master button while voice instruction plays
      const current = phaseRef.current;
      clearAllTimers();
      voiceGuide.stop();
      audioPlayer.stopActiveBreath();

      if (current === 'introSpeaking') {
        audioPlayer.stopAmbient();
        isPlayingRef.current = false;
        setIsPlaying(false);
        phaseRef.current = 'idle';
        setPhase('idle');
      } else if (current === 'retentionIntroSpeaking') {
        startRetentionPhase();
      } else if (current === 'recoveryIntroSpeaking') {
        startRecoveryPhase();
      } else if (current === 'outroSpeaking') {
        if (currentRoundRef.current >= totalRoundsRef.current) {
          audioPlayer.stopAmbient();
          phaseRef.current = 'sessionComplete';
          setPhase('sessionComplete');
          isPlayingRef.current = false;
          setIsPlaying(false);
        } else {
          advanceToNextRound();
        }
      }
    } else if (phaseRef.current === 'hyperventilation') {
      if (isPlayingRef.current) {
        clearAllTimers();
        audioPlayer.stopActiveBreath();
        audioPlayer.stopAmbient();
        voiceGuide.stop();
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
      handleSkipRetention();
    } else if (phaseRef.current === 'recovery') {
      void enterOutroAndComplete();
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
    enterOutroAndComplete,
    glowOpacity,
    handleSkipRetention,
    liquidLevel,
    phaseProgress,
    resetSession,
    startHyperventilation,
    startRecoveryPhase,
    startRetentionPhase,
    startRoundWithVoiceIntro,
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
    voiceGuide.stop();
    audioPlayer.stopActiveBreath();
    if (phaseRef.current === 'retentionIntroSpeaking') {
      startRetentionPhase();
    } else {
      void enterRetentionWithVoiceIntro();
    }
  }, [enterRetentionWithVoiceIntro, startRetentionPhase]);

  useEffect(() => {
    return () => {
      clearAllTimers();
      audioPlayer.stopActiveBreath();
      audioPlayer.stopAmbient();
      voiceGuide.stop();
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
    handleSkipRetention,
    stopRetention: handleSkipRetention,
    restartCurrentRound,
    skipToRetention,
    advanceToNextRound,
    togglePlayPause,
    resetSession,
  };
}
