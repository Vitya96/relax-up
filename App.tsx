import React, { useState, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Platform,
  TouchableWithoutFeedback,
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
import { natureAudioEngine } from './src/utils/webAudioEngine';
import { safeHaptic } from './src/utils/haptics';

export default function App() {
  const [pattern, setPattern] = useState<BreathingPattern>(DEFAULT_PATTERN);

  // Sound Engine
  const {
    ambientEnabled,
    toggleAmbient,
    playPhaseChime,
    syncAmbientPlayback,
  } = useSoundEngine();

  // Phase change callback: trigger haptics and soft singing bowl chime
  const handlePhaseChange = useCallback(
    (phase: BreathPhase) => {
      safeHaptic.phaseChange(phase, true);
      playPhaseChime();
    },
    [playPhaseChime]
  );

  // Session completion callback
  const handleSessionComplete = useCallback(() => {
    safeHaptic.completed(true);
    syncAmbientPlayback(false);
  }, [syncAmbientPlayback]);

  // Breathing Engine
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

  // Keep ambient sound in sync with active breathing session
  useEffect(() => {
    syncAmbientPlayback(isActive);
  }, [isActive, syncAmbientPlayback]);

  // Handle technique selection
  const handleSelectTechnique = useCallback(
    (newPattern: BreathingPattern) => {
      setPattern(newPattern);
      selectPattern(newPattern);
    },
    [selectPattern]
  );

  // Unlock audio on any first user touch (iOS Safari autoplay requirement)
  const handleTouchUnlock = useCallback(() => {
    natureAudioEngine.unlockAudio();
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
      addMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');
      addMeta('apple-mobile-web-app-title', 'RelaxUp');
      addMeta('mobile-web-app-capable', 'yes');
      addMeta('theme-color', '#0B110D');
    }
  }, []);

  return (
    <SafeAreaProvider>
      <TouchableWithoutFeedback onPress={handleTouchUnlock}>
        <View style={styles.root}>
          <StatusBar style="light" />

          {/* Living Nature Background with Organic Spores & Breathing Leaves */}
          <AbstractCanvas
            accentColor={pattern.theme.accent}
            accentGlow={pattern.theme.accentGlow}
            isActive={isActive}
          />

          <SafeAreaView style={styles.safeArea}>
            {/* Top Bar: Brand & Headphones Guidance */}
            <View style={styles.topHeader}>
              <View>
                <Text style={styles.brandTitle}>RELAXUP</Text>
                <Text style={styles.brandSubtitle}>УСВІДОМЛЕНЕ ДИХАННЯ</Text>
              </View>

              <View style={styles.topBadge}>
                <Ionicons name="headset-outline" size={13} color={NATURE_THEME.colors.warmAmber} />
                <Text style={styles.topBadgeText}>У навушниках глибше</Text>
              </View>
            </View>

            {/* Interactive Breathing Stage */}
            <BreathingStage
              pattern={pattern}
              onSelectPattern={handleSelectTechnique}
              isActive={isActive}
              onTogglePlayPause={togglePlayPause}
              onReset={resetSession}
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
          </SafeAreaView>
        </View>
      </TouchableWithoutFeedback>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: NATURE_THEME.colors.bgDark,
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
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
    letterSpacing: 1.8,
    marginTop: 1,
  },
  topBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
  },
  topBadgeText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
    letterSpacing: 0.2,
  },
});
