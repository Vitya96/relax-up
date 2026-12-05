import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import Svg, { Polygon, Rect } from 'react-native-svg';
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

  const accent = currentPattern.theme.accent || '#2563EB';
  const accentGlow = currentPattern.theme.accentGlow || 'rgba(96, 165, 250, 0.78)';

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

  // Compute vessel display props based on current phase
  let primaryText = '30';
  let secondaryText: string | undefined = ` / ${TOTAL_BREATHS_PER_ROUND}`;
  let phaseLabel = 'Вім Хоф';
  let instructionText: string | undefined =
    activeTarget > 0 ? `Затримка ${formatTime(activeTarget)}` : 'Вільний режим';

  if (phase === 'idle') {
    primaryText = '30';
    secondaryText = ` циклів`;
    phaseLabel = 'Готовий';
    instructionText =
      activeTarget > 0 ? `Затримка ${formatTime(activeTarget)}` : 'Вільний режим';
  } else if (phase === 'hyperventilation') {
    primaryText = `${breathCount}`;
    secondaryText = ` / ${TOTAL_BREATHS_PER_ROUND}`;
    phaseLabel = breathSubPhase === 'inhale' ? 'Вдих' : 'Видих';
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
    phaseLabel = retentionMilestoneText || 'Затримка';
    instructionText = 'Розслабте тіло';
  } else if (phase === 'recovery') {
    primaryText = `${recoverySecondsLeft}`;
    secondaryText = 'с';
    phaseLabel = 'Вдих і затримка';
    instructionText = 'Утримуйте на повних легенях';
  } else if (phase === 'roundSummary') {
    primaryText = formatTime(
      roundHistory[roundHistory.length - 1]?.retentionSeconds || 0
    );
    secondaryText = undefined;
    phaseLabel = `Раунд ${currentRound} з ${totalRounds}`;
    instructionText = `Наступний через ${restSecondsLeft}с`;
  } else if (phase === 'sessionComplete') {
    primaryText = formatTime(
      roundHistory[roundHistory.length - 1]?.retentionSeconds || 0
    );
    secondaryText = undefined;
    phaseLabel = 'Завершено';
    instructionText = `${totalRounds} раунди виконано`;
  }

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
                    backgroundColor: 'rgba(255, 255, 255, 0.94)',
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

      {/* 2. Round Header, Phase Indicator & Optional Reset */}
      <View style={styles.roundHeaderRow}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={cycleTotalRounds}
          style={styles.roundChip}
        >
          <Ionicons name="layers-outline" size={13} color={accent} />
          <Text style={styles.roundChipText}>
            Раунд {currentRound} з {totalRounds}
          </Text>
          {phase === 'idle' && (
            <Ionicons name="chevron-forward" size={11} color={NATURE_THEME.colors.textMuted} />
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
              <Ionicons name="refresh" size={12} color={NATURE_THEME.colors.textSecondary} />
              <Text style={styles.miniResetText}>Спочатку</Text>
            </TouchableOpacity>
          )}

          <View style={styles.phaseBadge}>
            <Text style={[styles.phaseStatusText, { color: accent }]}>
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

      {/* 3. Target Retention Selector Pills */}
      {phase === 'idle' && (
        <View style={styles.retentionSelectorContainer}>
          <Text style={styles.retentionSelectorTitle}>Цільова затримка:</Text>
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
                    isSelected && {
                      backgroundColor: accent,
                      borderColor: accent,
                    },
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

      {/* 4. Sleek Filling Glass / Vessel Breathing Visualizer */}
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

      {/* 5. SINGLE MASTER FLOATING ACTION BUTTON (76x76px) */}
      <View style={styles.actionContainer}>
        {phase === 'retention' ? (
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={stopRetention}
            style={[styles.emergencyButton, { shadowColor: accent }]}
          >
            <LinearGradient
              colors={['#2563EB', '#1D4ED8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.emergencyGradient}
            >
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
              colors={['#2563EB', '#1D4ED8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.emergencyGradient}
            >
              <Text style={styles.emergencyText}>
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
              isCurrentlyRunning && styles.masterButtonActive,
            ]}
            accessibilityLabel={isCurrentlyRunning ? 'Пауза' : 'Старт'}
          >
            <LinearGradient
              colors={
                isCurrentlyRunning
                  ? ['#1D4ED8', '#1E40AF']
                  : ['#2563EB', '#1D4ED8']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            <Svg width={36} height={36} viewBox="0 0 36 36">
              {isCurrentlyRunning ? (
                <>
                  <Rect x="9" y="7" width="5.5" height="22" rx="2" fill="#FFFFFF" />
                  <Rect x="21.5" y="7" width="5.5" height="22" rx="2" fill="#FFFFFF" />
                </>
              ) : (
                <Polygon points="12,7 28,18 12,29" fill="#FFFFFF" />
              )}
            </Svg>
          </TouchableOpacity>
        )}
      </View>

      {/* 6. Lower Safety & History Card */}
      <View style={styles.cardContainer}>
        <View style={styles.descriptionCard}>
          <View style={styles.cardTopRow}>
            <View style={styles.cardTitleWrap}>
              <Text style={styles.cardTechniqueTitle}>Метод Віма Хофа (Wim Hof)</Text>
              <Text style={[styles.cardTagline, { color: accent }]}>
                {phase === 'hyperventilation' && '30 глибоких вдихів та природних м’яких видихів'}
                {phase === 'retention' && 'Спокійна затримка на видиху з тихим пульсом'}
                {phase === 'recovery' && 'Повний вдих та утримання повітря 15 секунд'}
                {phase === 'roundSummary' && 'М’який перепочинок перед наступним раундом'}
                {(phase === 'idle' || phase === 'sessionComplete') &&
                  'Енергія, ясність розуму та глибоке перезавантаження'}
              </Text>
            </View>
          </View>

          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              Практикуйте сидячи або лежачи в безпеці. Ніколи не затримуйте дихання у воді чи за кермом.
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

      {/* 7. Celebratory Session Completion & Social Share Modal */}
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
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
  },
  roundChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
  },
  miniResetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.65)',
  },
  miniResetText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
  },
  phaseBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.68)',
  },
  phaseStatusText: {
    fontSize: 11,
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
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.74)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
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
  actionContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
    marginVertical: 2,
  },
  masterButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.78)',
  },
  masterButtonActive: {
    shadowColor: '#1E40AF',
    shadowRadius: 20,
  },
  emergencyButton: {
    width: '78%',
    maxWidth: 280,
    height: 50,
    borderRadius: NATURE_THEME.radius.pill,
    overflow: 'hidden',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  emergencyGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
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
    flexWrap: 'wrap',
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
