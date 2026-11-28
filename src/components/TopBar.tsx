import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VisualTheme } from '../types/soundscapes';
import { RELAX_AFFIRMATIONS } from '../constants/affirmations';
import { safeHaptic } from '../utils/haptics';

interface TopBarProps {
  theme: VisualTheme;
  onOpenThemePicker: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ theme, onOpenThemePicker }) => {
  const [affirmationIndex, setAffirmationIndex] = useState(0);

  // Rotate affirmation every 20 seconds gently
  useEffect(() => {
    const timer = setInterval(() => {
      setAffirmationIndex((prev) => (prev + 1) % RELAX_AFFIRMATIONS.length);
    }, 20000);
    return () => clearInterval(timer);
  }, []);

  const handleNextAffirmation = () => {
    safeHaptic.selection(true);
    setAffirmationIndex((prev) => (prev + 1) % RELAX_AFFIRMATIONS.length);
  };

  return (
    <View style={styles.container}>
      {/* Top action row */}
      <View style={styles.actionRow}>
        {/* Headphones indicator badge */}
        <View style={[styles.badge, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
          <Ionicons name="headset-outline" size={14} color={theme.accentColor} />
          <Text style={[styles.badgeText, { color: theme.textColor }]}>В наушниках глубже</Text>
        </View>

        {/* Theme Picker trigger */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            safeHaptic.selection(true);
            onOpenThemePicker();
          }}
          style={[styles.themeButton, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}
          accessibilityLabel="Выбрать тему"
        >
          <Ionicons name="color-palette-outline" size={17} color={theme.accentColor} />
          <Text style={[styles.themeBtnText, { color: theme.textColor }]}>{theme.name}</Text>
        </TouchableOpacity>
      </View>

      {/* Gentle Affirmation Banner */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handleNextAffirmation}
        style={[styles.affirmationCard, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}
      >
        <Ionicons name="sparkles-outline" size={14} color={theme.accentColor} style={styles.sparkleIcon} />
        <Text style={[styles.affirmationText, { color: theme.textColor }]} numberOfLines={2}>
          {RELAX_AFFIRMATIONS[affirmationIndex]}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 6,
    zIndex: 10,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  themeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  themeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  affirmationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  sparkleIcon: {
    marginRight: 8,
  },
  affirmationText: {
    fontSize: 12.5,
    fontWeight: '500',
    textAlign: 'center',
    letterSpacing: 0.2,
    flexShrink: 1,
  },
});
