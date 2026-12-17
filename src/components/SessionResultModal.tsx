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
        // User cancelled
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
        <View
          style={[
            styles.card,
            Platform.OS === 'web'
              ? ({
                  backdropFilter: 'blur(28px)',
                  WebkitBackdropFilter: 'blur(28px)',
                  boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
                } as any)
              : null,
          ]}
        >
          <View style={styles.iconCircle}>
            <LinearGradient
              colors={['rgba(163, 213, 228, 0.30)', 'rgba(22, 50, 74, 0.65)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 2L14.8 8.6L22 9.3L16.5 14L18.2 21L12 17.3L5.8 21L7.5 14L2 9.3L9.2 8.6L12 2Z"
                fill="#E5C88A"
              />
            </Svg>
          </View>

          <Text style={styles.heading}>Чудова практика!</Text>
          <Text style={styles.subheading}>
            {totalRounds} {roundsWord} завершено • Глибока ясність
          </Text>

          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>🔥 Час затримки</Text>
            <Text style={styles.metricValue}>{formattedTime} хв</Text>
          </View>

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

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleShare}
            style={[
              styles.shareButton,
              Platform.OS === 'web'
                ? ({
                    boxShadow: '0 0 30px rgba(136, 192, 208, 0.28)',
                  } as any)
                : null,
            ]}
          >
            <LinearGradient
              colors={['rgba(136, 192, 208, 0.26)', 'rgba(22, 50, 74, 0.78)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.shareGradient}
            >
              <Svg
                width={17}
                height={17}
                viewBox="0 0 24 24"
                fill="none"
                style={{ marginRight: 8 }}
              >
                <Circle cx="18" cy="5" r="3" stroke="#ECEFF4" strokeWidth="1.9" />
                <Circle cx="6" cy="12" r="3" stroke="#ECEFF4" strokeWidth="1.9" />
                <Circle cx="18" cy="19" r="3" stroke="#ECEFF4" strokeWidth="1.9" />
                <Line
                  x1="8.59"
                  y1="13.51"
                  x2="15.42"
                  y2="17.49"
                  stroke="#ECEFF4"
                  strokeWidth="1.9"
                />
                <Line
                  x1="15.41"
                  y1="6.51"
                  x2="8.59"
                  y2="10.49"
                  stroke="#ECEFF4"
                  strokeWidth="1.9"
                />
              </Svg>
              <Text style={styles.shareButtonText}>
                {copiedNotice ? 'Скопійовано!' : 'Поділитися результатом'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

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
    backgroundColor: 'rgba(14, 23, 34, 0.80)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    backgroundColor: 'rgba(21, 36, 54, 0.92)',
    borderWidth: 1.5,
    borderColor: 'rgba(136, 192, 208, 0.24)',
    paddingHorizontal: 22,
    paddingVertical: 26,
    alignItems: 'center',
    shadowColor: '#0E1722',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.6,
    shadowRadius: 34,
    elevation: 20,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(136, 192, 208, 0.40)',
    marginBottom: 14,
  },
  heading: {
    fontSize: 23,
    fontWeight: '700',
    color: NATURE_THEME.colors.textPrimary,
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  subheading: {
    fontSize: 12,
    fontWeight: '500',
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
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(136, 192, 208, 0.25)',
    alignItems: 'center',
    marginBottom: 14,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: NATURE_THEME.colors.champagneGold,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 32,
    fontWeight: '300',
    color: '#ECEFF4',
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
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  roundPillLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: NATURE_THEME.colors.textSecondary,
  },
  roundPillTime: {
    fontSize: 11.5,
    fontWeight: '700',
    color: NATURE_THEME.colors.champagneGold,
    fontVariant: ['tabular-nums'],
  },
  shareButton: {
    width: '100%',
    height: 48,
    borderRadius: NATURE_THEME.radius.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(136, 192, 208, 0.42)',
    marginBottom: 10,
  },
  shareGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareButtonText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#ECEFF4',
    letterSpacing: 0.3,
  },
  restartButton: {
    width: '100%',
    height: 44,
    borderRadius: NATURE_THEME.radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  restartButtonText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: NATURE_THEME.colors.textSecondary,
  },
});
