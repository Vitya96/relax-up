import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Platform,
  TouchableWithoutFeedback,
  TouchableOpacity,
  ImageBackground,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { DEFAULT_PATTERN } from './src/constants/patterns';
import { BreathingPattern, BreathPhase } from './src/types/breathing';
import { NATURE_THEME } from './src/constants/theme';
import { useBreathingEngine } from './src/hooks/useBreathingEngine';
import { useSoundEngine } from './src/hooks/useSoundEngine';
import { AbstractCanvas } from './src/components/AbstractCanvas';
import { BreathingStage } from './src/components/BreathingStage';
import { WimHofStage } from './src/components/WimHofStage';
import { proceduralAudio } from './src/utils/proceduralAudio';
import { voiceCues } from './src/utils/voiceCues';
import { safeHaptic } from './src/utils/haptics';

export default function App() {
  const [pattern, setPattern] = useState<BreathingPattern>(DEFAULT_PATTERN);
  const patternRef = useRef<BreathingPattern>(DEFAULT_PATTERN);

  useEffect(() => {
    patternRef.current = pattern;
  }, [pattern]);

  const hasSpokenStandardIntroRef = useRef<boolean>(false);

  // Sound & Voice Engine
  const {
    ambientEnabled,
    voiceEnabled,
    toggleAmbient,
    toggleVoice,
    playPhaseAudio,
    syncAmbientPlayback,
  } = useSoundEngine();

  // Phase change callback for standard techniques: haptics, organic breath sound, & 1st cycle voice intro
  const handlePhaseChange = useCallback(
    (phase: BreathPhase, duration: number) => {
      safeHaptic.phaseChange(phase, true);
      playPhaseAudio(phase, duration);

      if (phase === 'inhale' && !hasSpokenStandardIntroRef.current) {
        hasSpokenStandardIntroRef.current = true;
        const hasHold = patternRef.current.phases.some(
          (p) => p.phase === 'holdIn' || p.phase === 'holdOut'
        );
        voiceCues.speakStandardCycleIntro(hasHold);
      }
    },
    [playPhaseAudio]
  );

  // Session completion callback
  const handleSessionComplete = useCallback(() => {
    safeHaptic.completed(true);
    syncAmbientPlayback(false);
    voiceCues.stop();
  }, [syncAmbientPlayback]);

  // Breathing Engine (for standard patterns: Box, 4-7-8, 4-6)
  const {
    isActive,
    currentPhaseConfig,
    phaseSecondsLeft,
    cycleCount,
    breathScale,
    phaseProgress,
    glowOpacity,
    textOpacity,
    togglePlayPause,
    resetSession,
    selectPattern,
  } = useBreathingEngine({
    initialPattern: DEFAULT_PATTERN,
    onPhaseChange: handlePhaseChange,
    onSessionComplete: handleSessionComplete,
  });

  // Sync ambient soundscape with active standard breathing session
  useEffect(() => {
    if (pattern.id === 'wim-hof') {
      syncAmbientPlayback(false);
    } else {
      syncAmbientPlayback(isActive);
    }
  }, [isActive, pattern.id, syncAmbientPlayback]);

  // Reset intro flag when session resets or pauses
  const handleResetStandard = useCallback(() => {
    hasSpokenStandardIntroRef.current = false;
    voiceCues.stop();
    resetSession();
  }, [resetSession]);

  const handleToggleStandardPlay = useCallback(async () => {
    await proceduralAudio.unlockAudio();
    if (isActive) {
      voiceCues.stop();
    } else if (cycleCount === 0) {
      hasSpokenStandardIntroRef.current = false;
    }
    togglePlayPause();
  }, [cycleCount, isActive, togglePlayPause]);

  // Handle technique selection
  const handleSelectTechnique = useCallback(
    (newPattern: BreathingPattern) => {
      hasSpokenStandardIntroRef.current = false;
      voiceCues.stop();
      proceduralAudio.stopRetentionDrone();
      setPattern(newPattern);
      selectPattern(newPattern);
    },
    [selectPattern]
  );

  // Unlock audio & speech on any first user touch (iOS Safari requirement)
  const handleTouchUnlock = useCallback(() => {
    proceduralAudio.unlockAudio();
  }, []);

  // Configure iOS Safari PWA standalone fullscreen tags on Web
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const addMeta = (name: string, content: string) => {
        if (!document.querySelector(`meta[name="${name}"]`)) {
          const meta = document.createElement('meta');
          meta.name = name;
          meta.content = content;
          document.head.appendChild(meta);
        }
      };

      addMeta('apple-mobile-web-app-capable', 'yes');
      addMeta('apple-mobile-web-app-status-bar-style', 'default');
      addMeta('apple-mobile-web-app-title', 'RelaxUp');
      addMeta('mobile-web-app-capable', 'yes');
      addMeta('theme-color', '#FFF5EB');
    }
  }, []);

  return (
    <SafeAreaProvider>
      <TouchableWithoutFeedback onPress={handleTouchUnlock}>
        <View style={styles.root}>
          <StatusBar style="dark" />

          {/* Background Image: Pastel Cosmic-Aura Artwork */}
          <ImageBackground
            source={require('./assets/images/bg-aura.jpg')}
            resizeMode="cover"
            style={StyleSheet.absoluteFill}
          >
            <View style={styles.tintOverlay} />
          </ImageBackground>

          {/* Living Pulsing Halo & Floating Light Spores */}
          <AbstractCanvas
            accentColor={pattern.theme.accent}
            accentGlow={pattern.theme.accentGlow}
            isActive={isActive || pattern.id === 'wim-hof'}
          />

          <SafeAreaView style={styles.safeArea}>
            {/* Top Bar: Brand & Voice Guidance Toggle */}
            <View style={styles.topHeader}>
              <View>
                <Text style={styles.brandTitle}>RELAXUP</Text>
                <Text style={styles.brandSubtitle}>УСВІДОМЛЕНЕ ДИХАННЯ</Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.78}
                onPress={toggleVoice}
                style={[
                  styles.topBadge,
                  voiceEnabled && {
                    borderColor: pattern.theme.accent,
                    backgroundColor: 'rgba(255, 255, 255, 0.88)',
                  },
                ]}
                accessibilityLabel={voiceEnabled ? 'Вимкнути голос' : 'Увімкнути голос'}
              >
                <Ionicons
                  name={voiceEnabled ? 'volume-high-outline' : 'volume-mute-outline'}
                  size={15}
                  color={voiceEnabled ? pattern.theme.accent : NATURE_THEME.colors.textMuted}
                />
                <Text
                  style={[
                    styles.topBadgeText,
                    voiceEnabled && { color: NATURE_THEME.colors.textPrimary },
                  ]}
                >
                  {voiceEnabled ? 'Голос: Увімк' : 'Голос: Вимк'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Interactive Breathing Stage */}
            {pattern.id === 'wim-hof' ? (
              <WimHofStage
                currentPattern={pattern}
                onSelectPattern={handleSelectTechnique}
              />
            ) : (
              <BreathingStage
                pattern={pattern}
                onSelectPattern={handleSelectTechnique}
                isActive={isActive}
                onTogglePlayPause={handleToggleStandardPlay}
                onReset={handleResetStandard}
                currentPhaseConfig={currentPhaseConfig}
                phaseSecondsLeft={phaseSecondsLeft}
                cycleCount={cycleCount}
                breathScale={breathScale}
                phaseProgress={phaseProgress}
                glowOpacity={glowOpacity}
                textOpacity={textOpacity}
                ambientEnabled={ambientEnabled}
                onToggleAmbient={toggleAmbient}
              />
            )}
          </SafeAreaView>
        </View>
      </TouchableWithoutFeedback>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: NATURE_THEME.colors.bgAura,
  },
  tintOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: Platform.OS === 'ios' ? 4 : 8,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 2,
    zIndex: 10,
  },
  brandTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: NATURE_THEME.colors.textPrimary,
    letterSpacing: 3,
  },
  brandSubtitle: {
    fontSize: 9,
    fontWeight: '700',
    color: NATURE_THEME.colors.textSecondary,
    letterSpacing: 1.8,
    marginTop: 1,
  },
  topBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  topBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: NATURE_THEME.colors.textSecondary,
    letterSpacing: 0.2,
  },
});
