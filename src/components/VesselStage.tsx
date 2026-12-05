import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  SharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { NATURE_THEME } from '../constants/theme';

const { height } = Dimensions.get('window');

// Responsive capsule height tailored for mobile 100dvh viewports
export const VESSEL_WIDTH = 148;
export const VESSEL_HEIGHT = Math.min(Math.max(height * 0.31, 210), 264);
export const VESSEL_RADIUS = 42;

interface VesselStageProps {
  liquidLevel: SharedValue<number>; // 0.0 (empty) -> 1.0 (full)
  glowOpacity: SharedValue<number>;
  counterScale?: SharedValue<number>;
  accentColor: string;
  accentGlow: string;
  isRetention?: boolean;
  isRecovery?: boolean;
  primaryText: string;
  secondaryText?: string;
  phaseLabel: string;
  instructionText?: string;
  liquidColors?: [string, string, string];
}

export const VesselStage: React.FC<VesselStageProps> = ({
  liquidLevel,
  glowOpacity,
  counterScale,
  accentColor,
  accentGlow,
  isRetention = false,
  isRecovery = false,
  primaryText,
  secondaryText,
  phaseLabel,
  instructionText,
  liquidColors,
}) => {
  // Subtle internal pulse during retention & gentle meniscus ripple
  const corePulseScale = useSharedValue(1.0);
  const corePulseOpacity = useSharedValue(0.35);
  const waveShift = useSharedValue(0);

  useEffect(() => {
    corePulseScale.set(
      withRepeat(
        withSequence(
          withTiming(1.16, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.92, { duration: 1800, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    corePulseOpacity.set(
      withRepeat(
        withSequence(
          withTiming(0.85, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.3, { duration: 1800, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    waveShift.set(
      withRepeat(
        withSequence(
          withTiming(4, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          withTiming(-4, { duration: 1400, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, [corePulseOpacity, corePulseScale, waveShift]);

  // Ambient aura outside the vessel
  const auraStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value * 0.72,
    transform: [{ scale: 0.96 + liquidLevel.value * 0.12 }],
  }));

  // Rising/falling liquid fill height
  const liquidFillStyle = useAnimatedStyle(() => {
    const clamped = Math.max(0, Math.min(1, liquidLevel.value));
    return {
      height: clamped * VESSEL_HEIGHT,
    };
  });

  // Gentle vertical sway on surface meniscus
  const meniscusStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: waveShift.value * 0.35 }],
    opacity: liquidLevel.value > 0.02 ? 0.95 : 0,
  }));

  // Pulsing internal core when vessel is empty during retention
  const retentionCoreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: corePulseScale.value }],
    opacity: isRetention ? corePulseOpacity.value : 0,
  }));

  const animatedCounterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: counterScale ? counterScale.value : 1 }],
  }));

  const resolvedLiquidColors: [string, string, string] =
    liquidColors ||
    (isRecovery
      ? ['#FEF3C7', '#FBBF24', '#D97706']
      : ['#BAE6FD', '#60A5FA', '#2563EB']);

  return (
    <View style={styles.wrapper}>
      {/* Soft Outer Ambient Halo */}
      <Animated.View
        style={[
          styles.outerGlow,
          auraStyle,
          {
            backgroundColor: isRecovery ? 'rgba(245, 158, 11, 0.55)' : accentGlow,
            shadowColor: isRecovery ? '#F59E0B' : accentColor,
          },
        ]}
      />

      {/* Frosted Glass Cylindrical Vessel Capsule */}
      <View style={styles.vesselShell}>
        {/* Animated Liquid Fill rising from bottom */}
        <Animated.View style={[styles.liquidContainer, liquidFillStyle]}>
          <LinearGradient
            colors={resolvedLiquidColors}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Glowing Surface Meniscus Crest */}
          <Animated.View style={[styles.meniscusCrest, meniscusStyle]}>
            <View
              style={[
                styles.meniscusGlowBar,
                {
                  backgroundColor: isRecovery ? '#FFFBEB' : '#FFFFFF',
                  shadowColor: isRecovery ? '#FBBF24' : '#93C5FD',
                },
              ]}
            />
          </Animated.View>
        </Animated.View>

        {/* Retention Pulsing Internal Core (visible when glass is empty during hold) */}
        <Animated.View
          style={[
            styles.retentionCore,
            retentionCoreStyle,
            { backgroundColor: accentGlow, shadowColor: accentColor },
          ]}
          pointerEvents="none"
        />

        {/* Cylindrical Glass Reflection Highlight */}
        <View style={styles.glassHighlight} pointerEvents="none" />
        <View style={styles.glassRightEdge} pointerEvents="none" />

        {/* Centered HUD Inside Vessel */}
        <View style={styles.hudContent} pointerEvents="none">
          <View style={styles.hudFrostedBadge}>
            <Animated.View style={animatedCounterStyle}>
              <Text style={styles.primaryValue}>
                {primaryText}
                {secondaryText ? (
                  <Text style={styles.secondaryValue}>{secondaryText}</Text>
                ) : null}
              </Text>
            </Animated.View>

            <Text
              style={[
                styles.phaseText,
                { color: isRecovery ? '#B45309' : accentColor },
              ]}
            >
              {phaseLabel}
            </Text>

            {instructionText ? (
              <Text style={styles.instructionText} numberOfLines={2}>
                {instructionText}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: VESSEL_WIDTH + 44,
    height: VESSEL_HEIGHT + 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  outerGlow: {
    position: 'absolute',
    width: VESSEL_WIDTH + 18,
    height: VESSEL_HEIGHT + 12,
    borderRadius: VESSEL_RADIUS + 8,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 34,
    elevation: 10,
  },
  vesselShell: {
    width: VESSEL_WIDTH,
    height: VESSEL_HEIGHT,
    borderRadius: VESSEL_RADIUS,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.72)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 8,
  },
  liquidContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    overflow: 'visible',
  },
  meniscusCrest: {
    position: 'absolute',
    top: -3,
    left: 0,
    right: 0,
    height: 8,
    alignItems: 'center',
  },
  meniscusGlowBar: {
    width: '92%',
    height: 4,
    borderRadius: 4,
    opacity: 0.92,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 6,
  },
  retentionCore: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 26,
  },
  glassHighlight: {
    position: 'absolute',
    top: 22,
    bottom: 22,
    left: 11,
    width: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.38)',
  },
  glassRightEdge: {
    position: 'absolute',
    top: 30,
    bottom: 30,
    right: 8,
    width: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  hudContent: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  hudFrostedBadge: {
    width: '86%',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.74)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  primaryValue: {
    fontSize: 32,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  secondaryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
  },
  phaseText: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: 2,
    textAlign: 'center',
  },
  instructionText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
    textAlign: 'center',
    marginTop: 3,
    lineHeight: 14,
  },
});
