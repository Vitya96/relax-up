import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions, Platform } from 'react-native';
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
  Stop,
  Circle,
} from 'react-native-svg';

const { width, height } = Dimensions.get('window');

interface AbstractCanvasProps {
  accentColor: string;
  accentGlow: string;
  isActive: boolean;
}

export const AbstractCanvas: React.FC<AbstractCanvasProps> = ({
  accentColor,
  isActive,
}) => {
  const orb1Scale = useSharedValue(1.0);
  const orb2Drift = useSharedValue(0);
  const sporeOpacity = useSharedValue(0.35);

  useEffect(() => {
    orb1Scale.set(
      withRepeat(
        withSequence(
          withTiming(1.16, { duration: 6500, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.92, { duration: 7000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    orb2Drift.set(
      withRepeat(
        withSequence(
          withTiming(26, { duration: 8500, easing: Easing.inOut(Easing.sin) }),
          withTiming(-22, { duration: 8500, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    sporeOpacity.set(
      withRepeat(
        withSequence(
          withTiming(0.65, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.2, { duration: 4000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, [orb1Scale, orb2Drift, sporeOpacity]);

  const orb1Style = useAnimatedStyle(() => ({
    transform: [{ scale: orb1Scale.value }],
    opacity: isActive ? 0.08 : 0.05,
  }));

  const orb2Style = useAnimatedStyle(() => ({
    transform: [
      { translateY: orb2Drift.value },
      { translateX: orb2Drift.value * -0.5 },
    ],
    opacity: isActive ? 0.065 : 0.045,
  }));

  const dustStyle = useAnimatedStyle(() => ({
    opacity: sporeOpacity.value,
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Upper Sapphire/Mint Aura Orb */}
      <Animated.View
        style={[
          styles.auraOrbTop,
          orb1Style,
          { backgroundColor: '#5EEAD4' },
          Platform.OS === 'web' ? ({ filter: 'blur(80px)' } as any) : null,
        ]}
      />

      {/* Lower Champagne Gold Aura Orb */}
      <Animated.View
        style={[
          styles.auraOrbBottom,
          orb2Style,
          { backgroundColor: '#E8D5B5' },
          Platform.OS === 'web' ? ({ filter: 'blur(80px)' } as any) : null,
        ]}
      />

      {/* Subtle Native/Universal Radial Glow Fallback */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="darkWellnessGlow" cx="50%" cy="42%" r="60%">
            <Stop offset="0%" stopColor={accentColor} stopOpacity="0.07" />
            <Stop offset="55%" stopColor="#0F1726" stopOpacity="0.03" />
            <Stop offset="100%" stopColor="#080B10" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle
          cx={width / 2}
          cy={height * 0.42}
          r={width * 0.78}
          fill="url(#darkWellnessGlow)"
        />
      </Svg>

      {/* Delicate Minimalist Starlight Dust */}
      <Animated.View style={[StyleSheet.absoluteFill, dustStyle]}>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          {[
            { x: width * 0.16, y: height * 0.24, r: 1.5, color: '#E8D5B5' },
            { x: width * 0.84, y: height * 0.19, r: 1.8, color: '#8AE3C3' },
            { x: width * 0.24, y: height * 0.56, r: 1.3, color: '#F7F8FA' },
            { x: width * 0.78, y: height * 0.62, r: 1.6, color: '#E8D5B5' },
            { x: width * 0.52, y: height * 0.14, r: 1.2, color: '#8AE3C3' },
          ].map((dot, idx) => (
            <Circle
              key={idx}
              cx={dot.x}
              cy={dot.y}
              r={dot.r}
              fill={dot.color}
              opacity={0.55}
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  auraOrbTop: {
    position: 'absolute',
    top: height * 0.08,
    left: width * 0.1,
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: width * 0.4,
  },
  auraOrbBottom: {
    position: 'absolute',
    bottom: height * 0.06,
    right: -width * 0.1,
    width: width * 0.75,
    height: width * 0.75,
    borderRadius: width * 0.375,
  },
});
