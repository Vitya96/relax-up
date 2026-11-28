import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useAnimatedProps,
  SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { PhaseConfig, PatternTheme } from '../types/breathing';

const { width } = Dimensions.get('window');
const CIRCLE_SIZE = Math.min(width * 0.76, 310);
const STROKE_WIDTH = 4;
const RADIUS = (CIRCLE_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface BreathingCircleProps {
  phaseConfig: PhaseConfig;
  secondsLeft: number;
  isActive: boolean;
  theme: PatternTheme;
  breathScale: SharedValue<number>;
  phaseProgress: SharedValue<number>;
  glowOpacity: SharedValue<number>;
}

export const BreathingCircle: React.FC<BreathingCircleProps> = ({
  phaseConfig,
  secondsLeft,
  isActive,
  theme,
  breathScale,
  phaseProgress,
  glowOpacity,
}) => {
  // Reanimated style for the outer expanding aura
  const auraStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: breathScale.value * 1.18 }],
      opacity: glowOpacity.value * 0.4,
    };
  });

  // Reanimated style for the main breathing orb
  const orbStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: breathScale.value }],
    };
  });

  // Animated SVG circle progress stroke
  const animatedStrokeProps = useAnimatedProps(() => {
    // Progress starts at 0 and grows to 1
    const strokeDashoffset = CIRCUMFERENCE * (1 - phaseProgress.value);
    return {
      strokeDashoffset,
    };
  });

  return (
    <View style={styles.container}>
      {/* Outer ambient glow ring */}
      <Animated.View
        style={[
          styles.ambientAura,
          {
            backgroundColor: theme.primaryGlow,
            shadowColor: theme.primaryGlow,
          },
          auraStyle,
        ]}
      />

      {/* Main expanding breathing orb */}
      <Animated.View style={[styles.orbContainer, orbStyle]}>
        <LinearGradient
          colors={[theme.cardBg, theme.primaryMuted, theme.bgDark]}
          start={{ x: 0.1, y: 0.1 }}
          end={{ x: 0.9, y: 0.9 }}
          style={styles.orbGradient}
        >
          {/* Subtle concentric inner rim */}
          <View
            style={[
              styles.innerRim,
              { borderColor: theme.primaryGlow, opacity: 0.25 },
            ]}
          />
        </LinearGradient>
      </Animated.View>

      {/* SVG Circular Progress Track & Ring */}
      <View style={styles.svgContainer} pointerEvents="none">
        <Svg width={CIRCLE_SIZE} height={CIRCLE_SIZE}>
          <Defs>
            <SvgLinearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={theme.accentSoft} stopOpacity="1" />
              <Stop offset="100%" stopColor={theme.primaryGlow} stopOpacity="0.75" />
            </SvgLinearGradient>
          </Defs>

          {/* Background Track */}
          <Circle
            cx={CIRCLE_SIZE / 2}
            cy={CIRCLE_SIZE / 2}
            r={RADIUS}
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth={STROKE_WIDTH}
            fill="transparent"
          />

          {/* Animated Phase Progress Stroke */}
          {isActive && (
            <AnimatedCircle
              cx={CIRCLE_SIZE / 2}
              cy={CIRCLE_SIZE / 2}
              r={RADIUS}
              stroke="url(#progressGrad)"
              strokeWidth={STROKE_WIDTH}
              fill="transparent"
              strokeDasharray={CIRCUMFERENCE}
              animatedProps={animatedStrokeProps}
              strokeLinecap="round"
              rotation="-90"
              origin={`${CIRCLE_SIZE / 2}, ${CIRCLE_SIZE / 2}`}
            />
          )}
        </Svg>
      </View>

      {/* Center Text HUD */}
      <View style={styles.textContainer} pointerEvents="none">
        {isActive ? (
          <>
            <Text style={[styles.phaseLabel, { color: theme.accentSoft }]}>
              {phaseConfig.label.toUpperCase()}
            </Text>
            <Text style={styles.timerNumber}>{secondsLeft}</Text>
            <Text style={[styles.phaseInstruction, { color: theme.textSecondary }]} numberOfLines={2}>
              {phaseConfig.instruction}
            </Text>
          </>
        ) : (
          <>
            <Text style={[styles.readySubtitle, { color: theme.textSecondary }]}>READY TO BREATHE</Text>
            <Text style={[styles.phaseLabelIdle, { color: theme.primaryGlow }]}>Begin</Text>
            <Text style={[styles.tapPrompt, { color: theme.textSecondary }]}>
              Tap play to start
            </Text>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 18,
  },
  ambientAura: {
    position: 'absolute',
    width: CIRCLE_SIZE * 0.85,
    height: CIRCLE_SIZE * 0.85,
    borderRadius: (CIRCLE_SIZE * 0.85) / 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 55,
    elevation: 20,
  },
  orbContainer: {
    width: CIRCLE_SIZE * 0.8,
    height: CIRCLE_SIZE * 0.8,
    borderRadius: (CIRCLE_SIZE * 0.8) / 2,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  orbGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRim: {
    width: '88%',
    height: '88%',
    borderRadius: 9999,
    borderWidth: 1.5,
  },
  svgContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  textContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  phaseLabel: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 3,
    marginBottom: 4,
  },
  timerNumber: {
    fontSize: 58,
    fontWeight: '200',
    color: '#FFFFFF',
    letterSpacing: -1,
    lineHeight: 66,
  },
  phaseInstruction: {
    fontSize: 12.5,
    fontWeight: '400',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 17,
    maxWidth: 200,
  },
  readySubtitle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2,
    marginBottom: 8,
  },
  phaseLabelIdle: {
    fontSize: 34,
    fontWeight: '300',
    letterSpacing: 2,
  },
  tapPrompt: {
    fontSize: 13,
    fontWeight: '400',
    marginTop: 8,
    letterSpacing: 0.5,
  },
});
