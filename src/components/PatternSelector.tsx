import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { BreathingPattern } from '../types/breathing';
import { BREATHING_PATTERNS } from '../constants/patterns';
import { safeHaptic } from '../utils/haptics';

interface PatternSelectorProps {
  currentPattern: BreathingPattern;
  onSelectPattern: (pattern: BreathingPattern) => void;
  hapticsEnabled: boolean;
}

export const PatternSelector: React.FC<PatternSelectorProps> = ({
  currentPattern,
  onSelectPattern,
  hapticsEnabled,
}) => {
  const handleSelect = (pattern: BreathingPattern) => {
    if (pattern.id === currentPattern.id) return;
    safeHaptic.selection(hapticsEnabled);
    onSelectPattern(pattern);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>TECHNIQUES</Text>
        <Text style={styles.currentRatioBadge}>
          {currentPattern.ratio}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {BREATHING_PATTERNS.map((pattern) => {
          const isSelected = pattern.id === currentPattern.id;

          return (
            <TouchableOpacity
              key={pattern.id}
              activeOpacity={0.8}
              onPress={() => handleSelect(pattern)}
              style={[
                styles.card,
                {
                  borderColor: isSelected
                    ? pattern.theme.primaryGlow
                    : 'rgba(255, 255, 255, 0.08)',
                  backgroundColor: isSelected
                    ? pattern.theme.cardBg
                    : 'rgba(255, 255, 255, 0.03)',
                  shadowColor: isSelected ? pattern.theme.primaryGlow : 'transparent',
                },
                isSelected && styles.cardSelected,
              ]}
            >
              {/* Pattern Header */}
              <View style={styles.cardTopRow}>
                <View
                  style={[
                    styles.ratioPill,
                    {
                      backgroundColor: isSelected
                        ? 'rgba(255, 255, 255, 0.12)'
                        : 'rgba(255, 255, 255, 0.06)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.ratioText,
                      {
                        color: isSelected ? pattern.theme.accentSoft : '#9AA5A8',
                      },
                    ]}
                  >
                    {pattern.ratio}
                  </Text>
                </View>

                {isSelected && (
                  <View
                    style={[
                      styles.activeDot,
                      { backgroundColor: pattern.theme.primaryGlow },
                    ]}
                  />
                )}
              </View>

              {/* Title & Tagline */}
              <Text
                style={[
                  styles.cardTitle,
                  { color: isSelected ? '#FFFFFF' : '#B5C0C2' },
                ]}
                numberOfLines={1}
              >
                {pattern.name}
              </Text>
              <Text
                style={[
                  styles.cardSubtitle,
                  { color: isSelected ? pattern.theme.textSecondary : '#667375' },
                ]}
                numberOfLines={1}
              >
                {pattern.subtitle}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#768588',
    letterSpacing: 1.5,
  },
  currentRatioBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: '#A0B2B0',
    letterSpacing: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    gap: 10,
  },
  card: {
    width: 160,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  cardSelected: {
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ratioPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ratioText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 11,
    fontWeight: '400',
    letterSpacing: 0.1,
  },
});
