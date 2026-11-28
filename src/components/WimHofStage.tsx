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
import { useWimHofEngine, TOTAL_BREATHS_PER_ROUND } from '../hooks/useWimHofEngine';

const { width, height } = Dimensions.get('window');
const ORB_SIZE = Math.min(width * 0.60, height * 0.30, 250);
const STROKE_WIDTH = 4;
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
    retentionSeconds,
    recoverySecondsLeft,
    roundHistory,
    restSecondsLeft,
    breathScale,
    phaseProgress,
    glowOpacity,
    setTotalRounds,
    stopRetention,
    advanceToNextRound,
    togglePlayPause,
    resetSession,
  } = useWimHofEngine();

  const accent = '#2B6CB0'; // Electric ice blue
  const accentGlow = 'rgba(144, 205, 244, 0.75)';

  // Expanding halo aura
  const auraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathScale.value * 1.15 }],
    opacity: glowOpacity.value * 0.8,
  }));

  // Pulsing central orb
  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathScale.value }],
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

      {/* 2. Round Indicator & Phase Title Header */}
      <View style={styles.roundHeaderRow}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={cycleTotalRounds}
          style={styles.roundChip}
        >
          <Ionicons name="repeat" size={13} color={accent} />
          <Text style={styles.roundChipText}>
            Раунд {currentRound} з {totalRounds}
          </Text>
        </TouchableOpacity>

        <Text style={[styles.phaseStatusText, { color: accent }]}>
          {phase === 'idle' && 'Готові до старту'}
          {phase === 'hyperventilation' && `Вдих ${breathCount} із ${TOTAL_BREATHS_PER_ROUND}`}
          {phase === 'retention' && 'Затримка дихання на видиху'}
          {phase === 'recovery' && 'Відновлювальний вдих (15с)'}
          {phase === 'roundSummary' && 'Раунд завершено!'}
          {phase === 'sessionComplete' && 'Всі раунди завершено!'}
        </Text>
      </View>

      {/* 3. Visual Breathing Companion (Central Animated Orb) */}
      <View style={styles.orbWrapper}>
        {/* Soft Electric Blue / Cyan Radial Aura */}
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

        {/* Luminous Central Breathing Orb */}
        <Animated.View style={[styles.orbBody, orbStyle]}>
          <LinearGradient
            colors={[
              'rgba(255, 255, 255, 0.95)',
              'rgba(240, 249, 255, 0.9)',
              'rgba(224, 242, 254, 0.88)',
            ]}
            start={{ x: 0.1, y: 0.1 }}
            end={{ x: 0.9, y: 0.9 }}
            style={styles.orbInnerGradient}
          >
            {/* Concentric inner rims */}
            <View style={[styles.innerRing, { borderColor: accent, opacity: 0.25 }]} />
            <View style={[styles.innerRingSmall, { borderColor: '#63B3ED', opacity: 0.18 }]} />
          </LinearGradient>
        </Animated.View>

        {/* SVG Progress Ring */}
        <View style={styles.svgOverlay} pointerEvents="none">
          <Svg width={ORB_SIZE} height={ORB_SIZE}>
            <Defs>
              <SvgLinearGradient id="wimHofGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#2B6CB0" stopOpacity="1" />
                <Stop offset="50%" stopColor="#4299E1" stopOpacity="0.9" />
                <Stop offset="100%" stopColor="#F6AD55" stopOpacity="0.9" />
              </SvgLinearGradient>
            </Defs>

            {/* Inactive Track */}
            <Circle
              cx={ORB_SIZE / 2}
              cy={ORB_SIZE / 2}
              r={RADIUS}
              stroke="rgba(0, 0, 0, 0.06)"
              strokeWidth={STROKE_WIDTH}
              fill="transparent"
            />

            {/* Active Real-Time Smooth Progress Stroke */}
            {phase !== 'idle' && (
              <AnimatedCircle
                cx={ORB_SIZE / 2}
                cy={ORB_SIZE / 2}
                r={RADIUS}
                stroke="url(#wimHofGrad)"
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

        {/* Synchronized Phase HUD Content */}
        <View style={styles.hudContainer} pointerEvents="none">
          {phase === 'idle' && (
            <>
              <Text style={[styles.hudSubtitle, { color: NATURE_THEME.colors.textMuted }]}>
                WIM HOF METHOD
              </Text>
              <Text style={[styles.hudMainTitle, { color: accent }]}>30 вдихів</Text>
              <Text style={styles.hudInstruction}>Торкніться для старту</Text>
            </>
          )}

          {phase === 'hyperventilation' && (
            <>
              <Text style={[styles.hudSubPhaseLabel, { color: accent }]}>
                {breathSubPhase === 'inhale' ? 'ВДИХ' : 'ВИДИХ'}
              </Text>
              <Text style={styles.hudBreathCount}>{breathCount}</Text>
              <Text style={styles.hudInstruction}>із {TOTAL_BREATHS_PER_ROUND}</Text>
            </>
          )}

          {phase === 'retention' && (
            <>
              <Text style={[styles.hudSubPhaseLabel, { color: accent }]}>ЗАТРИМКА</Text>
              <Text style={styles.hudStopwatchText}>{formatTime(retentionSeconds)}</Text>
              <Text style={styles.hudInstruction}>Не дихайте на повному видиху</Text>
            </>
          )}

          {phase === 'recovery' && (
            <>
              <Text style={[styles.hudSubPhaseLabel, { color: '#C05621' }]}>ВІДНОВЛЕННЯ</Text>
              <Text style={styles.hudStopwatchText}>{recoverySecondsLeft}с</Text>
              <Text style={styles.hudInstruction}>Затримка на повному вдиху</Text>
            </>
          )}

          {phase === 'roundSummary' && (
            <>
              <Text style={[styles.hudSubPhaseLabel, { color: accent }]}>РАУНД {currentRound}</Text>
              <Text style={styles.hudSummaryTime}>{formatTime(roundHistory[roundHistory.length - 1]?.retentionSeconds || 0)}</Text>
              <Text style={styles.hudInstruction}>Відпочинок ({restSecondsLeft}с)</Text>
            </>
          )}

          {phase === 'sessionComplete' && (
            <>
              <Text style={[styles.hudSubPhaseLabel, { color: '#319795' }]}>ВІДМІННО!</Text>
              <Text style={styles.hudSummaryTime}>
                {formatTime(
                  roundHistory.reduce((acc, r) => acc + r.retentionSeconds, 0)
                )}
              </Text>
              <Text style={styles.hudInstruction}>Загальний час затримки</Text>
            </>
          )}
        </View>
      </View>

      {/* 4. Interactive Action Section */}
      <View style={styles.actionContainer}>
        {/* Prominent Glowing Button during Retention: "Я готовий вдихнути" */}
        {phase === 'retention' ? (
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={stopRetention}
            style={[
              styles.retentionActionButton,
              { backgroundColor: accent, shadowColor: accent },
            ]}
          >
            <Ionicons name="sunny" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.retentionActionText}>Я готовий вдихнути</Text>
          </TouchableOpacity>
        ) : phase === 'roundSummary' ? (
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={advanceToNextRound}
            style={[
              styles.retentionActionButton,
              { backgroundColor: accent, shadowColor: accent },
            ]}
          >
            <Text style={styles.retentionActionText}>
              Наступний раунд ({restSecondsLeft}с)
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        ) : (
          /* Standard Controls Row */
          <View style={styles.controlsRow}>
            {/* Reset */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={resetSession}
              style={styles.actionButton}
              accessibilityLabel="Скинути"
            >
              <Ionicons name="refresh-outline" size={21} color={NATURE_THEME.colors.textPrimary} />
            </TouchableOpacity>

            {/* Play / Pause */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={togglePlayPause}
              style={[
                styles.playButton,
                { backgroundColor: accent, shadowColor: accent },
              ]}
              accessibilityLabel={phase === 'hyperventilation' ? 'Пауза' : 'Почати'}
            >
              <Ionicons
                name={phase === 'hyperventilation' ? 'pause' : 'play'}
                size={34}
                color="#FFFFFF"
                style={phase === 'hyperventilation' ? undefined : styles.playIconShift}
              />
            </TouchableOpacity>

            {/* Sound Toggle */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onToggleAmbient}
              style={[
                styles.actionButton,
                ambientEnabled && {
                  borderColor: accent,
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                },
              ]}
              accessibilityLabel="Звук"
            >
              <Ionicons
                name={ambientEnabled ? 'leaf' : 'leaf-outline'}
                size={21}
                color={ambientEnabled ? accent : NATURE_THEME.colors.textPrimary}
              />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 5. Lower Info Card with Safety Disclaimer */}
      <View style={styles.cardContainer}>
        <View style={styles.descriptionCard}>
          <View style={styles.cardTopRow}>
            <View style={styles.cardTitleWrap}>
              <Text style={styles.cardTechniqueTitle}>Метод Віма Хофа (Wim Hof)</Text>
              <Text style={[styles.cardTagline, { color: accent }]}>
                {phase === 'hyperventilation' && 'Глибоке безперервне дихання (30 циклів)'}
                {phase === 'retention' && 'Затримка після спокійного видиху'}
                {phase === 'recovery' && 'Повний вдих і відновлення на 15 секунд'}
                {phase === 'roundSummary' && 'Відпочинок та відчуття внутрішньої сили'}
                {(phase === 'idle' || phase === 'sessionComplete') && 'Гіпероксигенація, зміцнення судин та імунітету'}
              </Text>
            </View>
            <View
              style={[
                styles.badgePill,
                { backgroundColor: 'rgba(190, 227, 248, 0.45)', borderColor: accent },
              ]}
            >
              <Text style={[styles.badgeText, { color: '#1A365D' }]}>
                {totalRounds} раунди
              </Text>
            </View>
          </View>

          {/* Safety Warning */}
          <View style={styles.warningBox}>
            <Ionicons name="alert-circle-outline" size={16} color="#C53030" style={{ marginRight: 6, marginTop: 1 }} />
            <Text style={styles.warningText}>
              Увага: виконуйте сидячи або лежачи в безпечному місці. Ніколи не практикуйте у воді або за кермом.
            </Text>
          </View>

          {/* Round History summary if any rounds finished */}
          {roundHistory.length > 0 && (
            <View style={styles.historyRow}>
              {roundHistory.map((res, i) => (
                <View key={i} style={styles.historyChip}>
                  <Text style={styles.historyLabel}>Р{res.roundNumber}:</Text>
                  <Text style={styles.historyValue}>{formatTime(res.retentionSeconds)}</Text>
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
    paddingVertical: 6,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    gap: 6,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontSize: 12.5,
    fontWeight: '600',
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
  roundHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 22,
    marginVertical: 2,
  },
  roundChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  roundChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
  },
  phaseStatusText: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.2,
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
    shadowOpacity: 0.7,
    shadowRadius: 50,
    elevation: 15,
  },
  orbBody: {
    width: ORB_SIZE * 0.84,
    height: ORB_SIZE * 0.84,
    borderRadius: (ORB_SIZE * 0.84) / 2,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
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
    paddingHorizontal: 16,
  },
  hudSubtitle: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  hudMainTitle: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  hudSubPhaseLabel: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  hudBreathCount: {
    fontSize: 54,
    fontWeight: '300',
    color: NATURE_THEME.colors.textPrimary,
    lineHeight: 60,
    letterSpacing: -1,
  },
  hudStopwatchText: {
    fontSize: 48,
    fontWeight: '300',
    color: NATURE_THEME.colors.textPrimary,
    lineHeight: 56,
    letterSpacing: -1,
  },
  hudSummaryTime: {
    fontSize: 42,
    fontWeight: '300',
    color: NATURE_THEME.colors.textPrimary,
    lineHeight: 50,
  },
  hudInstruction: {
    fontSize: 11.5,
    fontWeight: '500',
    color: NATURE_THEME.colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  actionContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
    marginVertical: 4,
  },
  retentionActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: NATURE_THEME.radius.pill,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  retentionActionText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 24,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  playButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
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
    padding: 13,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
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
    fontWeight: '600',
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
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(254, 226, 226, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 10,
    padding: 8,
    marginTop: 4,
  },
  warningText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: '#991B1B',
    lineHeight: 15,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.06)',
  },
  historyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  historyLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: NATURE_THEME.colors.textMuted,
  },
  historyValue: {
    fontSize: 11,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
  },
});
