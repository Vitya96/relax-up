import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PatternTheme, SessionDuration } from '../types/breathing';
import { SESSION_DURATIONS } from '../constants/theme';
import { safeHaptic } from '../utils/haptics';

interface ControlsProps {
  isActive: boolean;
  onTogglePlayPause: () => void;
  onReset: () => void;
  targetDuration: SessionDuration;
  onSelectDuration: (duration: SessionDuration) => void;
  theme: PatternTheme;
  hapticsEnabled: boolean;
}

export const Controls: React.FC<ControlsProps> = ({
  isActive,
  onTogglePlayPause,
  onReset,
  targetDuration,
  onSelectDuration,
  theme,
  hapticsEnabled,
}) => {
  const handlePlayPause = () => {
    safeHaptic.selection(hapticsEnabled);
    onTogglePlayPause();
  };

  const handleReset = () => {
    safeHaptic.selection(hapticsEnabled);
    onReset();
  };

  const handleDurationSelect = (duration: SessionDuration) => {
    safeHaptic.selection(hapticsEnabled);
    onSelectDuration(duration);
  };

  return (
    <View style={styles.container}>
      {/* Duration Selector Pills */}
      <View style={styles.durationRow}>
        {SESSION_DURATIONS.map((item) => {
          const isSelected = targetDuration === item.value;
          return (
            <TouchableOpacity
              key={item.label}
              activeOpacity={0.75}
              onPress={() => handleDurationSelect(item.value as SessionDuration)}
              style={[
                styles.durationPill,
                isSelected && {
                  backgroundColor: 'rgba(255, 255, 255, 0.14)',
                  borderColor: theme.primaryGlow,
                },
              ]}
            >
              <Text
                style={[
                  styles.durationText,
                  { color: isSelected ? theme.accentSoft : '#7D8C8E' },
                  isSelected && styles.durationTextSelected,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Primary Action Buttons */}
      <View style={styles.actionsRow}>
        {/* Reset / Restart Button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleReset}
          style={styles.secondaryButton}
          accessibilityLabel="Reset breathing session"
        >
          <Ionicons name="refresh" size={20} color="#8A999B" />
        </TouchableOpacity>

        {/* Big Meditative Play / Pause Button */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handlePlayPause}
          style={[
            styles.playButton,
            {
              backgroundColor: theme.primaryGlow,
              shadowColor: theme.primaryGlow,
            },
          ]}
          accessibilityLabel={isActive ? 'Pause session' : 'Start session'}
        >
          <Ionicons
            name={isActive ? 'pause' : 'play'}
            size={34}
            color="#050708"
            style={isActive ? undefined : styles.playIconOffset}
          />
        </TouchableOpacity>

        {/* Space balancer placeholder */}
        <View style={styles.buttonPlaceholder} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  durationRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 22,
  },
  durationPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  durationText: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  durationTextSelected: {
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    position: 'relative',
  },
  secondaryButton: {
    position: 'absolute',
    left: 28,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  playButton: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.55,
    shadowRadius: 18,
    elevation: 12,
  },
  playIconOffset: {
    marginLeft: 4,
  },
  buttonPlaceholder: {
    position: 'absolute',
    right: 28,
    width: 48,
    height: 48,
  },
});
