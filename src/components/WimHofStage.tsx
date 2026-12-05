import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import Svg, { Polygon, Line } from 'react-native-svg';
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
import { VesselStage } from './VesselStage';
import { SessionResultModal } from './SessionResultModal';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

interface WimHofStageProps {
  currentPattern: BreathingPattern;
  onSelectPattern: (p: BreathingPattern) => void;
}

export const WimHofStage: React.FC<WimHofStageProps> = ({
  currentPattern,
  onSelectPattern,
}) => {
  const {
    isPlaying,
    totalRounds,
    currentRound,
    phase,
    breathCount,
    breathSubPhase,
    activeTarget,
    selectedTarget,
    retentionSecondsLeft,
    retentionElapsedSeconds,
    retentionMilestoneText,
    recoverySecondsLeft,
    roundHistory,
    restSecondsLeft,
    liquidLevel,
    glowOpacity,
    counterScale,
    setTotalRounds,
    handleSelectRetentionTarget,
    stopRetention,
    advanceToNextRound,
    togglePlayPause,
    resetSession,
  } = useWimHofEngine();

  const accent = currentPattern.theme.accent || NATURE_THEME.colors.radiantTeal;
  const accentGlow =
    currentPattern.theme.accentGlow || 'rgba(94, 234, 212, 0.25)';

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

  const isCurrentlyRunning = isPlaying && phase === 'hyperventilation';
  const canReset = phase !== 'idle' || roundHistory.length > 0;

  let primaryText = '30';
  let secondaryText: string | undefined;
  let phaseLabel = 'ЦИКЛІВ';
  let instructionText: string | undefined =
    activeTarget > 0 ? `Затримка ${formatTime(activeTarget)}` : 'Вільний режим';

  if (phase === 'idle') {
    primaryText = '30';
    secondaryText = undefined;
    phaseLabel = 'ЦИКЛІВ';
    instructionText =
      activeTarget > 0 ? `Затримка ${formatTime(activeTarget)}` : 'Вільний режим';
  } else if (phase === 'hyperventilation') {
    primaryText = `${breathCount}`;
    secondaryText = ` / ${TOTAL_BREATHS_PER_ROUND}`;
    phaseLabel = breathSubPhase === 'inhale' ? 'ВДИХ' : 'ВИДИХ';
    instructionText =
      breathCount === TOTAL_BREATHS_PER_ROUND
        ? 'Останній вдих і видих'
        : breathCount === 29
        ? 'Передостанній вдих'
        : breathSubPhase === 'inhale'
        ? 'Наповніть легені'
        : 'Відпустіть повітря';
  } else if (phase === 'retention') {
    primaryText =
      activeTarget > 0
        ? formatTime(retentionSecondsLeft)
        : formatTime(retentionElapsedSeconds);
    secondaryText = undefined;
    phaseLabel = retentionMilestoneText || 'ЗАТРИМКА';
    instructionText = 'Розслабте тіло';
  } else if (phase === 'recovery') {
    primaryText = `${recoverySecondsLeft}`;
    secondaryText = 'с';
    phaseLabel = 'ВДИХ І ЗАТРИМКА';
    instructionText = 'Утримуйте на повних легенях';
  } else if (phase === 'roundSummary') {
    primaryText = formatTime(
      roundHistory[roundHistory.length - 1]?.retentionSeconds || 0
    );
    secondaryText = undefined;
    phaseLabel = `РАУНД ${currentRound} З ${totalRounds}`;
    instructionText = `Наступний через ${restSecondsLeft}с`;
  } else if (phase === 'sessionComplete') {
    primaryText = formatTime(
      roundHistory[roundHistory.length - 1]?.retentionSeconds || 0
    );
    secondaryText = undefined;
    phaseLabel = 'ЗАВЕРШЕНО';
    instructionText = `${totalRounds} раунди виконано`;
  }

  return (
    <View style={styles.container}>
      {/* 1. Floating Glassmorphic Segmented Technique Selector */}
      <View style={styles.switcherOuter}>
        <View
          style={[
            styles.segmentedBar,
            Platform.OS === 'web'
              ? ({
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                } as any)
              : null,
          ]}
        >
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
                    styles.segmentTab,
                    isSelected && styles.segmentTabActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentTabText,
                      isSelected && styles.segmentTabTextActive,
                    ]}
                  >
                    {p.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>

      {/* 2. Minimalist Round Header & Phase Status */}
      <View style={styles.roundHeaderRow}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={cycleTotalRounds}
          style={styles.roundChip}
        >
          <Ionicons
            name="layers-outline"
            size={13}
            color={NATURE_THEME.colors.champagneGold}
          />
          <Text style={styles.roundChipText}>
            Раунд {currentRound} з {totalRounds}
          </Text>
          {phase === 'idle' && (
            <Ionicons
              name="chevron-forward"
              size={11}
              color={NATURE_THEME.colors.textMuted}
            />
          )}
        </TouchableOpacity>

        <View style={styles.rightHeaderGroup}>
          {canReset && (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={resetSession}
              style={styles.miniResetChip}
              accessibilityLabel="Скинути сесію"
            >
              <Ionicons
                name="refresh"
                size={12}
                color={NATURE_THEME.colors.textSecondary}
              />
              <Text style={styles.miniResetText}>Спочатку</Text>
            </TouchableOpacity>
          )}

          <View style={styles.phaseBadge}>
            <Text style={styles.phaseStatusText}>
              {phase === 'idle' && 'Готовий до старту'}
              {phase === 'hyperventilation' &&
                (isPlaying
                  ? `${breathCount} / ${TOTAL_BREATHS_PER_ROUND}`
                  : `Пауза (${breathCount}/30)`)}
              {phase === 'retention' &&
                (activeTarget > 0
                  ? `Затримка ${formatTime(activeTarget)}`
                  : 'Вільна затримка')}
              {phase === 'recovery' && 'Відновлення 15с'}
              {phase === 'roundSummary' && `Перепочинок ${restSecondsLeft}с`}
              {phase === 'sessionComplete' && 'Завершено'}
            </Text>
          </View>
        </View>
      </View>

      {/* 3. Minimalist Target Retention Selector Pills */}
      {phase === 'idle' && (
        <View style={styles.retentionSelectorContainer}>
          <Text style={styles.retentionSelectorTitle}>Цільова затримка</Text>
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

      {/* 4. High-End Frosted Glass "Breathing Capsule" */}
      <VesselStage
        liquidLevel={liquidLevel}
        glowOpacity={glowOpacity}
        counterScale={counterScale}
        accentColor={accent}
        accentGlow={accentGlow}
        isRetention={phase === 'retention'}
        isRecovery={phase === 'recovery'}
        primaryText={primaryText}
        secondaryText={secondaryText}
        phaseLabel={phaseLabel}
        instructionText={instructionText}
      />

      {/* 5. Luxury Haptic Jewel Master Button (72x72px) */}
      <View style={styles.actionContainer}>
        {phase === 'retention' ? (
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={stopRetention}
            style={[
              styles.jewelPillButton,
              Platform.OS === 'web'
                ? ({
                    boxShadow: '0 0 32px rgba(232, 213, 181, 0.22)',
                    backdropFilter: 'blur(16px)',
                  } as any)
                : null,
            ]}
          >
            <LinearGradient
              colors={['rgba(232, 213, 181, 0.20)', 'rgba(19, 78, 74, 0.45)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.jewelPillGradient}
            >
              <Text style={styles.jewelPillText}>Вдихнути зараз</Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : phase === 'roundSummary' ? (
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={advanceToNextRound}
            style={[
              styles.jewelPillButton,
              Platform.OS === 'web'
                ? ({
                    boxShadow: '0 0 32px rgba(94, 234, 212, 0.22)',
                    backdropFilter: 'blur(16px)',
                  } as any)
                : null,
            ]}
          >
            <LinearGradient
              colors={['rgba(94, 234, 212, 0.20)', 'rgba(19, 78, 74, 0.45)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.jewelPillGradient}
            >
              <Text style={styles.jewelPillText}>
                Почати раунд {currentRound + 1}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={togglePlayPause}
            style={[
              styles.masterButton,
              Platform.OS === 'web'
                ? ({
                    boxShadow: '0 0 35px rgba(94, 234, 212, 0.25)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                  } as any)
                : null,
            ]}
            accessibilityLabel={isCurrentlyRunning ? 'Пауза' : 'Старт'}
          >
            <LinearGradient
              colors={[
                'rgba(255, 255, 255, 0.14)',
                'rgba(19, 78, 74, 0.36)',
                'rgba(255, 255, 255, 0.04)',
              ]}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            {/* Refined thin-line Play / Pause symbol in pure platinum white */}
            <Svg width={28} height={28} viewBox="0 0 28 28">
              {isCurrentlyRunning ? (
                <>
                  <Line
                    x1="10"
                    y1="6.5"
                    x2="10"
                    y2="21.5"
                    stroke="#F7F8FA"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <Line
                    x1="18"
                    y1="6.5"
                    x2="18"
                    y2="21.5"
                    stroke="#F7F8FA"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <Polygon
                  points="9.5,6 22,14 9.5,22"
                  fill="rgba(247, 248, 250, 0.12)"
                  stroke="#F7F8FA"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              )}
            </Svg>
          </TouchableOpacity>
        )}
      </View>

      {/* 6. Refined Minimalist Bottom Card & Soft Amber Safety Badge */}
      <View style={styles.cardContainer}>
        <View
          style={[
            styles.descriptionCard,
            Platform.OS === 'web'
              ? ({
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                } as any)
              : null,
          ]}
        >
          <View style={styles.cardTopRow}>
            <View style={styles.cardTitleWrap}>
              <Text style={styles.cardTechniqueTitle}>Метод Віма Хофа</Text>
              <Text style={styles.cardTagline}>
                {phase === 'hyperventilation' &&
                  '30 глибоких вдихів та природних м’яких видихів'}
                {phase === 'retention' &&
                  'Спокійна затримка на видиху з тихим пульсом'}
                {phase === 'recovery' &&
                  'Повний вдих та утримання повітря 15 секунд'}
                {phase === 'roundSummary' &&
                  'М’який перепочинок перед наступним раундом'}
                {(phase === 'idle' || phase === 'sessionComplete') &&
                  'Енергія, ясність розуму та глибоке перезавантаження'}
              </Text>
            </View>
          </View>

          <View style={styles.amberAlertPill}>
            <Ionicons
              name="sparkles-outline"
              size={13}
              color={NATURE_THEME.colors.softAmber}
              style={{ marginRight: 7 }}
            />
            <Text style={styles.amberAlertText}>
              Практикуйте сидячи або лежачи. Ніколи не затримуйте дихання у воді чи за кермом.
            </Text>
          </View>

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

      {/* 7. Celebratory Completion & Social Share Modal */}
      <SessionResultModal
        visible={phase === 'sessionComplete'}
        roundHistory={roundHistory}
        totalRounds={totalRounds}
        onRestart={resetSession}
      />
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
  switcherOuter: {
    width: '100%',
    paddingHorizontal: 14,
    paddingVertical: 2,
  },
  segmentedBar: {
    backgroundColor: NATURE_THEME.colors.glassSegmentBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.glassSegmentBorder,
    borderRadius: 30,
    padding: 4,
  },
  switcherScroll: {
    gap: 4,
    alignItems: 'center',
  },
  segmentTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 24,
    backgroundColor: 'transparent',
  },
  segmentTabActive: {
    backgroundColor: NATURE_THEME.colors.glassActiveTab,
  },
  segmentTabText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 0.2,
  },
  segmentTabTextActive: {
    color: '#FFFFFF',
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
  rightHeaderGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  roundChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  roundChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: NATURE_THEME.colors.textPrimary,
  },
  miniResetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  miniResetText: {
    fontSize: 10.5,
    fontWeight: '500',
    color: NATURE_THEME.colors.textSecondary,
  },
  phaseBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
  },
  phaseStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: NATURE_THEME.colors.auroraMint,
    letterSpacing: 0.2,
  },
  retentionSelectorContainer: {
    width: '100%',
    paddingHorizontal: 16,
    marginVertical: 2,
  },
  retentionSelectorTitle: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.45)',
    textTransform: 'uppercase',
    marginBottom: 4,
    marginLeft: 4,
    letterSpacing: 1.2,
  },
  retentionScroll: {
    gap: 6,
    paddingVertical: 2,
  },
  retentionTargetPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  retentionTargetPillActive: {
    backgroundColor: 'rgba(232, 213, 181, 0.10)',
    borderColor: NATURE_THEME.colors.champagneGold,
  },
  retentionTargetText: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.55)',
  },
  retentionTargetTextActive: {
    color: NATURE_THEME.colors.champagneGold,
    fontWeight: '700',
  },
  actionContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 76,
    marginVertical: 2,
  },
  masterButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    shadowColor: '#5EEAD4',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.28,
    shadowRadius: 22,
    elevation: 10,
  },
  jewelPillButton: {
    width: '76%',
    maxWidth: 270,
    height: 48,
    borderRadius: NATURE_THEME.radius.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(232, 213, 181, 0.45)',
    shadowColor: '#E8D5B5',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  jewelPillGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jewelPillText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#F7F8FA',
    letterSpacing: 0.5,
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
    padding: 12,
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
    letterSpacing: 0.3,
  },
  cardTagline: {
    fontSize: 10.5,
    fontWeight: '500',
    color: NATURE_THEME.colors.auroraMint,
    marginTop: 2,
  },
  amberAlertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NATURE_THEME.colors.amberBg,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.20)',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 6,
    marginTop: 5,
  },
  amberAlertText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '500',
    color: NATURE_THEME.colors.softAmber,
    lineHeight: 13.5,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 7,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  historyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  historyLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: NATURE_THEME.colors.textMuted,
  },
  historyValue: {
    fontSize: 10.5,
    fontWeight: '700',
    color: NATURE_THEME.colors.champagneGold,
    fontVariant: ['tabular-nums'],
  },
});
