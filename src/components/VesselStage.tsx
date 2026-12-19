import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Platform,
  Pressable,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
  SharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { NATURE_THEME } from '../constants/theme';

const { height } = Dimensions.get('window');

export const VESSEL_WIDTH = 152;
export const VESSEL_HEIGHT = Math.min(Math.max(height * 0.27, 198), 260);
export const VESSEL_RADIUS = 48;

interface SpeakingWaveProps {
  active: boolean;
}

const SpeakingWaveIndicator: React.FC<SpeakingWaveProps> = ({ active }) => {
  const b1 = useSharedValue(0.35);
  const b2 = useSharedValue(0.55);
  const b3 = useSharedValue(0.85);
  const b4 = useSharedValue(0.55);
  const b5 = useSharedValue(0.35);

  useEffect(() => {
    const animateBar = (sv: SharedValue<number>, min: number, max: number, delayMs: number, dur: number) => {
      sv.set(
        withDelay(
          delayMs,
          withRepeat(
            withSequence(
              withTiming(max, { duration: dur, easing: Easing.inOut(Easing.sin) }),
              withTiming(min, { duration: dur, easing: Easing.inOut(Easing.sin) })
            ),
            -1,
            true
          )
        )
      );
    };

    animateBar(b1, 0.3, 0.75, 0, 520);
    animateBar(b2, 0.4, 0.95, 110, 460);
    animateBar(b3, 0.5, 1.0, 210, 420);
    animateBar(b4, 0.4, 0.95, 140, 480);
    animateBar(b5, 0.3, 0.75, 60, 540);
  }, [b1, b2, b3, b4, b5]);

  const s1 = useAnimatedStyle(() => ({ height: 8 + b1.value * 24, opacity: active ? 0.9 : 0 }));
  const s2 = useAnimatedStyle(() => ({ height: 8 + b2.value * 28, opacity: active ? 0.95 : 0 }));
  const s3 = useAnimatedStyle(() => ({ height: 8 + b3.value * 34, opacity: active ? 1 : 0 }));
  const s4 = useAnimatedStyle(() => ({ height: 8 + b4.value * 28, opacity: active ? 0.95 : 0 }));
  const s5 = useAnimatedStyle(() => ({ height: 8 + b5.value * 24, opacity: active ? 0.9 : 0 }));

  if (!active) return null;

  return (
    <View style={waveStyles.row}>
      <Animated.View style={[waveStyles.bar, s1, { backgroundColor: '#A3D5E4' }]} />
      <Animated.View style={[waveStyles.bar, s2, { backgroundColor: '#88C0D0' }]} />
      <Animated.View style={[waveStyles.bar, s3, { backgroundColor: '#ECEFF4' }]} />
      <Animated.View style={[waveStyles.bar, s4, { backgroundColor: '#88C0D0' }]} />
      <Animated.View style={[waveStyles.bar, s5, { backgroundColor: '#A3D5E4' }]} />
    </View>
  );
};

const waveStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 44,
    marginBottom: 8,
  },
  bar: {
    width: 4,
    borderRadius: 3,
  },
});

interface VesselStageProps {
  liquidLevel: SharedValue<number>;
  glowOpacity: SharedValue<number>;
  counterScale?: SharedValue<number>;
  accentColor: string;
  accentGlow: string;
  isRetention?: boolean;
  isRecovery?: boolean;
  isSpeaking?: boolean;
  primaryText: string;
  secondaryText?: string;
  phaseLabel: string;
  instructionText?: string;
  liquidColors?: [string, string, string];
  interactiveHoldEnabled?: boolean;
  isHoldingVessel?: boolean;
  onHoldStart?: () => void;
  onHoldEnd?: () => void;
}

export const VesselStage: React.FC<VesselStageProps> = ({
  liquidLevel,
  glowOpacity,
  counterScale,
  accentColor,
  accentGlow,
  isRetention = false,
  isRecovery = false,
  isSpeaking = false,
  primaryText,
  secondaryText,
  phaseLabel,
  instructionText,
  liquidColors,
  interactiveHoldEnabled = false,
  isHoldingVessel = false,
  onHoldStart,
  onHoldEnd,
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
    opacity: isRetention || isSpeaking ? corePulseOpacity.value : 0,
  }));

  const animatedCounterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: counterScale ? counterScale.value : 1 }],
  }));

  const resolvedLiquidColors: [string, string, string] =
    liquidColors ||
    (isRecovery
      ? ['#E5C88A', '#5E81AC', '#16324A']
      : ['#A3D5E4', '#3B6E8C', '#16324A']);

  const webPointerHandlers =
    interactiveHoldEnabled && Platform.OS === 'web'
      ? ({
          onPointerDown: (e: any) => {
            if (typeof e?.preventDefault === 'function') e.preventDefault();
            try {
              if (
                e?.currentTarget &&
                typeof e.currentTarget.setPointerCapture === 'function' &&
                e?.pointerId != null
              ) {
                e.currentTarget.setPointerCapture(e.pointerId);
              }
            } catch {}
            onHoldStart?.();
          },
          onPointerUp: () => onHoldEnd?.(),
          onPointerCancel: () => onHoldEnd?.(),
          onPointerLeave: () => onHoldEnd?.(),
          onContextMenu: (e: any) => {
            if (typeof e?.preventDefault === 'function') e.preventDefault();
          },
        } as any)
      : {};

  const interactiveWebStyles =
    interactiveHoldEnabled && Platform.OS === 'web'
      ? ({
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
          touchAction: 'none',
          cursor: 'pointer',
        } as any)
      : null;

  const vesselContent = (
    <View
      style={[
        styles.vesselShell,
        isHoldingVessel && {
          borderColor: 'rgba(163, 213, 228, 0.58)',
        },
        Platform.OS === 'web'
          ? ({
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              boxShadow:
                'inset 0 0 20px rgba(255, 255, 255, 0.05), 0 18px 45px rgba(0, 0, 0, 0.45)',
            } as any)
          : null,
        interactiveWebStyles,
      ]}
      {...webPointerHandlers}
    >
      {/* Vertical Rising/Sinking Liquid Fill */}
      <Animated.View
        pointerEvents="none"
        style={[styles.liquidContainer, liquidFillStyle]}
      >
        <LinearGradient
          colors={resolvedLiquidColors}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Radiant Glacial Frost Meniscus Surface Crest */}
        <Animated.View style={[styles.meniscusCrest, meniscusStyle]}>
          <LinearGradient
            colors={
              isRecovery
                ? ['#E5C88A', '#ECEFF4']
                : ['#ECEFF4', '#A3D5E4', '#88C0D0']
            }
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[
              styles.meniscusGlowBar,
              {
                shadowColor: isRecovery ? '#E5C88A' : '#A3D5E4',
              },
            ]}
          />
        </Animated.View>
      </Animated.View>

      {/* Retention / Voice Instruction Pulsing Core */}
      <Animated.View
        style={[
          styles.retentionCore,
          retentionCoreStyle,
          {
            backgroundColor: 'rgba(136, 192, 208, 0.24)',
            shadowColor: '#88C0D0',
          },
          Platform.OS === 'web' ? ({ filter: 'blur(18px)' } as any) : null,
        ]}
        pointerEvents="none"
      />

      {/* Delicate Cylindrical Glass Edge Reflections */}
      <View style={styles.glassHighlight} pointerEvents="none" />
      <View style={styles.glassRightEdge} pointerEvents="none" />

      {/* Sleek Centered Typography & Voice Wave Inside Glass */}
      <View style={styles.hudContent} pointerEvents="none">
        {isSpeaking ? (
          <SpeakingWaveIndicator active={isSpeaking} />
        ) : (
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
        )}

        <Text
          style={[
            styles.phaseLabel,
            {
              color: isRecovery
                ? '#E5C88A'
                : isRetention || isSpeaking
                ? '#A3D5E4'
                : 'rgba(236, 239, 244, 0.70)',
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
  );

  return (
    <View
      style={[styles.wrapper, interactiveWebStyles]}
      pointerEvents={interactiveHoldEnabled ? 'auto' : 'none'}
    >
      {/* Subtle Ambient Aura behind the luxury capsule */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.outerGlow,
          auraStyle,
          {
            backgroundColor: isRecovery
              ? 'rgba(229, 200, 138, 0.24)'
              : isSpeaking
              ? 'rgba(136, 192, 208, 0.26)'
              : accentGlow,
            shadowColor: isRecovery ? '#E5C88A' : isSpeaking ? '#88C0D0' : accentColor,
          },
          Platform.OS === 'web' ? ({ filter: 'blur(26px)' } as any) : null,
        ]}
      />

      {/* High-End Frosted Glass Perfume / Meditation Capsule */}
      {interactiveHoldEnabled && Platform.OS !== 'web' ? (
        <Pressable
          onPressIn={() => onHoldStart?.()}
          onPressOut={() => onHoldEnd?.()}
          accessibilityRole="button"
          accessibilityLabel="Затисни для вдиху"
        >
          {vesselContent}
        </Pressable>
      ) : (
        vesselContent
      )}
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
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1.5,
    borderColor: 'rgba(136, 192, 208, 0.28)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1722',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.5,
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
    color: '#ECEFF4',
    textShadowColor: 'rgba(136, 192, 208, 0.50)',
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
