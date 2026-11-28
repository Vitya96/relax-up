import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useAnimatedProps,
  SharedValue,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BreathingPattern, PhaseConfig } from '../types/breathing';
import { BREATHING_PATTERNS } from '../constants/patterns';
import { NATURE_THEME } from '../constants/theme';
import { safeHaptic } from '../utils/haptics';

const { width, height } = Dimensions.get('window');
// Dynamically scale breathing orb relative to screen dimensions (ample breathing room on small/large devices)
const ORB_SIZE = Math.min(width * 0.60, height * 0.30, 250);
const STROKE_WIDTH = 3.5;
const RADIUS = (ORB_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface BreathingStageProps {
  pattern: BreathingPattern;
  onSelectPattern: (p: BreathingPattern) => void;
  isActive: boolean;
  onTogglePlayPause: () => void;
  onReset: () => void;
  currentPhaseConfig: PhaseConfig;
  phaseSecondsLeft: number;
  cycleCount: number;
  breathScale: SharedValue<number>;
  phaseProgress: SharedValue<number>;
  glowOpacity: SharedValue<number>;
  textOpacity: SharedValue<number>;
  ambientEnabled: boolean;
  onToggleAmbient: () => void;
}

export const BreathingStage: React.FC<BreathingStageProps> = ({
  pattern,
  onSelectPattern,
  isActive,
  onTogglePlayPause,
  onReset,
  currentPhaseConfig,
  phaseSecondsLeft,
  cycleCount,
  breathScale,
  phaseProgress,
  glowOpacity,
  textOpacity,
  ambientEnabled,
  onToggleAmbient,
}) => {
  const accent = pattern.theme.accent;
  const accentGlow = pattern.theme.accentGlow;

  // Reanimated style for expanding halo aura with soft micro-pulse
  const auraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathScale.value * 1.14 }],
    opacity: glowOpacity.value * 0.65,
  }));

  // Reanimated style for the main pulsing breathing orb
  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathScale.value }],
  }));

  // Reanimated style for smooth text countdown crossfade
  const animatedTextStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  // Animated SVG circle progress stroke filling/draining smoothly
  const animatedStrokeProps = useAnimatedProps(() => {
    const strokeDashoffset = CIRCUMFERENCE * (1 - phaseProgress.value);
    return {
      strokeDashoffset,
    };
  });

  const handlePatternChange = (p: BreathingPattern) => {
    if (p.id === pattern.id) return;
    safeHaptic.selection(true);
    onSelectPattern(p);
  };

  return (
    <View style={styles.container}>
      {/* 1. Minimalist Technique Switcher Pills (min 48px touch target) */}
      <View style={styles.switcherContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.switcherScroll}
        >
          {BREATHING_PATTERNS.map((p) => {
            const isSelected = p.id === pattern.id;
            return (
              <TouchableOpacity
                key={p.id}
                activeOpacity={0.78}
                onPress={() => handlePatternChange(p)}
                style={[
                  styles.techniquePill,
                  isSelected && {
                    backgroundColor: 'rgba(255, 255, 255, 0.09)',
                    borderColor: p.theme.accent,
                  },
                ]}
              >
                {isSelected && (
                  <View
                    style={[
                      styles.pillDot,
                      { backgroundColor: p.theme.accent },
                    ]}
                  />
                )}
                <Text
                  style={[
                    styles.pillText,
                    {
                      color: isSelected ? NATURE_THEME.colors.textPrimary : NATURE_THEME.colors.textSecondary,
                    },
                    isSelected && styles.pillTextActive,
                  ]}
                >
                  {p.name}
                </Text>
                <Text
                  style={[
                    styles.pillRatio,
                    {
                      color: isSelected ? p.theme.accent : NATURE_THEME.colors.textMuted,
                    },
                  ]}
                >
                  {p.ratio}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 2. Visual Breathing Companion (Continuous Smooth Physics-based Orb) */}
      <View style={styles.orbWrapper}>
        {/* Glowing Aura Halo */}
        <Animated.View
          style={[
            styles.haloAura,
            {
              backgroundColor: accentGlow,
              shadowColor: accent,
            },
            auraStyle,
          ]}
        />

        {/* Central Breathing Orb */}
        <Animated.View style={[styles.orbBody, orbStyle]}>
          <LinearGradient
            colors={['#182820', '#0E1713', '#080E0B']}
            start={{ x: 0.1, y: 0.1 }}
            end={{ x: 0.9, y: 0.9 }}
            style={styles.orbInnerGradient}
          >
            {/* Concentric subtle rings */}
            <View
              style={[
                styles.innerRing,
                { borderColor: accent, opacity: 0.22 },
              ]}
            />
            <View
              style={[
                styles.innerRingSmall,
                { borderColor: accent, opacity: 0.12 },
              ]}
            />
          </LinearGradient>
        </Animated.View>

        {/* SVG Smooth Continuous Progress Ring */}
        <View style={styles.svgOverlay} pointerEvents="none">
          <Svg width={ORB_SIZE} height={ORB_SIZE}>
            <Defs>
              <SvgLinearGradient id="breathStrokeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor={accent} stopOpacity="1" />
                <Stop offset="100%" stopColor="#D4AF37" stopOpacity="0.85" />
              </SvgLinearGradient>
            </Defs>

            {/* Inactive Track */}
            <Circle
              cx={ORB_SIZE / 2}
              cy={ORB_SIZE / 2}
              r={RADIUS}
              stroke="rgba(255, 255, 255, 0.07)"
              strokeWidth={STROKE_WIDTH}
              fill="transparent"
            />

            {/* Active Real-Time Smooth Progress Stroke */}
            {isActive && (
              <AnimatedCircle
                cx={ORB_SIZE / 2}
                cy={ORB_SIZE / 2}
                r={RADIUS}
                stroke="url(#breathStrokeGrad)"
                strokeWidth={STROKE_WIDTH}
                fill="transparent"
                strokeDasharray={CIRCUMFERENCE}
                animatedProps={animatedStrokeProps}
                strokeLinecap="round"
                rotation="-90"
                origin={`${ORB_SIZE / 2}, ${ORB_SIZE / 2}`}
              />
            )}
          </Svg>
        </View>

        {/* Synchronized Phase Text & Countdown HUD with Soft Crossfade */}
        <Animated.View style={[styles.hudContainer, animatedTextStyle]} pointerEvents="none">
          {isActive ? (
            <>
              <Text style={[styles.phaseTitle, { color: accent }]}>
                {currentPhaseConfig.label}
              </Text>
              <Text style={styles.timerNumber}>{phaseSecondsLeft}</Text>
              <Text style={styles.phaseHint} numberOfLines={2}>
                {currentPhaseConfig.instruction}
              </Text>
            </>
          ) : (
            <>
              <Text style={[styles.idleSub, { color: NATURE_THEME.colors.textMuted }]}>
                {pattern.ratio}
              </Text>
              <Text style={[styles.idleTitle, { color: accent }]}>
                {pattern.name}
              </Text>
              <Text style={styles.idlePrompt}>Торкніться для початку</Text>
            </>
          )}
        </Animated.View>
      </View>

      {/* 3. Minimalist Controls Row (min 48px touch targets) */}
      <View style={styles.controlsRow}>
        {/* Reset button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => {
            safeHaptic.selection(true);
            onReset();
          }}
          style={styles.actionButton}
          accessibilityLabel="Скинути таймер"
        >
          <Ionicons name="refresh-outline" size={20} color={NATURE_THEME.colors.textSecondary} />
        </TouchableOpacity>

        {/* Master Play / Pause Button with Ambient Glow */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            safeHaptic.selection(true);
            onTogglePlayPause();
          }}
          style={[
            styles.playButton,
            {
              backgroundColor: accent,
              shadowColor: accent,
            },
          ]}
          accessibilityLabel={isActive ? 'Пауза' : 'Почати дихання'}
        >
          <Ionicons
            name={isActive ? 'pause' : 'play'}
            size={32}
            color="#0B110D"
            style={isActive ? undefined : styles.playIconShift}
          />
        </TouchableOpacity>

        {/* Sound Ambience Toggle Button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onToggleAmbient}
          style={[
            styles.actionButton,
            ambientEnabled && {
              borderColor: accent,
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
            },
          ]}
          accessibilityLabel="Перемкнути фоновий звук"
        >
          <Ionicons
            name={ambientEnabled ? 'leaf' : 'leaf-outline'}
            size={20}
            color={ambientEnabled ? accent : NATURE_THEME.colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* 4. Elegant Lower Glassmorphic Description Card */}
      <View style={styles.cardContainer}>
        <View style={styles.descriptionCard}>
          <View style={styles.cardTopRow}>
            <View style={styles.cardTitleWrap}>
              <Text style={styles.cardTechniqueTitle}>{pattern.name}</Text>
              <Text style={[styles.cardTagline, { color: accent }]}>{pattern.tagline}</Text>
            </View>
            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor: pattern.theme.badgeBg,
                  borderColor: pattern.theme.accent,
                },
              ]}
            >
              <Text style={[styles.badgeText, { color: pattern.theme.badgeText }]}>
                {pattern.badge}
              </Text>
            </View>
          </View>

          <Text style={styles.cardDescriptionText}>
            {pattern.description}
          </Text>

          {/* Cycle counter chip if active */}
          {isActive && (
            <View style={styles.cycleChip}>
              <Ionicons name="sparkles" size={13} color={accent} />
              <Text style={[styles.cycleText, { color: NATURE_THEME.colors.textSecondary }]}>
                Завершено циклів: <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{cycleCount}</Text>
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  switcherContainer: {
    width: '100%',
    paddingVertical: 2,
  },
  switcherScroll: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  techniquePill: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    gap: 6,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontSize: 12.5,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  pillTextActive: {
    fontWeight: '700',
  },
  pillRatio: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 2,
  },
  orbWrapper: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  haloAura: {
    position: 'absolute',
    width: ORB_SIZE * 0.84,
    height: ORB_SIZE * 0.84,
    borderRadius: (ORB_SIZE * 0.84) / 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 45,
    elevation: 15,
  },
  orbBody: {
    width: ORB_SIZE * 0.82,
    height: ORB_SIZE * 0.82,
    borderRadius: (ORB_SIZE * 0.82) / 2,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  orbInnerGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRing: {
    position: 'absolute',
    width: '84%',
    height: '84%',
    borderRadius: 9999,
    borderWidth: 1,
  },
  innerRingSmall: {
    position: 'absolute',
    width: '68%',
    height: '68%',
    borderRadius: 9999,
    borderWidth: 1,
  },
  svgOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  hudContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  phaseTitle: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  timerNumber: {
    fontSize: 50,
    fontWeight: '200',
    color: NATURE_THEME.colors.textPrimary,
    lineHeight: 58,
    letterSpacing: -1,
  },
  phaseHint: {
    fontSize: 11.5,
    fontWeight: '400',
    color: NATURE_THEME.colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
    maxWidth: 170,
    lineHeight: 15,
  },
  idleSub: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  idleTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  idlePrompt: {
    fontSize: 12,
    fontWeight: '400',
    color: NATURE_THEME.colors.textSecondary,
    marginTop: 6,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 24,
    marginVertical: 4,
    gap: 28,
  },
  actionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.55,
    shadowRadius: 16,
    elevation: 10,
  },
  playIconShift: {
    marginLeft: 3,
  },
  cardContainer: {
    width: '100%',
    paddingHorizontal: 16,
    marginBottom: 2,
  },
  descriptionCard: {
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    borderRadius: NATURE_THEME.radius.lg,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  cardTitleWrap: {
    flex: 1,
  },
  cardTechniqueTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
    letterSpacing: 0.2,
  },
  cardTagline: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: NATURE_THEME.radius.pill,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  cardDescriptionText: {
    fontSize: 12,
    fontWeight: '400',
    color: NATURE_THEME.colors.textSecondary,
    lineHeight: 17,
  },
  cycleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  cycleText: {
    fontSize: 11,
    fontWeight: '500',
  },
});
