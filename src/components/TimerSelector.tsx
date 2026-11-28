import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TimerPreset, VisualTheme } from '../types/soundscapes';

interface TimerSelectorProps {
  timerPreset: TimerPreset;
  timerSecondsLeft: number | null;
  onSelectPreset: (preset: TimerPreset) => void;
  theme: VisualTheme;
}

const PRESETS: { label: string; value: TimerPreset }[] = [
  { label: '10 мин', value: 10 },
  { label: '20 мин', value: 20 },
  { label: '45 мин', value: 45 },
  { label: '60 мин', value: 60 },
  { label: '∞', value: null },
];

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const TimerSelector: React.FC<TimerSelectorProps> = ({
  timerPreset,
  timerSecondsLeft,
  onSelectPreset,
  theme,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.topInfo}>
        <View style={styles.timerBadge}>
          <Ionicons name="timer-outline" size={13} color={theme.accentColor} />
          <Text style={[styles.timerTitle, { color: theme.textColor }]}>
            {timerSecondsLeft !== null && timerSecondsLeft > 0
              ? `Осталось: ${formatTime(timerSecondsLeft)}`
              : 'Таймер сна'}
          </Text>
        </View>
      </View>

      <View style={styles.pillsRow}>
        {PRESETS.map((p) => {
          const isSelected = timerPreset === p.value;
          return (
            <TouchableOpacity
              key={p.label}
              activeOpacity={0.75}
              onPress={() => onSelectPreset(p.value)}
              style={[
                styles.pill,
                {
                  backgroundColor: isSelected ? theme.accentColor : theme.cardBg,
                  borderColor: isSelected ? theme.accentColor : theme.cardBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  { color: isSelected ? '#FFFFFF' : theme.textColor },
                  isSelected && styles.pillTextActive,
                ]}
              >
                {p.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    marginTop: 10,
    marginBottom: 6,
  },
  topInfo: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 6,
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  timerTitle: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  pillsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  pillTextActive: {
    fontWeight: '700',
  },
});
