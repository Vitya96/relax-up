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
  RadialGradient,
  Stop,
  Path,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BreathingPattern, PhaseConfig } from '../types/breathing';
import { BREATHING_PATTERNS } from '../constants/patterns';
import { NATURE_THEME } from '../constants/theme';
import { safeHaptic } from '../utils/haptics';

const { width } = Dimensions.get('window');
const ORB_SIZE = Math.min(width * 0.72, 280);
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
  ambientEnabled,
  onToggleAmbient,
}) => {
  const accent = pattern.theme.accent;
  const accentGlow = pattern.theme.accentGlow;

  // Reanimated style for expanding halo aura
  const auraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathScale.value * 1.15 }],
    opacity: glowOpacity.value * 0.7,
  }));

  // Reanimated style for the main pulsing breathing orb
  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathScale.value }],
  }));

  // Animated SVG circle progress stroke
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
      {/* 1. Minimalist Technique Switcher Pills */}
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
                activeOpacity={0.8}
                onPress={() => handlePatternChange(p)}
                style={[
                  styles.techniquePill,
                  isSelected && {
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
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

      {/* 2. Visual Breathing Companion (Central Pulsing Orb) */}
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
            colors={['#17261F', '#0E1713', '#080E0B']}
            start={{ x: 0.1, y: 0.1 }}
            end={{ x: 0.9, y: 0.9 }}
            style={styles.orbInnerGradient}
          >
            {/* Subtle concentric translucent inner rings */}
            <View
              style={[
                styles.innerRing,
                { borderColor: accent, opacity: 0.2 },
              ]}
            />
            <View
              style={[
                styles.innerRingSmall,
                { borderColor: accent, opacity: 0.1 },
              ]}
            />
          </LinearGradient>
        </Animated.View>

        {/* SVG Circular Progress Track & Cap */}
        <View style={styles.svgOverlay} pointerEvents="none">
          <Svg width={ORB_SIZE} height={ORB_SIZE}>
            <Defs>
              <SvgLinearGradient id="breathStrokeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor={accent} stopOpacity="1" />
                <Stop offset="100%" stopColor="#D4AF37" stopOpacity="0.8" />
              </SvgLinearGradient>
            </Defs>

            {/* Inactive Track */}
            <Circle
              cx={ORB_SIZE / 2}
              cy={ORB_SIZE / 2}
              r={RADIUS}
              stroke="rgba(255, 255, 255, 0.06)"
              strokeWidth={STROKE_WIDTH}
              fill="transparent"
            />

            {/* Active Animated Progress Stroke */}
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

        {/* Synchronized Phase Text & Countdown HUD */}
        <View style={styles.hudContainer} pointerEvents="none">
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
              <Text style={styles.idlePrompt}>Натисніть для початку</Text>
            </>
          )}
        </View>
      </View>

      {/* 3. Minimalist Controls Row */}
      <View style={styles.controlsRow}>
        {/* Reset button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => {
            safeHaptic.selection(true);
            onReset();
          }}
          style={styles.subtleButton}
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
            styles.subtleButton,
            ambientEnabled && {
              borderColor: accent,
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
            },
          ]}
          accessibilityLabel="Перемкнути фоновий звук"
        >
          <Ionicons
            name={ambientEnabled ? 'leaf' : 'leaf-outline'}
            size={19}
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
              <Ionicons name="sparkles" size={12} color={accent} />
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
    paddingVertical: 12,
  },
  switcherContainer: {
    width: '100%',
    paddingVertical: 4,
  },
  switcherScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  techniquePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 7,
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
    marginVertical: 10,
  },
  haloAura: {
    position: 'absolute',
    width: ORB_SIZE * 0.84,
    height: ORB_SIZE * 0.84,
    borderRadius: (ORB_SIZE * 0.84) / 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 50,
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
    paddingHorizontal: 24,
  },
  phaseTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  timerNumber: {
    fontSize: 54,
    fontWeight: '200',
    color: NATURE_THEME.colors.textPrimary,
    lineHeight: 62,
    letterSpacing: -1,
  },
  phaseHint: {
    fontSize: 12,
    fontWeight: '400',
    color: NATURE_THEME.colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 180,
    lineHeight: 16,
  },
  idleSub: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  idleTitle: {
    fontSize: 19,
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
    paddingHorizontal: 32,
    marginVertical: 6,
    gap: 24,
  },
  subtleButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.55,
    shadowRadius: 18,
    elevation: 10,
  },
  playIconShift: {
    marginLeft: 4,
  },
  cardContainer: {
    width: '100%',
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  descriptionCard: {
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    borderRadius: NATURE_THEME.radius.lg,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardTitleWrap: {
    flex: 1,
  },
  cardTechniqueTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
    letterSpacing: 0.2,
  },
  cardTagline: {
    fontSize: 11.5,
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
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  cardDescriptionText: {
    fontSize: 12.5,
    fontWeight: '400',
    color: NATURE_THEME.colors.textSecondary,
    lineHeight: 18,
  },
  cycleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  cycleText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
});
