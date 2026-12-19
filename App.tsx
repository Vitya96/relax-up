import React, { useState, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Platform,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MicIcon, HapticPulseIcon } from './src/components/AppIcons';

import { DEFAULT_PATTERN } from './src/constants/patterns';
import { BreathingPattern, BreathPhase } from './src/types/breathing';
import { NATURE_THEME } from './src/constants/theme';
import { useBreathingEngine } from './src/hooks/useBreathingEngine';
import {
  useInteractiveHoldEngine,
  isInteractiveEligiblePattern,
} from './src/hooks/useInteractiveHoldEngine';
import { useSoundEngine } from './src/hooks/useSoundEngine';
import { AbstractCanvas } from './src/components/AbstractCanvas';
import {
  BreathingStage,
  BreathingInteractionMode,
} from './src/components/BreathingStage';
import { WimHofStage } from './src/components/WimHofStage';
import { audioPlayer } from './src/utils/audioPlayer';
import { voiceGuide } from './src/utils/voiceGuide';
import { safeHaptic } from './src/utils/haptics';

export default function App() {
  const { width } = useWindowDimensions();
  const isWideLayout = width >= 520;

  const [pattern, setPattern] = useState<BreathingPattern>(DEFAULT_PATTERN);
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(true);
  const [interactionMode, setInteractionMode] =
    useState<BreathingInteractionMode>('auto');

  const {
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
  } = useSoundEngine();

  const toggleHaptics = useCallback(() => {
    const next = !hapticsEnabled;
    setHapticsEnabled(next);
    safeHaptic.setEnabled(next);
    if (next) {
      void safeHaptic.toggle(true);
    }
  }, [hapticsEnabled]);

  const handlePhaseChange = useCallback(
    (phase: BreathPhase, duration: number) => {
      safeHaptic.phaseChange(phase, true);
      playPhaseAudio(phase, duration);
    },
    [playPhaseAudio]
  );

  const handleSessionComplete = useCallback(() => {
    safeHaptic.completed(true);
    audioPlayer.stopActiveBreath();
    audioPlayer.playSoftReleaseChime();
    syncAmbientPlayback(false);
  }, [syncAmbientPlayback]);

  const {
    isActive,
    isIntroSpeaking,
    currentPhaseConfig,
    phaseSecondsLeft,
    cycleCount,
    liquidLevel,
    glowOpacity,
    togglePlayPause,
    resetSession,
    selectPattern,
  } = useBreathingEngine({
    initialPattern: DEFAULT_PATTERN,
    onPhaseChange: handlePhaseChange,
    onSessionComplete: handleSessionComplete,
  });

  const {
    interactivePhase,
    secondsLeft: interactiveSecondsLeft,
    cycleCount: interactiveCycleCount,
    hasCompletedCycle: interactiveHasCompletedCycle,
    releasedEarlyNotice: interactiveReleasedEarly,
    liquidLevel: interactiveLiquidLevel,
    glowOpacity: interactiveGlowOpacity,
    isInteractiveActive,
    handleHoldStart: handleInteractiveHoldStart,
    handleHoldEnd: handleInteractiveHoldEnd,
    resetInteractive,
  } = useInteractiveHoldEngine(pattern);

  useEffect(() => {
    if (pattern.id === 'wim-hof') {
      syncAmbientPlayback(false);
    } else if (
      interactionMode === 'interactive' &&
      isInteractiveEligiblePattern(pattern.id)
    ) {
      syncAmbientPlayback(isInteractiveActive);
    } else {
      syncAmbientPlayback(isActive || isIntroSpeaking);
    }
  }, [
    interactionMode,
    isActive,
    isInteractiveActive,
    isIntroSpeaking,
    pattern.id,
    syncAmbientPlayback,
  ]);

  const handleChangeInteractionMode = useCallback(
    (nextMode: BreathingInteractionMode) => {
      voiceGuide.stop();
      audioPlayer.stopActiveBreath();
      audioPlayer.stopAllChimesAndBell();
      audioPlayer.stopAmbient();
      resetSession();
      resetInteractive();
      setInteractionMode(nextMode);
    },
    [resetInteractive, resetSession]
  );

  const handleResetStandard = useCallback(() => {
    voiceGuide.stop();
    audioPlayer.stopActiveBreath();
    audioPlayer.stopAllChimesAndBell();
    resetSession();
  }, [resetSession]);

  const handleToggleStandardPlay = useCallback(async () => {
    await audioPlayer.unlockAudio();
    togglePlayPause();
  }, [togglePlayPause]);

  const handleSelectTechnique = useCallback(
    (newPattern: BreathingPattern) => {
      voiceGuide.stop();
      audioPlayer.stopActiveBreath();
      audioPlayer.stopAllChimesAndBell();
      audioPlayer.stopAmbient();
      setInteractionMode('auto');
      resetInteractive();
      setPattern(newPattern);
      selectPattern(newPattern);
    },
    [resetInteractive, selectPattern]
  );

  const handleTouchUnlock = useCallback(() => {
    audioPlayer.unlockAudio();
  }, []);

  // Configure Dark Wellness iOS Safari PWA tags on Web
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const upsertMeta = (name: string, content: string) => {
        const existing = document.querySelector(`meta[name="${name}"]`);
        if (existing) {
          existing.setAttribute('content', content);
        } else {
          const meta = document.createElement('meta');
          meta.name = name;
          meta.content = content;
          document.head.appendChild(meta);
        }
      };

      upsertMeta('apple-mobile-web-app-capable', 'yes');
      upsertMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');
      upsertMeta('apple-mobile-web-app-title', 'RelaxUp');
      upsertMeta('mobile-web-app-capable', 'yes');
      upsertMeta('theme-color', '#0E1722');
    }
  }, []);

  return (
    <SafeAreaProvider>
      <View style={styles.root} onTouchStart={handleTouchUnlock}>
        <StatusBar style="light" />

          {/* Ultra-Deep Meditative Obsidian / Sapphire Backdrop */}
          <LinearGradient
            colors={[
              NATURE_THEME.colors.bgObsidian,
              NATURE_THEME.colors.bgIndigo,
              NATURE_THEME.colors.bgMoss,
            ]}
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.85, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Subtle Blurred Radial Aura Orbs */}
          <AbstractCanvas
            accentColor={pattern.theme.accent}
            accentGlow={pattern.theme.accentGlow}
            isActive={
              isActive ||
              isIntroSpeaking ||
              isInteractiveActive ||
              pattern.id === 'wim-hof'
            }
          />

          <SafeAreaView style={styles.safeArea}>
            {/* Top Bar: Centered Max-Width on Desktop, Edge-Safe on Mobile */}
            <View style={styles.topHeader}>
              <View>
                <Text style={styles.brandTitle}>RELAXUP</Text>
                <Text style={styles.brandSubtitle}>УСВІДОМЛЕНЕ ДИХАННЯ</Text>
              </View>

              <View style={styles.topControlsGroup}>
                {/* Natural Ukrainian Voice Guidance Toggle Badge */}
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={toggleVoice}
                  style={[
                    styles.topBadge,
                    voiceEnabled && styles.topBadgeActive,
                  ]}
                  accessibilityLabel={
                    voiceEnabled
                      ? 'Вимкнути голосовий супровід'
                      : 'Увімкнути голосовий супровід'
                  }
                >
                  <MicIcon
                    size={14}
                    strokeWidth={2}
                    enabled={voiceEnabled}
                    color={
                      voiceEnabled
                        ? NATURE_THEME.colors.auroraMint
                        : NATURE_THEME.colors.textMuted
                    }
                  />
                  <Text
                    style={[
                      styles.topBadgeText,
                      voiceEnabled && { color: NATURE_THEME.colors.textPrimary },
                    ]}
                  >
                    {isWideLayout ? 'Голосовий супровід: ' : 'Голос: '}
                    <Text
                      style={{
                        color: voiceEnabled
                          ? NATURE_THEME.colors.auroraMint
                          : NATURE_THEME.colors.textMuted,
                        fontWeight: '700',
                      }}
                    >
                      {voiceEnabled ? 'УВІМКНЕНО' : 'ВИМКНЕНО'}
                    </Text>
                  </Text>
                </TouchableOpacity>

                {/* Haptic Pulse Toggle Pill Badge */}
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={toggleHaptics}
                  style={[
                    styles.topBadge,
                    hapticsEnabled && styles.hapticPillActive,
                    hapticsEnabled && Platform.OS === 'web'
                      ? ({
                          boxShadow: '0 0 18px rgba(136, 192, 208, 0.32)',
                        } as any)
                      : null,
                  ]}
                  accessibilityLabel={
                    hapticsEnabled ? 'Вимкнути вібровідгук' : 'Увімкнути вібровідгук'
                  }
                >
                  <HapticPulseIcon
                    size={16}
                    strokeWidth={2}
                    enabled={hapticsEnabled}
                    color={
                      hapticsEnabled
                        ? NATURE_THEME.colors.auroraMint
                        : NATURE_THEME.colors.textMuted
                    }
                  />
                  <Text
                    style={[
                      styles.topBadgeText,
                      hapticsEnabled && { color: NATURE_THEME.colors.textPrimary },
                    ]}
                  >
                    {'Вібро: '}
                    <Text
                      style={{
                        color: hapticsEnabled
                          ? NATURE_THEME.colors.auroraMint
                          : NATURE_THEME.colors.textMuted,
                        fontWeight: '700',
                      }}
                    >
                      {hapticsEnabled ? 'УВІМК' : 'ВИМК'}
                    </Text>
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Interactive Breathing Stage */}
            {pattern.id === 'wim-hof' ? (
              <WimHofStage
                currentPattern={pattern}
                onSelectPattern={handleSelectTechnique}
                ambientVolume={ambientVolume}
                soundEnabled={soundEnabled}
                onChangeAmbientVolume={updateAmbientVolume}
                onToggleSound={toggleSound}
              />
            ) : (
              <BreathingStage
                pattern={pattern}
                onSelectPattern={handleSelectTechnique}
                isActive={isActive}
                isIntroSpeaking={isIntroSpeaking}
                onTogglePlayPause={handleToggleStandardPlay}
                onReset={handleResetStandard}
                currentPhaseConfig={currentPhaseConfig}
                phaseSecondsLeft={phaseSecondsLeft}
                cycleCount={cycleCount}
                liquidLevel={liquidLevel}
                glowOpacity={glowOpacity}
                ambientEnabled={ambientEnabled}
                onToggleAmbient={toggleAmbient}
                ambientVolume={ambientVolume}
                soundEnabled={soundEnabled}
                onChangeAmbientVolume={updateAmbientVolume}
                onToggleSound={toggleSound}
                interactionMode={interactionMode}
                onChangeInteractionMode={handleChangeInteractionMode}
                interactivePhase={interactivePhase}
                interactiveSecondsLeft={interactiveSecondsLeft}
                interactiveCycleCount={interactiveCycleCount}
                interactiveHasCompletedCycle={interactiveHasCompletedCycle}
                interactiveReleasedEarly={interactiveReleasedEarly}
                interactiveLiquidLevel={interactiveLiquidLevel}
                interactiveGlowOpacity={interactiveGlowOpacity}
                onInteractiveHoldStart={handleInteractiveHoldStart}
                onInteractiveHoldEnd={handleInteractiveHoldEnd}
                onInteractiveReset={resetInteractive}
              />
            )}
          </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: NATURE_THEME.colors.bgObsidian,
    ...(Platform.OS === 'web' ? { height: '100dvh' as any } : {}),
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: Platform.OS === 'ios' ? 4 : 6,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 2,
    zIndex: 10,
  },
  brandTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
    letterSpacing: 3.4,
  },
  brandSubtitle: {
    fontSize: 8,
    fontWeight: '600',
    color: NATURE_THEME.colors.champagneGold,
    letterSpacing: 1.8,
    marginTop: 1,
    opacity: 0.78,
  },
  topControlsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    flexShrink: 1,
    gap: 6,
  },
  topBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
  },
  topBadgeActive: {
    borderColor: 'rgba(136, 192, 208, 0.35)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  topBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
    letterSpacing: 0.2,
  },
  hapticPillActive: {
    borderColor: 'rgba(136, 192, 208, 0.42)',
    backgroundColor: 'rgba(136, 192, 208, 0.14)',
  },
});
