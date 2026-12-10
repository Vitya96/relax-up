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
  isSpeakingPhase,
  TOTAL_BREATHS_PER_ROUND,
  RETENTION_TARGET_OPTIONS,
} from '../hooks/useWimHofEngine';
import { VesselStage } from './VesselStage';
import { SessionResultModal } from './SessionResultModal';
import { VolumeSliderControl } from './VolumeSliderControl';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

interface WimHofStageProps {
  currentPattern: BreathingPattern;
  onSelectPattern: (p: BreathingPattern) => void;
  ambientVolume: number;
  soundEnabled: boolean;
  onChangeAmbientVolume: (vol: number) => void;
  onToggleSound: () => void;
}

export const WimHofStage: React.FC<WimHofStageProps> = ({
  currentPattern,
  onSelectPattern,
  ambientVolume,
  soundEnabled,
  onChangeAmbientVolume,
  onToggleSound,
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
    handleSkipRetention,
    restartCurrentRound,
    skipToRetention,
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

  const speakingActive = isSpeakingPhase(phase);
  const isCurrentlyRunning =
    isPlaying && (phase === 'hyperventilation' || speakingActive || phase === 'recovery');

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
  } else if (phase === 'introSpeaking') {
    primaryText = '';
    secondaryText = undefined;
    phaseLabel = 'ПОЧАТОК ПРАКТИКИ';
    instructionText = 'Слухайте інструкцію...';
  } else if (phase === 'retentionIntroSpeaking') {
    primaryText = '';
    secondaryText = undefined;
    phaseLabel = 'ПІДГОТОВКА ДО ЗАТРИМКИ';
    instructionText = 'Слухайте інструкцію...';
  } else if (phase === 'recoveryIntroSpeaking') {
    primaryText = '';
    secondaryText = undefined;
    phaseLabel = 'ВІДНОВЛЕННЯ';
    instructionText = 'Слухайте інструкцію...';
  } else if (phase === 'outroSpeaking') {
    primaryText = '';
    secondaryText = undefined;
    phaseLabel = currentRound >= totalRounds ? 'ЗАВЕРШЕННЯ' : 'НАСТУПНИЙ РАУНД';
    instructionText = 'Слухайте інструкцію...';
  } else if (phase === 'hyperventilation') {
    primaryText = `${breathCount}`;
    secondaryText = ` / ${TOTAL_BREATHS_PER_ROUND}`;
    phaseLabel = breathSubPhase === 'inhale' ? 'ГЛИБОКИЙ ВДИХ' : 'ВИДИХ';
    instructionText =
      breathCount === TOTAL_BREATHS_PER_ROUND
        ? 'Останній вдих і повний видих'
        : breathCount >= 28
        ? 'Залишилось три вдихи'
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
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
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

        <View style={styles.phaseBadge}>
          <Text style={styles.phaseStatusText}>
            {phase === 'idle' && 'Готовий до старту'}
            {speakingActive && 'Голосовий інструктаж'}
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

      {/* 3. Horizontally Scrollable Target Retention Pills (44px+ touch targets) */}
      {phase === 'idle' && (
        <View style={styles.retentionSelectorContainer}>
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

      {/* 4. Central Liquid Glass Breathing Vessel */}
      <VesselStage
        liquidLevel={liquidLevel}
        glowOpacity={glowOpacity}
        counterScale={counterScale}
        accentColor={accent}
        accentGlow={accentGlow}
        isRetention={phase === 'retention'}
        isRecovery={phase === 'recovery'}
        isSpeaking={speakingActive}
        primaryText={primaryText}
        secondaryText={secondaryText}
        phaseLabel={phaseLabel}
        instructionText={instructionText}
      />

      {/* 5. Master Play/Pause (72x72px) flanked by Reset & Skip-to-Retention */}
      <View style={styles.actionContainer}>
        {phase === 'retention' ? (
          <View style={styles.retentionControlsColumn}>
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={handleSkipRetention}
              accessibilityRole="button"
              accessibilityLabel="Вдихнути зараз"
              style={[
                styles.skipRetentionButton,
                Platform.OS === 'web'
                  ? ({
                      boxShadow: '0 0 36px rgba(232, 213, 181, 0.30)',
                      backdropFilter: 'blur(18px)',
                    } as any)
                  : null,
              ]}
            >
              <LinearGradient
                colors={[
                  'rgba(232, 213, 181, 0.28)',
                  'rgba(19, 78, 74, 0.62)',
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.skipRetentionGradient}
              >
                <Ionicons
                  name="play-skip-forward"
                  size={18}
                  color={NATURE_THEME.colors.champagneGold}
                />
                <Text style={styles.skipRetentionText}>Вдихнути зараз</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => void restartCurrentRound()}
              accessibilityRole="button"
              accessibilityLabel="Почати раунд заново"
              style={styles.restartRoundButton}
            >
              <Ionicons
                name="refresh-outline"
                size={15}
                color={NATURE_THEME.colors.textSecondary}
              />
              <Text style={styles.restartRoundText}>Почати раунд заново</Text>
            </TouchableOpacity>
          </View>
        ) : phase === 'roundSummary' ? (
          <View style={styles.controlsRow}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={resetSession}
              style={styles.flankButton}
              accessibilityLabel="Скинути сесію"
            >
              <Ionicons
                name="refresh-outline"
                size={20}
                color={NATURE_THEME.colors.textSecondary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.82}
              onPress={advanceToNextRound}
              style={[
                styles.jewelPillButton,
                Platform.OS === 'web'
                  ? ({
                      boxShadow: '0 0 32px rgba(94, 234, 212, 0.24)',
                      backdropFilter: 'blur(16px)',
                    } as any)
                  : null,
              ]}
            >
              <LinearGradient
                colors={['rgba(94, 234, 212, 0.22)', 'rgba(19, 78, 74, 0.48)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.jewelPillGradient}
              >
                <Text style={styles.jewelPillText}>
                  Почати раунд {currentRound + 1}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.flankSpacer} />
          </View>
        ) : (
          <View style={styles.controlsRow}>
            {/* Left Flank: Reset */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={resetSession}
              style={styles.flankButton}
              accessibilityLabel="Скинути сесію"
            >
              <Ionicons
                name="refresh-outline"
                size={20}
                color={NATURE_THEME.colors.textSecondary}
              />
            </TouchableOpacity>

            {/* Center: Master Play / Pause 72x72 with golden-mint halo */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={togglePlayPause}
              style={[
                styles.masterButton,
                Platform.OS === 'web'
                  ? ({
                      boxShadow:
                        '0 0 36px rgba(138, 227, 195, 0.26), 0 0 18px rgba(232, 213, 181, 0.18)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                    } as any)
                  : null,
              ]}
              accessibilityLabel={isCurrentlyRunning ? 'Пауза' : 'Старт'}
            >
              <LinearGradient
                colors={[
                  'rgba(232, 213, 181, 0.16)',
                  'rgba(19, 78, 74, 0.38)',
                  'rgba(138, 227, 195, 0.10)',
                ]}
                start={{ x: 0.2, y: 0 }}
                end={{ x: 0.8, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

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
                    fill="rgba(247, 248, 250, 0.14)"
                    stroke="#F7F8FA"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                )}
              </Svg>
            </TouchableOpacity>

            {/* Right Flank: Skip to Retention */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={skipToRetention}
              style={styles.flankButton}
              accessibilityLabel="Перейти до затримки"
            >
              <Ionicons
                name="play-skip-forward-outline"
                size={19}
                color={NATURE_THEME.colors.champagneGold}
              />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 6. Accessible Background Volume Slider (25% default) & Info Card */}
      <View style={styles.bottomSection}>
        <VolumeSliderControl
          volume={ambientVolume}
          soundEnabled={soundEnabled}
          onChangeVolume={onChangeAmbientVolume}
          onToggleMute={onToggleSound}
        />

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
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  switcherOuter: {
    width: '100%',
    paddingHorizontal: 14,
  },
  segmentedBar: {
    backgroundColor: NATURE_THEME.colors.glassSegmentBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.glassSegmentBorder,
    borderRadius: 30,
    padding: 3,
  },
  switcherScroll: {
    gap: 4,
    alignItems: 'center',
  },
  segmentTab: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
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
    paddingHorizontal: 16,
  },
  roundChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
  },
  roundChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: NATURE_THEME.colors.textPrimary,
  },
  phaseBadge: {
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
  },
  phaseStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: NATURE_THEME.colors.auroraMint,
    letterSpacing: 0.2,
  },
  retentionSelectorContainer: {
    width: '100%',
    paddingHorizontal: 14,
  },
  retentionScroll: {
    gap: 6,
    paddingVertical: 2,
    alignItems: 'center',
  },
  retentionTargetPill: {
    minHeight: 38,
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  retentionTargetPillActive: {
    backgroundColor: 'rgba(232, 213, 181, 0.12)',
    borderColor: NATURE_THEME.colors.champagneGold,
  },
  retentionTargetText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  retentionTargetTextActive: {
    color: NATURE_THEME.colors.champagneGold,
    fontWeight: '700',
  },
  actionContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 74,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 24,
    gap: 24,
  },
  flankButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flankSpacer: {
    width: 46,
    height: 46,
  },
  masterButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(232, 213, 181, 0.35)',
    shadowColor: '#8AE3C3',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 22,
    elevation: 10,
  },
  jewelPillButton: {
    flex: 1,
    maxWidth: 220,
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
  retentionControlsColumn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  skipRetentionButton: {
    minWidth: 236,
    minHeight: 54,
    borderRadius: NATURE_THEME.radius.pill,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(232, 213, 181, 0.62)',
    shadowColor: '#E8D5B5',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 10,
  },
  skipRetentionGradient: {
    flex: 1,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 26,
  },
  skipRetentionText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  restartRoundButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  restartRoundText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
    letterSpacing: 0.2,
  },
  bottomSection: {
    width: '100%',
    paddingHorizontal: 14,
    gap: 6,
    marginBottom: 2,
  },
  descriptionCard: {
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    borderRadius: NATURE_THEME.radius.md,
    padding: 9,
  },
  amberAlertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NATURE_THEME.colors.amberBg,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.20)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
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
    marginTop: 6,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  historyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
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
