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
  LinearGradient as SvgLinearGradient,
  Stop,
  Circle,
  Path,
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
      {/* Upper Glacier Frost Aura Orb */}
      <Animated.View
        style={[
          styles.auraOrbTop,
          orb1Style,
          { backgroundColor: '#88C0D0' },
          Platform.OS === 'web' ? ({ filter: 'blur(80px)' } as any) : null,
        ]}
      />

      {/* Lower Morning Frost Mist Orb */}
      <Animated.View
        style={[
          styles.auraOrbBottom,
          orb2Style,
          { backgroundColor: '#A3D5E4' },
          Platform.OS === 'web' ? ({ filter: 'blur(80px)' } as any) : null,
        ]}
      />

      {/* Crisp Alpine Horizon Glow & Layered Morning Mountain Silhouettes */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="alpineFrostGlow" cx="50%" cy="40%" r="60%">
            <Stop offset="0%" stopColor={accentColor} stopOpacity="0.09" />
            <Stop offset="55%" stopColor="#1D3044" stopOpacity="0.04" />
            <Stop offset="100%" stopColor="#0E1722" stopOpacity="0" />
          </RadialGradient>
          <SvgLinearGradient id="mountainFar" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#88C0D0" stopOpacity="0.11" />
            <Stop offset="100%" stopColor="#0E1722" stopOpacity="0" />
          </SvgLinearGradient>
          <SvgLinearGradient id="mountainNear" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#A3D5E4" stopOpacity="0.08" />
            <Stop offset="100%" stopColor="#0E1722" stopOpacity="0.22" />
          </SvgLinearGradient>
        </Defs>

        <Circle
          cx={width / 2}
          cy={height * 0.4}
          r={width * 0.78}
          fill="url(#alpineFrostGlow)"
        />

        {/* Far Morning Peaks */}
        <Path
          d={`M 0 ${height * 0.8} L ${width * 0.18} ${height * 0.67} L ${width * 0.36} ${height * 0.74} L ${width * 0.56} ${height * 0.63} L ${width * 0.78} ${height * 0.72} L ${width} ${height * 0.66} L ${width} ${height} L 0 ${height} Z`}
          fill="url(#mountainFar)"
        />

        {/* Near Alpine Ridge */}
        <Path
          d={`M 0 ${height * 0.86} L ${width * 0.25} ${height * 0.74} L ${width * 0.46} ${height * 0.82} L ${width * 0.72} ${height * 0.71} L ${width} ${height * 0.81} L ${width} ${height} L 0 ${height} Z`}
          fill="url(#mountainNear)"
        />
      </Svg>

      {/* Delicate Falling Ice Crystals / Alpine Starlight */}
      <Animated.View style={[StyleSheet.absoluteFill, dustStyle]}>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          {[
            { x: width * 0.16, y: height * 0.24, r: 1.5, color: '#A3D5E4' },
            { x: width * 0.84, y: height * 0.19, r: 1.8, color: '#88C0D0' },
            { x: width * 0.24, y: height * 0.56, r: 1.3, color: '#ECEFF4' },
            { x: width * 0.78, y: height * 0.62, r: 1.6, color: '#E5C88A' },
            { x: width * 0.52, y: height * 0.14, r: 1.2, color: '#ECEFF4' },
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
