import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { VisualTheme } from '../types/soundscapes';

interface CenterStageProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  activeSoundsCount: number;
  theme: VisualTheme;
}

export const CenterStage: React.FC<CenterStageProps> = ({
  isPlaying,
  onTogglePlay,
  activeSoundsCount,
  theme,
}) => {
  // Breathing phases: 0: Вдох (4s), 1: Задержка (2s), 2: Выдох (4s), 3: Покой (2s)
  const [breathPhaseIndex, setBreathPhaseIndex] = useState(0);
  const breathLabels = ['Вдох...', 'Задержка...', 'Выдох...', 'Покой...'];

  const buttonPulse = useSharedValue(1.0);
  const haloScale = useSharedValue(1.0);

  useEffect(() => {
    buttonPulse.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 2400, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.96, { duration: 2400, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      true
    );

    haloScale.value = withRepeat(
      withSequence(
        withTiming(1.35, { duration: 2400, easing: Easing.out(Easing.sin) }),
        withTiming(1.0, { duration: 2400, easing: Easing.in(Easing.sin) })
      ),
      -1,
      true
    );

    const interval = setInterval(() => {
      setBreathPhaseIndex((p) => (p + 1) % 4);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: isPlaying ? buttonPulse.value : 1.0 }],
  }));

  const animatedHaloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: isPlaying ? haloScale.value : 1.05 }],
    opacity: isPlaying ? 0.45 : 0.2,
  }));

  return (
    <View style={styles.container}>
      {/* Halo Glow Ring */}
      <Animated.View
        style={[
          styles.glowHalo,
          {
            backgroundColor: theme.glowColor,
            shadowColor: theme.glowColor,
          },
          animatedHaloStyle,
        ]}
      />

      {/* Master Play Button */}
      <Animated.View style={animatedButtonStyle}>
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={onTogglePlay}
          style={[
            styles.playButton,
            {
              backgroundColor: theme.cardBg,
              borderColor: theme.accentColor,
              shadowColor: theme.glowColor,
            },
          ]}
          accessibilityLabel={isPlaying ? 'Остановить воспроизведение' : 'Начать релаксацию'}
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={40}
            color={theme.accentColor}
            style={isPlaying ? undefined : styles.playIconOffset}
          />
        </TouchableOpacity>
      </Animated.View>

      {/* Breathing guidance / status text */}
      <View style={styles.statusContainer}>
        <Text style={[styles.breathText, { color: theme.textColor }]}>
          {isPlaying ? breathLabels[breathPhaseIndex] : 'Коснись, чтобы погрузиться'}
        </Text>
        <Text style={[styles.countSubtext, { color: theme.subtextColor }]}>
          {activeSoundsCount > 0
            ? `${activeSoundsCount} ${activeSoundsCount === 1 ? 'звук активен' : 'звука активны'}`
            : 'Выберите атмосферные звуки ниже'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
  },
  glowHalo: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 28,
    elevation: 10,
  },
  playButton: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  playIconOffset: {
    marginLeft: 5,
  },
  statusContainer: {
    marginTop: 14,
    alignItems: 'center',
  },
  breathText: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  countSubtext: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
    opacity: 0.85,
  },
});
