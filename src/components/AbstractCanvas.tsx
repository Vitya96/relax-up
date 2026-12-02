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
  accentGlow,
  isActive,
}) => {
  // Slow breathing cadence (4-5s smooth organic rhythm)
  const breathCycle = useSharedValue(1.0);
  const driftY = useSharedValue(0);
  const driftX = useSharedValue(0);
  const rippleScale = useSharedValue(0.9);
  const sporeOpacity = useSharedValue(0.4);

  useEffect(() => {
    // 1. Organic breath pulsation
    breathCycle.set(
      withRepeat(
        withSequence(
          withTiming(1.18, { duration: 4200, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.94, { duration: 4600, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    // 2. Gentle vertical spore drift
    driftY.set(
      withRepeat(
        withSequence(
          withTiming(-22, { duration: 6000, easing: Easing.inOut(Easing.sin) }),
          withTiming(12, { duration: 6000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    // 3. Gentle horizontal sway
    driftX.set(
      withRepeat(
        withSequence(
          withTiming(15, { duration: 7500, easing: Easing.inOut(Easing.quad) }),
          withTiming(-15, { duration: 7500, easing: Easing.inOut(Easing.quad) })
        ),
        -1,
        true
      )
    );

    // 4. Ripple wave expansion
    rippleScale.set(
      withRepeat(
        withSequence(
          withTiming(1.2, { duration: 5000, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.92, { duration: 5000, easing: Easing.inOut(Easing.quad) })
        ),
        -1,
        true
      )
    );

    // 5. Spores glowing pulsation
    sporeOpacity.set(
      withRepeat(
        withSequence(
          withTiming(0.85, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.3, { duration: 3000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, [breathCycle, driftX, driftY, rippleScale, sporeOpacity]);

  const animatedHaloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathCycle.value }],
    opacity: isActive ? 0.8 : 0.45,
  }));

  const animatedRippleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: rippleScale.value }],
    opacity: isActive ? 0.35 : 0.18,
  }));

  const animatedSporesStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: driftY.value * 1.4 },
      { translateX: driftX.value * 0.8 },
    ],
    opacity: sporeOpacity.value,
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Central Pulsing Luminous Halo behind the breathing circle */}
      <View style={styles.centerContainer}>
        <Animated.View
          style={[
            styles.radialGlow,
            { backgroundColor: accentGlow, shadowColor: accentColor },
            animatedHaloStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.outerRipple,
            { borderColor: accentColor },
            animatedRippleStyle,
          ]}
        />
      </View>

      {/* Ambient Radial Gradient Bloom */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="cosmicGlow" cx="50%" cy="38%" r="55%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <Stop offset="45%" stopColor={accentColor} stopOpacity="0.15" />
            <Stop offset="100%" stopColor="#FFF5EB" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Circle cx={width / 2} cy={height * 0.38} r={width * 0.72} fill="url(#cosmicGlow)" />
      </Svg>

      {/* Floating Pastel Spores & Starlight Dew Particles */}
      <Animated.View style={[StyleSheet.absoluteFill, animatedSporesStyle]}>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          {[
            { x: width * 0.18, y: height * 0.22, r: 2.4, color: '#F9D423' }, // Starlight gold
            { x: width * 0.82, y: height * 0.17, r: 3.0, color: '#FFD3B6' }, // Pastel blush pink
            { x: width * 0.26, y: height * 0.46, r: 2.2, color: '#A8E6CF' }, // Soft cyan/mint
            { x: width * 0.76, y: height * 0.34, r: 2.5, color: '#F9D423' }, // Gold
            { x: width * 0.14, y: height * 0.65, r: 2.0, color: '#FFD3B6' }, // Blush
            { x: width * 0.86, y: height * 0.60, r: 2.2, color: '#A8E6CF' }, // Mint
            { x: width * 0.48, y: height * 0.12, r: 1.8, color: '#FFFFFF' }, // Sparkle white
            { x: width * 0.64, y: height * 0.75, r: 2.6, color: '#F9D423' }, // Gold
          ].map((spore, i) => (
            <Circle
              key={i}
              cx={spore.x}
              cy={spore.y}
              r={spore.r}
              fill={spore.color}
              opacity={0.8}
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  centerContainer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: height * 0.16,
  },
  radialGlow: {
    position: 'absolute',
    width: width * 0.68,
    height: width * 0.68,
    borderRadius: (width * 0.68) / 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 55,
    elevation: 20,
  },
  outerRipple: {
    position: 'absolute',
    width: width * 0.82,
    height: width * 0.82,
    borderRadius: (width * 0.82) / 2,
    borderWidth: 1.2,
    opacity: 0.25,
  },
});
