import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, Platform } from 'react-native';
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

export const VESSEL_WIDTH = 152;
export const VESSEL_HEIGHT = Math.min(Math.max(height * 0.27, 198), 260);
export const VESSEL_RADIUS = 48;

interface VesselStageProps {
  liquidLevel: SharedValue<number>;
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
  const corePulseScale = useSharedValue(1.0);
  const corePulseOpacity = useSharedValue(0.28);
  const waveShift = useSharedValue(0);

  useEffect(() => {
    corePulseScale.set(
      withRepeat(
        withSequence(
          withTiming(1.18, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.92, { duration: 2000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    corePulseOpacity.set(
      withRepeat(
        withSequence(
          withTiming(0.75, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.22, { duration: 2000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    waveShift.set(
      withRepeat(
        withSequence(
          withTiming(3, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
          withTiming(-3, { duration: 1600, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, [corePulseOpacity, corePulseScale, waveShift]);

  const auraStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value * 0.6,
    transform: [{ scale: 0.96 + liquidLevel.value * 0.1 }],
  }));

  const liquidFillStyle = useAnimatedStyle(() => {
    const clamped = Math.max(0, Math.min(1, liquidLevel.value));
    return {
      height: clamped * VESSEL_HEIGHT,
    };
  });

  const meniscusStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: waveShift.value * 0.3 }],
    opacity: liquidLevel.value > 0.02 ? 0.96 : 0,
  }));

  const retentionCoreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: corePulseScale.value }],
    opacity: isRetention ? corePulseOpacity.value : 0,
  }));

  const animatedCounterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: counterScale ? counterScale.value : 1 }],
  }));

  // Deep glowing cyan-teal (#134E4A) at bottom to radiant emerald/champagne at meniscus
  const resolvedLiquidColors: [string, string, string] =
    liquidColors ||
    (isRecovery
      ? ['#FDE68A', '#D97706', '#451A03']
      : ['#5EEAD4', '#0F766E', '#134E4A']);

  return (
    <View style={styles.wrapper}>
      {/* Subtle Ambient Aura behind the luxury capsule */}
      <Animated.View
        style={[
          styles.outerGlow,
          auraStyle,
          {
            backgroundColor: isRecovery ? 'rgba(232, 213, 181, 0.25)' : accentGlow,
            shadowColor: isRecovery ? '#E8D5B5' : accentColor,
          },
          Platform.OS === 'web' ? ({ filter: 'blur(26px)' } as any) : null,
        ]}
      />

      {/* High-End Frosted Glass Perfume / Meditation Capsule */}
      <View
        style={[
          styles.vesselShell,
          Platform.OS === 'web'
            ? ({
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                boxShadow:
                  'inset 0 0 20px rgba(255, 255, 255, 0.05), 0 18px 45px rgba(0, 0, 0, 0.45)',
              } as any)
            : null,
        ]}
      >
        {/* Vertical Rising/Sinking Liquid Fill */}
        <Animated.View style={[styles.liquidContainer, liquidFillStyle]}>
          <LinearGradient
            colors={resolvedLiquidColors}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Radiant Champagne-Mint Meniscus Surface Crest */}
          <Animated.View style={[styles.meniscusCrest, meniscusStyle]}>
            <LinearGradient
              colors={
                isRecovery
                  ? ['#FDE68A', '#E8D5B5']
                  : ['#E8D5B5', '#8AE3C3', '#5EEAD4']
              }
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={[
                styles.meniscusGlowBar,
                {
                  shadowColor: isRecovery ? '#FDE68A' : '#8AE3C3',
                },
              ]}
            />
          </Animated.View>
        </Animated.View>

        {/* Retention Pulsing Champagne / Aurora Core */}
        <Animated.View
          style={[
            styles.retentionCore,
            retentionCoreStyle,
            {
              backgroundColor: 'rgba(232, 213, 181, 0.22)',
              shadowColor: '#E8D5B5',
            },
            Platform.OS === 'web' ? ({ filter: 'blur(18px)' } as any) : null,
          ]}
          pointerEvents="none"
        />

        {/* Delicate Cylindrical Glass Edge Reflections */}
        <View style={styles.glassHighlight} pointerEvents="none" />
        <View style={styles.glassRightEdge} pointerEvents="none" />

        {/* Sleek Centered Typography Directly Inside Glass */}
        <View style={styles.hudContent} pointerEvents="none">
          <Animated.View style={animatedCounterStyle}>
            <Text
              style={[
                styles.primaryValue,
                isRetention && styles.retentionTimerGlow,
              ]}
            >
              {primaryText}
              {secondaryText ? (
                <Text style={styles.secondaryValue}>{secondaryText}</Text>
              ) : null}
            </Text>
          </Animated.View>

          <Text
            style={[
              styles.phaseLabel,
              {
                color: isRecovery
                  ? '#FDE68A'
                  : isRetention
                  ? NATURE_THEME.colors.champagneGold
                  : 'rgba(255, 255, 255, 0.65)',
              },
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
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: VESSEL_WIDTH + 48,
    height: VESSEL_HEIGHT + 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  outerGlow: {
    position: 'absolute',
    width: VESSEL_WIDTH + 16,
    height: VESSEL_HEIGHT + 8,
    borderRadius: VESSEL_RADIUS + 8,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 34,
    elevation: 10,
  },
  vesselShell: {
    width: VESSEL_WIDTH,
    height: VESSEL_HEIGHT,
    borderRadius: VESSEL_RADIUS,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.45,
    shadowRadius: 28,
    elevation: 12,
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
    top: -2,
    left: 0,
    right: 0,
    height: 6,
    alignItems: 'center',
  },
  meniscusGlowBar: {
    width: '94%',
    height: 3.5,
    borderRadius: 4,
    opacity: 0.95,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: 12,
    elevation: 6,
  },
  retentionCore: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 26,
  },
  glassHighlight: {
    position: 'absolute',
    top: 26,
    bottom: 26,
    left: 11,
    width: 5,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  glassRightEdge: {
    position: 'absolute',
    top: 34,
    bottom: 34,
    right: 9,
    width: 2,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  hudContent: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryValue: {
    fontSize: 40,
    fontWeight: '300',
    color: NATURE_THEME.colors.textPrimary,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
    textAlign: 'center',
    textShadowColor: 'rgba(8, 11, 16, 0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  retentionTimerGlow: {
    fontSize: 38,
    fontWeight: '400',
    color: '#F7F8FA',
    textShadowColor: 'rgba(232, 213, 181, 0.45)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },
  secondaryValue: {
    fontSize: 16,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.55)',
  },
  phaseLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: 6,
    textAlign: 'center',
    textShadowColor: 'rgba(8, 11, 16, 0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  instructionText: {
    fontSize: 10.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.58)',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 14,
    textShadowColor: 'rgba(8, 11, 16, 0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
});
