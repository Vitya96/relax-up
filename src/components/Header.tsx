import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PatternTheme, SessionDuration } from '../types/breathing';

interface HeaderProps {
  theme: PatternTheme;
  cycleCount: number;
  elapsedSeconds: number;
  targetDuration: SessionDuration;
  ambientEnabled: boolean;
  chimeEnabled: boolean;
  hapticsEnabled: boolean;
  onToggleAmbient: () => void;
  onToggleChime: () => void;
  onToggleHaptics: () => void;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  cycleCount,
  elapsedSeconds,
  targetDuration,
  ambientEnabled,
  chimeEnabled,
  hapticsEnabled,
  onToggleAmbient,
  onToggleChime,
  onToggleHaptics,
}) => {
  return (
    <View style={styles.container}>
      {/* Brand & Stats Header */}
      <View style={styles.topRow}>
        <View>
          <Text style={styles.brandTitle}>RELAXUP</Text>
          <Text style={[styles.brandSubtitle, { color: theme.textSecondary }]}>
            MINDFUL BREATH
          </Text>
        </View>

        {/* Quick Audio & Haptic Controls */}
        <View style={styles.togglesGroup}>
          {/* Ambient Sound */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onToggleAmbient}
            style={[
              styles.iconButton,
              ambientEnabled && {
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                borderColor: theme.primaryGlow,
              },
            ]}
            accessibilityLabel="Toggle ambient sound"
          >
            <Ionicons
              name={ambientEnabled ? 'musical-notes' : 'musical-notes-outline'}
              size={17}
              color={ambientEnabled ? theme.accentSoft : '#68777A'}
            />
          </TouchableOpacity>

          {/* Chime Sound */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onToggleChime}
            style={[
              styles.iconButton,
              chimeEnabled && {
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                borderColor: theme.primaryGlow,
              },
            ]}
            accessibilityLabel="Toggle transition chime"
          >
            <Ionicons
              name={chimeEnabled ? 'notifications' : 'notifications-outline'}
              size={17}
              color={chimeEnabled ? theme.accentSoft : '#68777A'}
            />
          </TouchableOpacity>

          {/* Haptics */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onToggleHaptics}
            style={[
              styles.iconButton,
              hapticsEnabled && {
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                borderColor: theme.primaryGlow,
              },
            ]}
            accessibilityLabel="Toggle haptic feedback"
          >
            <Ionicons
              name={hapticsEnabled ? 'phone-portrait' : 'phone-portrait-outline'}
              size={17}
              color={hapticsEnabled ? theme.accentSoft : '#68777A'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Session Progress Chip */}
      <View style={styles.statsBar}>
        <View style={styles.statChip}>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>CYCLE</Text>
          <Text style={styles.statValue}>{cycleCount}</Text>
        </View>

        <View style={styles.statChip}>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>TIME</Text>
          <Text style={styles.statValue}>
            {formatTime(elapsedSeconds)}
            {targetDuration ? ` / ${formatTime(targetDuration)}` : ' (∞)'}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 4,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 4,
  },
  brandSubtitle: {
    fontSize: 9.5,
    fontWeight: '600',
    letterSpacing: 2,
    marginTop: 2,
  },
  togglesGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  statValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E0E8E9',
    letterSpacing: 0.5,
  },
});
