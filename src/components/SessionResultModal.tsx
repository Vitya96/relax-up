import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import { RoundResult } from '../types/wimHof';
import { NATURE_THEME } from '../constants/theme';
import { safeHaptic } from '../utils/haptics';

interface SessionResultModalProps {
  visible: boolean;
  roundHistory: RoundResult[];
  totalRounds: number;
  onRestart: () => void;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const SessionResultModal: React.FC<SessionResultModalProps> = ({
  visible,
  roundHistory,
  totalRounds,
  onRestart,
}) => {
  const [copiedNotice, setCopiedNotice] = useState(false);

  const bestRetention =
    roundHistory.length > 0
      ? Math.max(...roundHistory.map((r) => r.retentionSeconds))
      : 0;

  const formattedTime = formatTime(bestRetention);

  const roundsWord =
    totalRounds === 1 ? 'раунд' : totalRounds >= 2 && totalRounds <= 4 ? 'раунди' : 'раундів';

  const handleShare = async () => {
    safeHaptic.selection(true);
    const shareUrl =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? window.location.href
        : 'https://vitya96.github.io/relax-up/';

    const shareData = {
      title: 'RelaxUp — Дихання за Вімом Хофом',
      text: `Я протримав затримку дихання ${formattedTime} у практиці RelaxUp! Спробуй і ти:`,
      url: shareUrl,
    };

    if (
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User cancelled or share sheet rejected; fall through cleanly
      }
    }

    if (
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      try {
        await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
        setCopiedNotice(true);
        if (typeof alert === 'function') {
          alert('Результат скопійовано в буфер обміну!');
        }
        setTimeout(() => setCopiedNotice(false), 3000);
      } catch {}
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onRestart}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {/* Decorative Sparkle Crown */}
          <View style={styles.iconCircle}>
            <LinearGradient
              colors={['#60A5FA', '#2563EB']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 2L14.8 8.6L22 9.3L16.5 14L18.2 21L12 17.3L5.8 21L7.5 14L2 9.3L9.2 8.6L12 2Z"
                fill="#FFFFFF"
              />
            </Svg>
          </View>

          <Text style={styles.heading}>Чудова практика!</Text>
          <Text style={styles.subheading}>
            {totalRounds} {roundsWord} завершено • Відмінна оксигенація
          </Text>

          {/* Best Retention Time Highlight */}
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>🔥 Час затримки</Text>
            <Text style={styles.metricValue}>{formattedTime} хв</Text>
          </View>

          {/* Round Breakdown Chips */}
          {roundHistory.length > 0 && (
            <View style={styles.roundsRow}>
              {roundHistory.map((item, idx) => (
                <View key={idx} style={styles.roundPill}>
                  <Text style={styles.roundPillLabel}>Раунд {item.roundNumber}:</Text>
                  <Text style={styles.roundPillTime}>
                    {formatTime(item.retentionSeconds)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Primary Share Action Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleShare}
            style={styles.shareButton}
          >
            <LinearGradient
              colors={['#2563EB', '#1D4ED8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.shareGradient}
            >
              <Svg
                width={18}
                height={18}
                viewBox="0 0 24 24"
                fill="none"
                style={{ marginRight: 8 }}
              >
                <Circle cx="18" cy="5" r="3" stroke="#FFFFFF" strokeWidth="2.2" />
                <Circle cx="6" cy="12" r="3" stroke="#FFFFFF" strokeWidth="2.2" />
                <Circle cx="18" cy="19" r="3" stroke="#FFFFFF" strokeWidth="2.2" />
                <Line
                  x1="8.59"
                  y1="13.51"
                  x2="15.42"
                  y2="17.49"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                />
                <Line
                  x1="15.41"
                  y1="6.51"
                  x2="8.59"
                  y2="10.49"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                />
              </Svg>
              <Text style={styles.shareButtonText}>
                {copiedNotice ? 'Скопійовано!' : 'Поділитися результатом'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Secondary Restart Button */}
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              safeHaptic.selection(true);
              onRestart();
            }}
            style={styles.restartButton}
          >
            <Text style={styles.restartButtonText}>Почати знову</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 22,
    paddingVertical: 26,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 30,
    elevation: 18,
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 14,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  heading: {
    fontSize: 24,
    fontWeight: '800',
    color: NATURE_THEME.colors.textPrimary,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  subheading: {
    fontSize: 12.5,
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 18,
  },
  metricBox: {
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(239, 246, 255, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(147, 197, 253, 0.65)',
    alignItems: 'center',
    marginBottom: 14,
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E40AF',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1E3A8A',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  roundsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  roundPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.7)',
  },
  roundPillLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
  },
  roundPillTime: {
    fontSize: 11.5,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  shareButton: {
    width: '100%',
    height: 50,
    borderRadius: NATURE_THEME.radius.pill,
    overflow: 'hidden',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 10,
  },
  shareGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  restartButton: {
    width: '100%',
    height: 44,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  restartButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
  },
});
