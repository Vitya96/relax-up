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
import { NATURE_THEME } from '../constants/theme';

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
  // Slow breathing cadence (4-5s smooth organic breathing rhythm)
  const breathCycle = useSharedValue(1.0);
  const driftY = useSharedValue(0);
  const driftX = useSharedValue(0);
  const rippleScale = useSharedValue(0.9);
  const sporeOpacity = useSharedValue(0.35);

  useEffect(() => {
    // 1. Organic breath pulsation
    breathCycle.value = withRepeat(
      withSequence(
        withTiming(1.18, { duration: 4200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.94, { duration: 4600, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );

    // 2. Gentle vertical particle spore drift
    driftY.value = withRepeat(
      withSequence(
        withTiming(-24, { duration: 6000, easing: Easing.inOut(Easing.sin) }),
        withTiming(12, { duration: 6000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );

    // 3. Gentle horizontal swaying
    driftX.value = withRepeat(
      withSequence(
        withTiming(16, { duration: 7500, easing: Easing.inOut(Easing.quad) }),
        withTiming(-16, { duration: 7500, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      true
    );

    // 4. Ripple wave expansion
    rippleScale.value = withRepeat(
      withSequence(
        withTiming(1.22, { duration: 5000, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.9, { duration: 5000, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      true
    );

    // 5. Spores glowing pulsation
    sporeOpacity.value = withRepeat(
      withSequence(
        withTiming(0.8, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.25, { duration: 3200, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
  }, []);

  const animatedHaloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathCycle.value }],
    opacity: isActive ? 0.6 : 0.35,
  }));

  const animatedDriftStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: driftY.value },
      { translateX: driftX.value },
      { scale: breathCycle.value * 0.95 },
    ],
  }));

  const animatedRippleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: rippleScale.value }],
    opacity: isActive ? 0.45 : 0.25,
  }));

  const animatedSporesStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: driftY.value * 1.5 }],
    opacity: sporeOpacity.value,
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Deep Earth / Forest Night Background Gradient */}
      <LinearGradient
        colors={NATURE_THEME.colors.bgGradient}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Radial Forest Sunlight Halo */}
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

      {/* SVG Living Nature Canvas (Organic Petals & Water Waves) */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="forestGlow" cx="50%" cy="40%" r="55%">
            <Stop offset="0%" stopColor={accentColor} stopOpacity="0.22" />
            <Stop offset="50%" stopColor="#142019" stopOpacity="0.12" />
            <Stop offset="100%" stopColor="#0B110D" stopOpacity="0" />
          </RadialGradient>
          <SvgLinearGradient id="leafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={accentColor} stopOpacity="0.18" />
            <Stop offset="100%" stopColor="#142019" stopOpacity="0.04" />
          </SvgLinearGradient>
        </Defs>

        {/* Ambient Center Glow Circle */}
        <Circle cx={width / 2} cy={height * 0.4} r={width * 0.7} fill="url(#forestGlow)" />

        {/* Floating Organic Leaf / Lotus Petal Silhouettes */}
        <G opacity={0.55}>
          {/* Top-left leaf curve */}
          <Path
            d={`M-40,${height * 0.18} C${width * 0.2},${height * 0.1} ${width * 0.45},${height * 0.22} ${width * 0.3},${height * 0.38} C${width * 0.1},${height * 0.32} -20,${height * 0.3} -40,${height * 0.18} Z`}
            fill="url(#leafGrad)"
          />
          {/* Bottom-right leaf curve */}
          <Path
            d={`M${width + 40},${height * 0.55} C${width * 0.75},${height * 0.52} ${width * 0.55},${height * 0.68} ${width * 0.72},${height * 0.82} C${width * 0.9},${height * 0.8} ${width + 30},${height * 0.75} ${width + 40},${height * 0.55} Z`}
            fill="url(#leafGrad)"
          />
          {/* Soft water ripple arc */}
          <Path
            d={`M0,${height * 0.62} Q${width * 0.5},${height * 0.66} ${width},${height * 0.62}`}
            stroke={accentColor}
            strokeWidth={1}
            strokeOpacity={0.15}
            fill="none"
          />
        </G>
      </Svg>

      {/* Floating Light Spores & Dew Particles */}
      <Animated.View style={[StyleSheet.absoluteFill, animatedSporesStyle]}>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          {/* Natural distribution of glowing light spores */}
          {[
            { x: width * 0.18, y: height * 0.22, r: 2.2, color: '#D4AF37' },
            { x: width * 0.82, y: height * 0.16, r: 2.8, color: '#E0B075' },
            { x: width * 0.28, y: height * 0.48, r: 1.8, color: '#7EAA92' },
            { x: width * 0.74, y: height * 0.36, r: 2.4, color: '#D4AF37' },
            { x: width * 0.12, y: height * 0.68, r: 2.0, color: '#E0B075' },
            { x: width * 0.86, y: height * 0.62, r: 1.9, color: '#7EAA92' },
            { x: width * 0.45, y: height * 0.12, r: 1.6, color: '#E0B075' },
            { x: width * 0.62, y: height * 0.78, r: 2.5, color: '#D4AF37' },
          ].map((spore, i) => (
            <Circle
              key={i}
              cx={spore.x}
              cy={spore.y}
              r={spore.r}
              fill={spore.color}
              opacity={0.7}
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
    width: width * 0.72,
    height: width * 0.72,
    borderRadius: (width * 0.72) / 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 65,
    elevation: 20,
  },
  outerRipple: {
    position: 'absolute',
    width: width * 0.84,
    height: width * 0.84,
    borderRadius: (width * 0.84) / 2,
    borderWidth: 1,
    opacity: 0.25,
  },
});
