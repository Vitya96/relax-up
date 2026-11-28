import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useAnimatedProps,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BreathingPattern } from '../types/breathing';
import { BREATHING_PATTERNS } from '../constants/patterns';
import { NATURE_THEME } from '../constants/theme';
import { safeHaptic } from '../utils/haptics';
import {
  useWimHofEngine,
  TOTAL_BREATHS_PER_ROUND,
  RETENTION_TARGET_OPTIONS,
} from '../hooks/useWimHofEngine';
import { RetentionTarget } from '../types/wimHof';

const { width, height } = Dimensions.get('window');
// Responsive orb sizing tuned for mobile screens to avoid scrolling
const ORB_SIZE = Math.min(width * 0.58, height * 0.28, 230);
const STROKE_WIDTH = 5;
const RADIUS = (ORB_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

interface WimHofStageProps {
  currentPattern: BreathingPattern;
  onSelectPattern: (p: BreathingPattern) => void;
  ambientEnabled: boolean;
  onToggleAmbient: () => void;
}

export const WimHofStage: React.FC<WimHofStageProps> = ({
  currentPattern,
  onSelectPattern,
  ambientEnabled,
  onToggleAmbient,
}) => {
  const {
    totalRounds,
    currentRound,
    phase,
    breathCount,
    breathSubPhase,
    activeTarget,
    selectedTarget,
    retentionSecondsLeft,
    retentionElapsedSeconds,
    recoverySecondsLeft,
    roundHistory,
    restSecondsLeft,
    breathScale,
    phaseProgress,
    glowOpacity,
    starlightRotation,
    setTotalRounds,
    handleSelectRetentionTarget,
    stopRetention,
    advanceToNextRound,
    togglePlayPause,
    resetSession,
  } = useWimHofEngine();

  // Ice & Celestial aesthetic palette
  const accent = '#2B6CB0'; // Electric ice blue
  const accentGlow = 'rgba(144, 205, 244, 0.75)';
  const warmSunlight = '#E0B075';
  const warmGlow = 'rgba(224, 176, 117, 0.85)';

  // Expanding halo aura
  const auraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathScale.value * 1.15 }],
    opacity: glowOpacity.value * 0.75,
  }));

  // Pulsing central orb
  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathScale.value }],
  }));

  // Celestial starlight rotation during retention
  const starlightStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${starlightRotation.value}deg` }],
    opacity: phase === 'retention' ? 0.9 : 0,
  }));

  // SVG circular progress stroke
  const animatedStrokeProps = useAnimatedProps(() => {
    const strokeDashoffset = CIRCUMFERENCE * (1 - phaseProgress.value);
    return {
      strokeDashoffset,
    };
  });

  const handlePatternChange = (p: BreathingPattern) => {
    if (p.id === currentPattern.id) return;
    safeHaptic.selection(true);
    resetSession();
    onSelectPattern(p);
  };

  const cycleTotalRounds = () => {
    if (phase !== 'idle') return;
    safeHaptic.selection(true);
    setTotalRounds((prev) => (prev % 5) + 1);
  };

  return (
    <View style={styles.container}>
      {/* 1. Technique Switcher Pills */}
      <View style={styles.switcherContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.switcherScroll}
        >
          {BREATHING_PATTERNS.map((p) => {
            const isSelected = p.id === currentPattern.id;
            return (
              <TouchableOpacity
                key={p.id}
                activeOpacity={0.78}
                onPress={() => handlePatternChange(p)}
                style={[
                  styles.techniquePill,
                  isSelected && {
                    backgroundColor: 'rgba(255, 255, 255, 0.92)',
                    borderColor: p.theme.accent,
                    shadowColor: p.theme.accent,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.25,
                    shadowRadius: 8,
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
                      color: isSelected
                        ? NATURE_THEME.colors.textPrimary
                        : NATURE_THEME.colors.textSecondary,
                    },
                    isSelected && styles.pillTextActive,
                  ]}
                >
                  {p.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 2. Round Header & Phase Tagline */}
      <View style={styles.roundHeaderRow}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={cycleTotalRounds}
          style={styles.roundChip}
        >
          <Ionicons name="layers-outline" size={13} color={accent} />
          <Text style={styles.roundChipText}>
            Раунд {currentRound} із {totalRounds}
          </Text>
          {phase === 'idle' && (
            <Ionicons name="chevron-forward" size={11} color={NATURE_THEME.colors.textMuted} />
          )}
        </TouchableOpacity>

        {/* Phase Badge */}
        <View style={styles.phaseBadge}>
          <Text style={[styles.phaseStatusText, { color: accent }]}>
            {phase === 'idle' && 'Готовий до старту'}
            {phase === 'hyperventilation' && `Вдих / Видих (${breathCount}/30)`}
            {phase === 'retention' && (activeTarget > 0 ? `Затримка ${formatTime(activeTarget)}` : 'Вільна затримка')}
            {phase === 'recovery' && 'Відновлення (15с)'}
            {phase === 'roundSummary' && `Перепочинок ${restSecondsLeft}с`}
            {phase === 'sessionComplete' && 'Сесія завершена'}
          </Text>
        </View>
      </View>

      {/* 3. Target Retention Selector Pills (Interactive before starting) */}
      {phase === 'idle' && (
        <View style={styles.retentionSelectorContainer}>
          <Text style={styles.retentionSelectorTitle}>Цільова затримка дихання:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.retentionScroll}
          >
            {RETENTION_TARGET_OPTIONS.map((opt) => {
              const isSelected =
                selectedTarget !== null
                  ? selectedTarget === opt.value
                  : opt.value === activeTarget;
              return (
                <TouchableOpacity
                  key={opt.label}
                  activeOpacity={0.75}
                  onPress={() => handleSelectRetentionTarget(opt.value)}
                  style={[
                    styles.retentionTargetPill,
                    isSelected && styles.retentionTargetPillActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.retentionTargetText,
                      isSelected && styles.retentionTargetTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* 4. Central Breathing Visualizer Orb */}
      <View style={styles.orbWrapper}>
        {/* Hypnotic Pulsating Halo Aura */}
        <Animated.View
          style={[
            styles.haloAura,
            auraStyle,
            {
              backgroundColor: phase === 'recovery' ? warmGlow : accentGlow,
              shadowColor: phase === 'recovery' ? warmSunlight : accent,
            },
          ]}
        />

        {/* Rotating Starlight Shimmer for Phase 2 Retention */}
        <Animated.View style={[styles.starlightContainer, starlightStyle]}>
          <Svg width={ORB_SIZE + 24} height={ORB_SIZE + 24} viewBox={`0 0 ${ORB_SIZE + 24} ${ORB_SIZE + 24}`}>
            <Circle
              cx={(ORB_SIZE + 24) / 2}
              cy={(ORB_SIZE + 24) / 2}
              r={(ORB_SIZE + 10) / 2}
              stroke="rgba(255, 255, 255, 0.85)"
              strokeWidth="2"
              strokeDasharray="4 16"
              fill="none"
            />
            <Circle
              cx={(ORB_SIZE + 24) / 2}
              cy={(ORB_SIZE + 24) / 2}
              r={(ORB_SIZE + 18) / 2}
              stroke="rgba(144, 205, 244, 0.55)"
              strokeWidth="1.5"
              strokeDasharray="2 24"
              fill="none"
            />
          </Svg>
        </Animated.View>

        {/* Dynamic Breathing Orb */}
        <Animated.View style={[styles.orbBody, orbStyle]}>
          <LinearGradient
            colors={
              phase === 'recovery'
                ? ['#FFF9F2', '#FDE68A', '#F59E0B']
                : ['#FFFFFF', '#EBF8FF', '#BEE3F8']
            }
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={styles.orbInnerGradient}
          >
            {/* Concentric Subtle Rings */}
            <View
              style={[
                styles.innerRing,
                {
                  borderColor:
                    phase === 'recovery'
                      ? 'rgba(217, 119, 6, 0.25)'
                      : 'rgba(43, 108, 176, 0.20)',
                },
              ]}
            />
            <View
              style={[
                styles.innerRingSmall,
                {
                  borderColor:
                    phase === 'recovery'
                      ? 'rgba(217, 119, 6, 0.15)'
                      : 'rgba(43, 108, 176, 0.12)',
                },
              ]}
            />
          </LinearGradient>
        </Animated.View>

        {/* SVG Circular Countdown / Progress Ring */}
        <Svg
          width={ORB_SIZE}
          height={ORB_SIZE}
          style={styles.svgOverlay}
        >
          <Defs>
            <SvgLinearGradient id="wimHofGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop
                offset="0%"
                stopColor={phase === 'recovery' ? '#F59E0B' : '#63B3ED'}
              />
              <Stop
                offset="100%"
                stopColor={phase === 'recovery' ? '#D97706' : '#2B6CB0'}
              />
            </SvgLinearGradient>
          </Defs>

          {/* Background Track */}
          <Circle
            cx={ORB_SIZE / 2}
            cy={ORB_SIZE / 2}
            r={RADIUS}
            stroke="rgba(255, 255, 255, 0.55)"
            strokeWidth={STROKE_WIDTH}
            fill="none"
          />

          {/* Animated Progress Stroke */}
          <AnimatedCircle
            cx={ORB_SIZE / 2}
            cy={ORB_SIZE / 2}
            r={RADIUS}
            stroke="url(#wimHofGradient)"
            strokeWidth={STROKE_WIDTH}
            strokeDasharray={CIRCUMFERENCE}
            animatedProps={animatedStrokeProps}
            strokeLinecap="round"
            fill="none"
            transform={`rotate(-90 ${ORB_SIZE / 2} ${ORB_SIZE / 2})`}
          />
        </Svg>

        {/* Heads-Up Display (HUD) Content inside Orb */}
        <View style={styles.hudContainer}>
          {/* 1. Idle State */}
          {phase === 'idle' && (
            <>
              <Text style={[styles.hudSubtitle, { color: accent }]}>
                МЕТОД ВІМА ХОФА
              </Text>
              <Text style={styles.hudMainTitle}>30 циклів</Text>
              <Text style={styles.hudInstruction}>
                {activeTarget > 0
                  ? `Затримка: ${formatTime(activeTarget)}`
                  : 'Вільний режим затримки'}
              </Text>
            </>
          )}

          {/* 2. Hyperventilation Phase (30 Breaths) */}
          {phase === 'hyperventilation' && (
            <>
              <Text style={styles.hudBreathCount}>
                {breathCount}
                <Text style={styles.hudBreathTotal}> / {TOTAL_BREATHS_PER_ROUND}</Text>
              </Text>
              <Text style={[styles.hudSubPhaseLabel, { color: accent }]}>
                {breathSubPhase === 'inhale' ? 'Глибокий вдих' : 'Вільний видих'}
              </Text>
              <Text style={styles.hudInstruction}>
                {breathSubPhase === 'inhale' ? 'Наповніть живіт і груди' : 'Відпустіть повітря'}
              </Text>
            </>
          )}

          {/* 3. Retention Phase (Breath Hold on Exhale) */}
          {phase === 'retention' && (
            <>
              <Text style={styles.hudRetentionTimer}>
                {activeTarget > 0
                  ? formatTime(retentionSecondsLeft)
                  : formatTime(retentionElapsedSeconds)}
              </Text>
              <Text style={[styles.hudSubPhaseLabel, { color: accent }]}>
                Затримка
              </Text>
              <Text style={styles.hudInstruction}>
                Розслабте тіло та розум
              </Text>
            </>
          )}

          {/* 4. Recovery Breath Phase (15s Hold on full inhale) */}
          {phase === 'recovery' && (
            <>
              <Text style={[styles.hudStopwatchText, { color: '#B45309' }]}>
                {recoverySecondsLeft}
                <Text style={styles.hudSecondsUnit}>с</Text>
              </Text>
              <Text style={[styles.hudSubPhaseLabel, { color: '#B45309' }]}>
                Вдих та затримка
              </Text>
              <Text style={styles.hudInstruction}>
                Глибокий вдих на повні легені
              </Text>
            </>
          )}

          {/* 5. Round Summary Intermission */}
          {phase === 'roundSummary' && (
            <>
              <Text style={styles.hudSummaryTime}>
                {formatTime(
                  roundHistory[roundHistory.length - 1]?.retentionSeconds || 0
                )}
              </Text>
              <Text style={[styles.hudSubPhaseLabel, { color: accent }]}>
                Раунд {currentRound} виконано
              </Text>
              <Text style={styles.hudInstruction}>
                Наступний запуск через {restSecondsLeft}с
              </Text>
            </>
          )}

          {/* 6. Session Complete */}
          {phase === 'sessionComplete' && (
            <>
              <Ionicons name="sparkles" size={32} color={accent} style={{ marginBottom: 4 }} />
              <Text style={styles.hudMainTitle}>Блискуче!</Text>
              <Text style={styles.hudInstruction}>
                {totalRounds} раунди завершено
              </Text>
            </>
          )}
        </View>
      </View>

      {/* 5. Dynamic Action Controls (Thumb Reachable) */}
      <View style={styles.actionContainer}>
        {/* In Retention: Emergency Override Button "Вдихнути зараз" */}
        {phase === 'retention' ? (
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={stopRetention}
            style={[styles.emergencyButton, { shadowColor: accent }]}
          >
            <LinearGradient
              colors={['#3182CE', '#2B6CB0']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.emergencyGradient}
            >
              <Ionicons name="flash" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.emergencyText}>Вдихнути зараз</Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : phase === 'roundSummary' ? (
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={advanceToNextRound}
            style={[styles.emergencyButton, { shadowColor: accent }]}
          >
            <LinearGradient
              colors={['#3182CE', '#2B6CB0']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.emergencyGradient}
            >
              <Text style={styles.emergencyText}>
                Почати раунд {currentRound + 1}
              </Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          /* Normal Controls: Reset, Play/Pause, Sound */
          <View style={styles.controlsRow}>
            {/* Reset Button */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={resetSession}
              style={styles.actionButton}
              accessibilityLabel="Скинути сесію"
            >
              <Ionicons name="refresh" size={20} color={NATURE_THEME.colors.textPrimary} />
            </TouchableOpacity>

            {/* Main Play / Pause Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={togglePlayPause}
              style={[styles.playButton, { shadowColor: accent }]}
            >
              <LinearGradient
                colors={['#3182CE', '#2B6CB0']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons
                name={phase === 'hyperventilation' ? 'pause' : 'play'}
                size={32}
                color="#FFFFFF"
                style={phase === 'hyperventilation' ? undefined : styles.playIconShift}
              />
            </TouchableOpacity>

            {/* Sound Ambient Toggle */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onToggleAmbient}
              style={[
                styles.actionButton,
                ambientEnabled && {
                  borderColor: accent,
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                },
              ]}
              accessibilityLabel="Звук природи"
            >
              <Ionicons
                name={ambientEnabled ? 'leaf' : 'leaf-outline'}
                size={20}
                color={ambientEnabled ? accent : NATURE_THEME.colors.textPrimary}
              />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 6. Lower Safety & History Card */}
      <View style={styles.cardContainer}>
        <View style={styles.descriptionCard}>
          <View style={styles.cardTopRow}>
            <View style={styles.cardTitleWrap}>
              <Text style={styles.cardTechniqueTitle}>Метод Віма Хофа (Wim Hof)</Text>
              <Text style={[styles.cardTagline, { color: accent }]}>
                {phase === 'hyperventilation' && '30 стрімких глибоких вдихів та легких видихів'}
                {phase === 'retention' && 'Затримка дихання на видиху. Повна релаксація'}
                {phase === 'recovery' && 'Глибокий вдих на повні легені. Затримка 15с'}
                {phase === 'roundSummary' && 'Відпочинок перед наступним підходом'}
                {(phase === 'idle' || phase === 'sessionComplete') &&
                  'Оксигенація, зміцнення судин та імунітету'}
              </Text>
            </View>
          </View>

          {/* Safety Warning */}
          <View style={styles.warningBox}>
            <Ionicons
              name="alert-circle-outline"
              size={15}
              color="#DC2626"
              style={{ marginRight: 6, marginTop: 1 }}
            />
            <Text style={styles.warningText}>
              Виконуйте сидячи або лежачи. Ніколи не практикуйте у воді або за кермом.
            </Text>
          </View>

          {/* Round History summary if any rounds finished */}
          {roundHistory.length > 0 && (
            <View style={styles.historyRow}>
              {roundHistory.map((res, i) => (
                <View key={i} style={styles.historyChip}>
                  <Text style={styles.historyLabel}>Р{res.roundNumber}:</Text>
                  <Text style={styles.historyValue}>
                    {formatTime(res.retentionSeconds)}
                  </Text>
                </View>
              ))}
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
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? { height: '100dvh' as any } : {}),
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
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    gap: 6,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  pillTextActive: {
    fontWeight: '700',
  },
  roundHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 18,
    marginVertical: 1,
  },
  roundChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.65)',
  },
  roundChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
  },
  phaseBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  phaseStatusText: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  retentionSelectorContainer: {
    width: '100%',
    paddingHorizontal: 16,
    marginVertical: 2,
  },
  retentionSelectorTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: NATURE_THEME.colors.textSecondary,
    marginBottom: 4,
    marginLeft: 4,
    letterSpacing: 0.3,
  },
  retentionScroll: {
    gap: 6,
    paddingVertical: 2,
  },
  retentionTargetPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.55)',
  },
  retentionTargetPillActive: {
    backgroundColor: 'rgba(43, 108, 176, 0.9)',
    borderColor: '#2B6CB0',
  },
  retentionTargetText: {
    fontSize: 11,
    fontWeight: '600',
    color: NATURE_THEME.colors.textPrimary,
  },
  retentionTargetTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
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
    width: ORB_SIZE * 0.88,
    height: ORB_SIZE * 0.88,
    borderRadius: (ORB_SIZE * 0.88) / 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 40,
    elevation: 12,
  },
  starlightContainer: {
    position: 'absolute',
    width: ORB_SIZE + 24,
    height: ORB_SIZE + 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbBody: {
    width: ORB_SIZE * 0.82,
    height: ORB_SIZE * 0.82,
    borderRadius: (ORB_SIZE * 0.82) / 2,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  orbInnerGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRing: {
    position: 'absolute',
    width: '82%',
    height: '82%',
    borderRadius: 9999,
    borderWidth: 1,
  },
  innerRingSmall: {
    position: 'absolute',
    width: '66%',
    height: '66%',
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
    paddingHorizontal: 12,
  },
  hudSubtitle: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginBottom: 2,
  },
  hudMainTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: NATURE_THEME.colors.textPrimary,
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  hudBreathCount: {
    fontSize: 44,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
    lineHeight: 48,
    letterSpacing: -1,
  },
  hudBreathTotal: {
    fontSize: 20,
    fontWeight: '500',
    color: NATURE_THEME.colors.textSecondary,
  },
  hudRetentionTimer: {
    fontSize: 40,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
    fontVariant: ['tabular-nums'],
    lineHeight: 46,
    letterSpacing: -0.5,
  },
  hudStopwatchText: {
    fontSize: 42,
    fontWeight: '700',
    lineHeight: 48,
    letterSpacing: -0.5,
  },
  hudSecondsUnit: {
    fontSize: 20,
    fontWeight: '500',
  },
  hudSummaryTime: {
    fontSize: 38,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
    lineHeight: 44,
  },
  hudSubPhaseLabel: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  hudInstruction: {
    fontSize: 11,
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  actionContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    marginVertical: 4,
  },
  emergencyButton: {
    width: '78%',
    maxWidth: 280,
    height: 48,
    borderRadius: NATURE_THEME.radius.pill,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  emergencyGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 24,
    gap: 26,
  },
  actionButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
  },
  playButton: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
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
    padding: 11,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  cardTitleWrap: {
    flex: 1,
  },
  cardTechniqueTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
    letterSpacing: 0.2,
  },
  cardTagline: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 1,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(254, 226, 226, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 4,
  },
  warningText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '600',
    color: '#991B1B',
    lineHeight: 13,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.06)',
  },
  historyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  historyLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: NATURE_THEME.colors.textMuted,
  },
  historyValue: {
    fontSize: 10.5,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
  },
});
