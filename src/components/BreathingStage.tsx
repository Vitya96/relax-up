import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { SharedValue } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Polygon, Line } from 'react-native-svg';
import { RestartCircleIcon, LeafIcon, SparklesIcon } from './AppIcons';
import { BreathingPattern, PhaseConfig } from '../types/breathing';
import { BREATHING_PATTERNS } from '../constants/patterns';
import { NATURE_THEME } from '../constants/theme';
import { safeHaptic } from '../utils/haptics';
import { VesselStage } from './VesselStage';
import { VolumeSliderControl } from './VolumeSliderControl';

interface BreathingStageProps {
  pattern: BreathingPattern;
  onSelectPattern: (p: BreathingPattern) => void;
  isActive: boolean;
  isIntroSpeaking?: boolean;
  onTogglePlayPause: () => void;
  onReset: () => void;
  currentPhaseConfig: PhaseConfig;
  phaseSecondsLeft: number;
  cycleCount: number;
  liquidLevel: SharedValue<number>;
  glowOpacity: SharedValue<number>;
  ambientEnabled: boolean;
  onToggleAmbient: () => void;
  ambientVolume: number;
  soundEnabled: boolean;
  onChangeAmbientVolume: (vol: number) => void;
  onToggleSound: () => void;
}

export const BreathingStage: React.FC<BreathingStageProps> = ({
  pattern,
  onSelectPattern,
  isActive,
  isIntroSpeaking = false,
  onTogglePlayPause,
  onReset,
  currentPhaseConfig,
  phaseSecondsLeft,
  cycleCount,
  liquidLevel,
  glowOpacity,
  ambientEnabled,
  onToggleAmbient,
  ambientVolume,
  soundEnabled,
  onChangeAmbientVolume,
  onToggleSound,
}) => {
  const accent = pattern.theme.accent;
  const accentGlow = pattern.theme.accentGlow;

  const handlePatternChange = (p: BreathingPattern) => {
    if (p.id === pattern.id) return;
    safeHaptic.selection(true);
    onSelectPattern(p);
  };

  const isHoldEmpty = isActive && currentPhaseConfig?.phase === 'holdOut';
  const isRunningOrSpeaking = isActive || isIntroSpeaking;

  const vesselLiquidColors: [string, string, string] =
    pattern.id === 'relax-478'
      ? ['#E5C88A', '#5E81AC', '#16324A']
      : ['#A3D5E4', '#3B6E8C', '#16324A'];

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
              const isSelected = p.id === pattern.id;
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

      {/* 2. Luxury Frosted Glass Breathing Vessel */}
      <VesselStage
        liquidLevel={liquidLevel}
        glowOpacity={glowOpacity}
        accentColor={accent}
        accentGlow={accentGlow}
        isRetention={isHoldEmpty}
        isSpeaking={isIntroSpeaking}
        primaryText={
          isIntroSpeaking
            ? ''
            : isActive && currentPhaseConfig
            ? `${phaseSecondsLeft}`
            : pattern.ratio
        }
        secondaryText={!isIntroSpeaking && isActive ? 'с' : undefined}
        phaseLabel={
          isIntroSpeaking
            ? 'ПІДГОТОВКА'
            : isActive && currentPhaseConfig
            ? currentPhaseConfig.label.toUpperCase()
            : pattern.name.toUpperCase()
        }
        instructionText={
          isIntroSpeaking
            ? 'Слухайте інструкцію...'
            : isActive && currentPhaseConfig
            ? currentPhaseConfig.instruction
            : 'Торкніться для початку'
        }
        liquidColors={vesselLiquidColors}
      />

      {/* 3. Luxury Controls Row */}
      <View style={styles.controlsRow}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => {
            safeHaptic.selection(true);
            onReset();
          }}
          style={styles.actionButton}
          accessibilityLabel="Скинути таймер"
        >
          <RestartCircleIcon
            size={18}
            strokeWidth={2}
            color={NATURE_THEME.colors.textSecondary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            safeHaptic.selection(true);
            onTogglePlayPause();
          }}
          style={[
            styles.playButton,
            Platform.OS === 'web'
              ? ({
                  boxShadow:
                    '0 0 34px rgba(136, 192, 208, 0.32), 0 0 16px rgba(163, 213, 228, 0.20)',
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                } as any)
              : null,
          ]}
          accessibilityLabel={isRunningOrSpeaking ? 'Пауза' : 'Почати дихання'}
        >
          <LinearGradient
            colors={[
              'rgba(163, 213, 228, 0.20)',
              'rgba(29, 48, 68, 0.56)',
              'rgba(136, 192, 208, 0.14)',
            ]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          <Svg width={28} height={28} viewBox="0 0 28 28">
            {isRunningOrSpeaking ? (
              <>
                <Line
                  x1="10"
                  y1="6.5"
                  x2="10"
                  y2="21.5"
                  stroke="#ECEFF4"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <Line
                  x1="18"
                  y1="6.5"
                  x2="18"
                  y2="21.5"
                  stroke="#ECEFF4"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </>
            ) : (
              <Polygon
                points="9.5,6 22,14 9.5,22"
                fill="rgba(236, 239, 244, 0.14)"
                stroke="#ECEFF4"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            )}
          </Svg>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onToggleAmbient}
          style={[
            styles.actionButton,
            ambientEnabled && {
              borderColor: 'rgba(136, 192, 208, 0.35)',
              backgroundColor: 'rgba(136, 192, 208, 0.10)',
            },
          ]}
          accessibilityLabel="Перемкнути фоновий звук"
        >
          <LeafIcon
            size={18}
            strokeWidth={2}
            color={
              ambientEnabled
                ? NATURE_THEME.colors.auroraMint
                : NATURE_THEME.colors.textMuted
            }
          />
        </TouchableOpacity>
      </View>

      {/* 4. Volume Control & Dark Glass Info Card */}
      <View style={styles.bottomSection}>
        <VolumeSliderControl
          volume={ambientVolume}
          soundEnabled={soundEnabled && ambientEnabled}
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
          <View style={styles.cardTopRow}>
            <View style={styles.cardTitleWrap}>
              <Text style={styles.cardTechniqueTitle}>{pattern.name}</Text>
              <Text style={[styles.cardTagline, { color: accent }]}>
                {pattern.tagline}
              </Text>
            </View>
            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor: pattern.theme.badgeBg,
                  borderColor: 'rgba(255, 255, 255, 0.12)',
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

          {isActive && (
            <View style={styles.cycleChip}>
              <SparklesIcon size={12} strokeWidth={2} color={accent} />
              <Text style={styles.cycleText}>
                Завершено циклів:{' '}
                <Text style={{ color: NATURE_THEME.colors.champagneGold, fontWeight: '700' }}>
                  {cycleCount}
                </Text>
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
    zIndex: 20,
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
    paddingLeft: 2,
    paddingRight: 24,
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
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 24,
    gap: 24,
    zIndex: 20,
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
  },
  playButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(136, 192, 208, 0.35)',
    shadowColor: '#88C0D0',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 22,
    elevation: 10,
  },
  bottomSection: {
    width: '100%',
    paddingHorizontal: 14,
    gap: 6,
    marginBottom: 2,
    zIndex: 20,
  },
  descriptionCard: {
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    borderRadius: NATURE_THEME.radius.md,
    padding: 11,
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
    marginTop: 1,
  },
  badgePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: NATURE_THEME.radius.pill,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  cardDescriptionText: {
    fontSize: 11,
    fontWeight: '400',
    color: NATURE_THEME.colors.textSecondary,
    lineHeight: 16,
  },
  cycleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  cycleText: {
    fontSize: 11,
    fontWeight: '500',
    color: NATURE_THEME.colors.textSecondary,
  },
});
