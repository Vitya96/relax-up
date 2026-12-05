import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SharedValue } from 'react-native-reanimated';
import Svg, { Polygon, Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { BreathingPattern, PhaseConfig } from '../types/breathing';
import { BREATHING_PATTERNS } from '../constants/patterns';
import { NATURE_THEME } from '../constants/theme';
import { safeHaptic } from '../utils/haptics';
import { VesselStage } from './VesselStage';

interface BreathingStageProps {
  pattern: BreathingPattern;
  onSelectPattern: (p: BreathingPattern) => void;
  isActive: boolean;
  onTogglePlayPause: () => void;
  onReset: () => void;
  currentPhaseConfig: PhaseConfig;
  phaseSecondsLeft: number;
  cycleCount: number;
  liquidLevel: SharedValue<number>;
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
  liquidLevel,
  glowOpacity,
  ambientEnabled,
  onToggleAmbient,
}) => {
  const accent = pattern.theme.accent;
  const accentGlow = pattern.theme.accentGlow;

  const handlePatternChange = (p: BreathingPattern) => {
    if (p.id === pattern.id) return;
    safeHaptic.selection(true);
    onSelectPattern(p);
  };

  const isHoldPhase =
    isActive &&
    (currentPhaseConfig?.phase === 'holdIn' || currentPhaseConfig?.phase === 'holdOut');

  const vesselLiquidColors: [string, string, string] =
    pattern.id === 'relax-478'
      ? ['#FBCFE8', '#F472B6', '#BE185D']
      : ['#A7F3D0', '#34D399', '#0F766E'];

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
                <Text
                  style={[
                    styles.pillRatio,
                    {
                      color: isSelected
                        ? p.theme.accent
                        : NATURE_THEME.colors.textMuted,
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

      {/* 2. Sleek Filling Glass / Vessel Visual */}
      <VesselStage
        liquidLevel={liquidLevel}
        glowOpacity={glowOpacity}
        accentColor={accent}
        accentGlow={accentGlow}
        isRetention={isHoldPhase && currentPhaseConfig?.phase === 'holdOut'}
        primaryText={isActive && currentPhaseConfig ? `${phaseSecondsLeft}` : pattern.ratio}
        secondaryText={isActive ? 'с' : undefined}
        phaseLabel={
          isActive && currentPhaseConfig ? currentPhaseConfig.label : pattern.name
        }
        instructionText={
          isActive && currentPhaseConfig
            ? currentPhaseConfig.instruction
            : 'Торкніться для початку'
        }
        liquidColors={vesselLiquidColors}
      />

      {/* 3. Minimalist Controls Row */}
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
          <Ionicons name="refresh-outline" size={21} color={NATURE_THEME.colors.textPrimary} />
        </TouchableOpacity>

        {/* Master Play / Pause Button */}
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
          <Svg width={34} height={34} viewBox="0 0 36 36">
            {isActive ? (
              <>
                <Rect x="9" y="7" width="5.5" height="22" rx="2" fill="#FFFFFF" />
                <Rect x="21.5" y="7" width="5.5" height="22" rx="2" fill="#FFFFFF" />
              </>
            ) : (
              <Polygon points="12,7 28,18 12,29" fill="#FFFFFF" />
            )}
          </Svg>
        </TouchableOpacity>

        {/* Sound Ambience Toggle Button */}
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
          accessibilityLabel="Перемкнути фоновий звук"
        >
          <Ionicons
            name={ambientEnabled ? 'leaf' : 'leaf-outline'}
            size={21}
            color={ambientEnabled ? accent : NATURE_THEME.colors.textPrimary}
          />
        </TouchableOpacity>
      </View>

      {/* 4. Frosted Glass Description Card */}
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

          {isActive && (
            <View style={styles.cycleChip}>
              <Ionicons name="sparkles" size={13} color={accent} />
              <Text style={[styles.cycleText, { color: NATURE_THEME.colors.textSecondary }]}>
                Завершено циклів:{' '}
                <Text style={{ color: NATURE_THEME.colors.textPrimary, fontWeight: '700' }}>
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
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 6,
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
    fontSize: 12,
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
  cardDescriptionText: {
    fontSize: 12,
    fontWeight: '500',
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
    borderTopColor: 'rgba(0, 0, 0, 0.06)',
  },
  cycleText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
