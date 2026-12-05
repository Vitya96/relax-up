import React, { useState, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Platform,
  TouchableWithoutFeedback,
  TouchableOpacity,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import { DEFAULT_PATTERN } from './src/constants/patterns';
import { BreathingPattern, BreathPhase } from './src/types/breathing';
import { NATURE_THEME } from './src/constants/theme';
import { useBreathingEngine } from './src/hooks/useBreathingEngine';
import { useSoundEngine } from './src/hooks/useSoundEngine';
import { AbstractCanvas } from './src/components/AbstractCanvas';
import { BreathingStage } from './src/components/BreathingStage';
import { WimHofStage } from './src/components/WimHofStage';
import { audioPlayer } from './src/utils/audioPlayer';
import { safeHaptic } from './src/utils/haptics';

export default function App() {
  const [pattern, setPattern] = useState<BreathingPattern>(DEFAULT_PATTERN);

  const {
    soundEnabled,
    ambientEnabled,
    toggleSound,
    toggleAmbient,
    playPhaseAudio,
    syncAmbientPlayback,
  } = useSoundEngine();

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
    syncAmbientPlayback(false);
  }, [syncAmbientPlayback]);

  const {
    isActive,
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

  useEffect(() => {
    if (pattern.id === 'wim-hof') {
      syncAmbientPlayback(false);
    } else {
      syncAmbientPlayback(isActive);
    }
  }, [isActive, pattern.id, syncAmbientPlayback]);

  const handleResetStandard = useCallback(() => {
    audioPlayer.stopActiveBreath();
    resetSession();
  }, [resetSession]);

  const handleToggleStandardPlay = useCallback(async () => {
    await audioPlayer.unlockAudio();
    if (isActive) {
      audioPlayer.stopActiveBreath();
    }
    togglePlayPause();
  }, [isActive, togglePlayPause]);

  const handleSelectTechnique = useCallback(
    (newPattern: BreathingPattern) => {
      audioPlayer.stopActiveBreath();
      audioPlayer.stopRetentionHold();
      setPattern(newPattern);
      selectPattern(newPattern);
    },
    [selectPattern]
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
      upsertMeta('theme-color', '#080B10');
    }
  }, []);

  return (
    <SafeAreaProvider>
      <TouchableWithoutFeedback onPress={handleTouchUnlock}>
        <View style={styles.root}>
          <StatusBar style="light" />

          {/* Ultra-Deep Cosmic Obsidian / Sapphire Gradient */}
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
            isActive={isActive || pattern.id === 'wim-hof'}
          />

          <SafeAreaView style={styles.safeArea}>
            {/* Top Bar: Luminous Pearl Brand & Glass Sound Control */}
            <View style={styles.topHeader}>
              <View>
                <Text style={styles.brandTitle}>RELAXUP</Text>
                <Text style={styles.brandSubtitle}>УСВІДОМЛЕНЕ ДИХАННЯ</Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.78}
                onPress={toggleSound}
                style={[
                  styles.topBadge,
                  soundEnabled && styles.topBadgeActive,
                ]}
                accessibilityLabel={soundEnabled ? 'Вимкнути звук' : 'Увімкнути звук'}
              >
                <Ionicons
                  name={soundEnabled ? 'volume-high-outline' : 'volume-mute-outline'}
                  size={15}
                  color={
                    soundEnabled
                      ? NATURE_THEME.colors.champagneGold
                      : NATURE_THEME.colors.textMuted
                  }
                />
                <Text
                  style={[
                    styles.topBadgeText,
                    soundEnabled && { color: NATURE_THEME.colors.textPrimary },
                  ]}
                >
                  {soundEnabled ? 'Звук: Увімк' : 'Звук: Вимк'}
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
                liquidLevel={liquidLevel}
                glowOpacity={glowOpacity}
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
    backgroundColor: NATURE_THEME.colors.bgObsidian,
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
    fontSize: 16,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
    letterSpacing: 3.6,
  },
  brandSubtitle: {
    fontSize: 8.5,
    fontWeight: '600',
    color: NATURE_THEME.colors.champagneGold,
    letterSpacing: 2,
    marginTop: 2,
    opacity: 0.78,
  },
  topBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  topBadgeActive: {
    borderColor: 'rgba(232, 213, 181, 0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  topBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
    letterSpacing: 0.2,
  },
});
