import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import Svg, {
  Defs,
  RadialGradient,
  LinearGradient as SvgLinearGradient,
  Stop,
  Circle,
  Path,
  G,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { VisualTheme } from '../types/soundscapes';

const { width, height } = Dimensions.get('window');

interface AbstractCanvasProps {
  theme: VisualTheme;
  isPlaying: boolean;
}

export const AbstractCanvas: React.FC<AbstractCanvasProps> = ({ theme, isPlaying }) => {
  // Breathing scale (4s cycle: 2s in, 2s out)
  const breathScale = useSharedValue(1.0);
  const breathGlow = useSharedValue(0.4);
  const slowFloat = useSharedValue(0);
  const waveShift = useSharedValue(0);

  useEffect(() => {
    // Continuous serene breathing cadence
    breathScale.value = withRepeat(
      withSequence(
        withTiming(1.16, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.96, { duration: 3400, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );

    breathGlow.value = withRepeat(
      withSequence(
        withTiming(0.85, { duration: 3200, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.35, { duration: 3400, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      true
    );

    slowFloat.value = withRepeat(
      withTiming(1, { duration: 8000, easing: Easing.linear }),
      -1,
      false
    );

    waveShift.value = withRepeat(
      withSequence(
        withTiming(15, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
        withTiming(-15, { duration: 4000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
  }, []);

  const centralOrbStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: breathScale.value }],
      opacity: isPlaying ? breathGlow.value : 0.45,
    };
  });

  const outerHaloStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: breathScale.value * 1.3 }],
      opacity: isPlaying ? breathGlow.value * 0.5 : 0.25,
    };
  });

  const floatingPetalStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateY: waveShift.value },
        { scale: 0.95 + breathScale.value * 0.08 },
      ],
    };
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Background Palette Gradient */}
      <LinearGradient
        colors={theme.gradientColors}
        start={{ x: 0.1, y: 0.0 }}
        end={{ x: 0.9, y: 1.0 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Dynamic Animated Canvas based on chosen visual theme */}
      {theme.id === 'golden-aura' && (
        <View style={styles.centerContainer}>
          {/* Concentric Golden Sun Aura */}
          <Animated.View style={[styles.haloCircle, { backgroundColor: '#FDE68A' }, outerHaloStyle]} />
          <Animated.View style={[styles.innerAura, { backgroundColor: '#F59E0B' }, centralOrbStyle]} />

          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="sunGrad" cx="50%" cy="40%" r="50%">
                <Stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.85" />
                <Stop offset="40%" stopColor="#FCD34D" stopOpacity="0.45" />
                <Stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx={width / 2} cy={height * 0.38} r={width * 0.65} fill="url(#sunGrad)" />

            {/* Radiant decorative rays */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
              <G key={i} rotation={angle} origin={`${width / 2}, ${height * 0.38}`}>
                <Circle
                  cx={width / 2}
                  cy={height * 0.38 - width * 0.42}
                  r={12}
                  fill="#FBBF24"
                  opacity={0.3}
                />
              </G>
            ))}
          </Svg>
        </View>
      )}

      {theme.id === 'liquid-serenity' && (
        <View style={StyleSheet.absoluteFill}>
          {/* Animated Aqua Water Waves */}
          <Animated.View style={[styles.centerContainer, floatingPetalStyle]}>
            <Animated.View
              style={[
                styles.haloCircle,
                { backgroundColor: '#67E8F9', width: width * 0.9, height: width * 0.9 },
                centralOrbStyle,
              ]}
            />
          </Animated.View>

          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            <Defs>
              <SvgLinearGradient id="waveGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#38BDF8" stopOpacity="0.35" />
                <Stop offset="100%" stopColor="#06B6D4" stopOpacity="0.15" />
              </SvgLinearGradient>
              <SvgLinearGradient id="waveGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#0284C7" stopOpacity="0.25" />
                <Stop offset="100%" stopColor="#38BDF8" stopOpacity="0.08" />
              </SvgLinearGradient>
            </Defs>

            {/* Back Wave */}
            <Path
              d={`M0,${height * 0.45} Q${width * 0.25},${height * 0.42} ${width * 0.5},${height * 0.46} T${width},${height * 0.44} L${width},${height} L0,${height} Z`}
              fill="url(#waveGrad1)"
            />
            {/* Front Wave */}
            <Path
              d={`M0,${height * 0.52} Q${width * 0.3},${height * 0.55} ${width * 0.6},${height * 0.50} T${width},${height * 0.53} L${width},${height} L0,${height} Z`}
              fill="url(#waveGrad2)"
            />
          </Svg>
        </View>
      )}

      {theme.id === 'ethereal-blossom' && (
        <View style={styles.centerContainer}>
          {/* Ethereal Floating Lotus Petals */}
          <Animated.View
            style={[
              styles.haloCircle,
              { backgroundColor: '#F472B6', width: width * 0.75, height: width * 0.75 },
              outerHaloStyle,
            ]}
          />
          <Animated.View
            style={[
              styles.innerAura,
              { backgroundColor: '#C084FC', width: width * 0.5, height: width * 0.5 },
              floatingPetalStyle,
            ]}
          />

          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="blossomGrad" cx="50%" cy="40%" r="50%">
                <Stop offset="0%" stopColor="#FDF2F8" stopOpacity="0.8" />
                <Stop offset="60%" stopColor="#F472B6" stopOpacity="0.35" />
                <Stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx={width / 2} cy={height * 0.38} r={width * 0.6} fill="url(#blossomGrad)" />
          </Svg>
        </View>
      )}

      {theme.id === 'cosmic-stillness' && (
        <View style={styles.centerContainer}>
          {/* Deep Cosmic Nebula & Theta Glow */}
          <Animated.View
            style={[
              styles.haloCircle,
              { backgroundColor: '#A78BFA', width: width * 0.85, height: width * 0.85 },
              outerHaloStyle,
            ]}
          />
          <Animated.View
            style={[
              styles.innerAura,
              { backgroundColor: '#6366F1', width: width * 0.55, height: width * 0.55 },
              centralOrbStyle,
            ]}
          />

          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="nebulaGrad" cx="50%" cy="38%" r="50%">
                <Stop offset="0%" stopColor="#EDE9FE" stopOpacity="0.85" />
                <Stop offset="50%" stopColor="#818CF8" stopOpacity="0.3" />
                <Stop offset="100%" stopColor="#4338CA" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx={width / 2} cy={height * 0.38} r={width * 0.7} fill="url(#nebulaGrad)" />

            {/* Starlight constellation points */}
            {[
              { x: width * 0.2, y: height * 0.22, r: 2.5, op: 0.7 },
              { x: width * 0.8, y: height * 0.18, r: 3, op: 0.8 },
              { x: width * 0.3, y: height * 0.48, r: 2, op: 0.6 },
              { x: width * 0.75, y: height * 0.42, r: 2.5, op: 0.75 },
              { x: width * 0.15, y: height * 0.35, r: 1.8, op: 0.5 },
            ].map((star, i) => (
              <Circle
                key={i}
                cx={star.x}
                cy={star.y}
                r={star.r}
                fill="#FFFFFF"
                opacity={star.op}
              />
            ))}
          </Svg>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  centerContainer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: height * 0.18,
  },
  haloCircle: {
    position: 'absolute',
    width: width * 0.72,
    height: width * 0.72,
    borderRadius: (width * 0.72) / 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 60,
    elevation: 20,
  },
  innerAura: {
    position: 'absolute',
    width: width * 0.48,
    height: width * 0.48,
    borderRadius: (width * 0.48) / 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 40,
    elevation: 15,
  },
});
