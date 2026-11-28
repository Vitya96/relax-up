import React, { useState, useCallback, useEffect } from 'react';
import { StyleSheet, View, Platform, TouchableWithoutFeedback } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { VISUAL_THEMES, DEFAULT_THEME } from './src/constants/themes';
import { VisualTheme } from './src/types/soundscapes';
import { useSoundEngine } from './src/hooks/useSoundEngine';
import { AbstractCanvas } from './src/components/AbstractCanvas';
import { TopBar } from './src/components/TopBar';
import { CenterStage } from './src/components/CenterStage';
import { SoundMixer } from './src/components/SoundMixer';
import { TimerSelector } from './src/components/TimerSelector';
import { ThemeSelectorModal } from './src/components/ThemeSelectorModal';
import { webAudioEngine } from './src/utils/webAudioEngine';

export default function App() {
  const [currentTheme, setCurrentTheme] = useState<VisualTheme>(DEFAULT_THEME);
  const [themeModalVisible, setThemeModalVisible] = useState(false);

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
    }
  }, []);

  // Sound Engine
  const {
    isPlaying,
    activeSoundVolumes,
    activeSoundsCount,
    timerPreset,
    timerSecondsLeft,
    toggleMasterPlay,
    toggleSound,
    setSoundVolume,
    clearAllSounds,
    selectTimerPreset,
  } = useSoundEngine();

  // Unlock audio on any first user touch (satisfies iOS Safari autoplay policy)
  const handleTouchUnlock = useCallback(() => {
    webAudioEngine.unlockAudio();
  }, []);

  return (
    <SafeAreaProvider>
      <TouchableWithoutFeedback onPress={handleTouchUnlock}>
        <View style={styles.root}>
          <StatusBar style="dark" />

          {/* Living Abstract Animated Canvas (60fps Reanimated) */}
          <AbstractCanvas theme={currentTheme} isPlaying={isPlaying} />

          <SafeAreaView style={styles.safeArea}>
            {/* Top Bar with Affirmation, Headphones Badge & Theme Switcher */}
            <TopBar
              theme={currentTheme}
              onOpenThemePicker={() => setThemeModalVisible(true)}
            />

            {/* Center Stage: Minimalist Master Play/Pause with Breathing Halo Glow */}
            <View style={styles.centerSection}>
              <CenterStage
                isPlaying={isPlaying}
                onTogglePlay={toggleMasterPlay}
                activeSoundsCount={activeSoundsCount}
                theme={currentTheme}
              />
            </View>

            {/* Multi-Sound Atmospheric Mixer Drawer */}
            <SoundMixer
              activeSoundVolumes={activeSoundVolumes}
              onToggleSound={toggleSound}
              onSetVolume={setSoundVolume}
              onClearAll={clearAllSounds}
              theme={currentTheme}
            />

            {/* Sleep / Focus Timer Presets */}
            <TimerSelector
              timerPreset={timerPreset}
              timerSecondsLeft={timerSecondsLeft}
              onSelectPreset={selectTimerPreset}
              theme={currentTheme}
            />

            {/* Visual Theme Selection Modal */}
            <ThemeSelectorModal
              visible={themeModalVisible}
              currentThemeId={currentTheme.id}
              onSelectTheme={setCurrentTheme}
              onClose={() => setThemeModalVisible(false)}
              theme={currentTheme}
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
    backgroundColor: '#FFF8ED',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: Platform.OS === 'ios' ? 4 : 10,
  },
  centerSection: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
