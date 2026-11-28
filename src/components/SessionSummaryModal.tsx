import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PatternTheme } from '../types/breathing';

interface SessionSummaryModalProps {
  visible: boolean;
  onClose: () => void;
  onRestart: () => void;
  cycleCount: number;
  totalSeconds: number;
  patternName: string;
  theme: PatternTheme;
}

export const SessionSummaryModal: React.FC<SessionSummaryModalProps> = ({
  visible,
  onClose,
  onRestart,
  cycleCount,
  totalSeconds,
  patternName,
  theme,
}) => {
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  const timeDisplay =
    minutes > 0
      ? `${minutes} min ${remainingSeconds > 0 ? `${remainingSeconds}s` : ''}`
      : `${totalSeconds} seconds`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: theme.bgDark,
              borderColor: theme.primaryMuted,
            },
          ]}
        >
          {/* Peaceful Icon */}
          <View
            style={[
              styles.iconWrapper,
              { backgroundColor: theme.primaryMuted, borderColor: theme.primaryGlow },
            ]}
          >
            <Ionicons name="sparkles" size={32} color={theme.accentSoft} />
          </View>

          <Text style={styles.title}>Session Complete</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Take a gentle moment to notice how your mind and body feel right now.
          </Text>

          {/* Stats Summary Cards */}
          <View style={styles.statsRow}>
            <View
              style={[
                styles.statBox,
                { backgroundColor: theme.cardBg, borderColor: 'rgba(255, 255, 255, 0.08)' },
              ]}
            >
              <Text style={[styles.statValue, { color: theme.accentSoft }]}>
                {cycleCount}
              </Text>
              <Text style={styles.statLabel}>CYCLES</Text>
            </View>

            <View
              style={[
                styles.statBox,
                { backgroundColor: theme.cardBg, borderColor: 'rgba(255, 255, 255, 0.08)' },
              ]}
            >
              <Text style={[styles.statValue, { color: theme.accentSoft }]}>
                {timeDisplay}
              </Text>
              <Text style={styles.statLabel}>MINDFUL TIME</Text>
            </View>
          </View>

          <Text style={[styles.patternTag, { color: theme.textSecondary }]}>
            Technique: <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>{patternName}</Text>
          </Text>

          {/* Action Buttons */}
          <View style={styles.buttonGroup}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onRestart}
              style={[
                styles.primaryButton,
                { backgroundColor: theme.primaryGlow },
              ]}
            >
              <Text style={styles.primaryButtonText}>Breathe Again</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  container: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    borderWidth: 1.5,
    padding: 26,
    alignItems: 'center',
  },
  iconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#7B898C',
    letterSpacing: 1.2,
  },
  patternTag: {
    fontSize: 12,
    fontWeight: '400',
    marginBottom: 22,
  },
  buttonGroup: {
    width: '100%',
    gap: 10,
  },
  primaryButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#060809',
    letterSpacing: 0.3,
  },
  secondaryButton: {
    width: '100%',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8D9B9D',
  },
});
