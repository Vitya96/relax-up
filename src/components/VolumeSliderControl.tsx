import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  LayoutChangeEvent,
  GestureResponderEvent,
} from 'react-native';
import { VolumeIcon } from './AppIcons';
import { NATURE_THEME } from '../constants/theme';

interface VolumeSliderControlProps {
  volume: number; // 0.0 to 1.0
  soundEnabled: boolean;
  onChangeVolume: (vol: number) => void;
  onToggleMute: () => void;
}

export const VolumeSliderControl: React.FC<VolumeSliderControlProps> = ({
  volume,
  soundEnabled,
  onChangeVolume,
  onToggleMute,
}) => {
  const [trackWidth, setTrackWidth] = useState<number>(140);
  const safeVolume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0;
  const percent = Math.round((soundEnabled ? safeVolume : 0) * 100);

  const handleTrackLayout = (e: LayoutChangeEvent) => {
    setTrackWidth(Math.max(60, e.nativeEvent.layout.width));
  };

  const handleTouchSeek = (e: GestureResponderEvent) => {
    if (trackWidth <= 0) return;
    const x = Number(e.nativeEvent.locationX);
    if (!Number.isFinite(x)) return;
    const ratio = Math.max(0, Math.min(1, x / trackWidth));
    onChangeVolume(Math.round(ratio * 100) / 100);
  };

  return (
    <View
      style={[
        styles.container,
        Platform.OS === 'web'
          ? ({
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
            } as any)
          : null,
      ]}
    >
      {/* Quick Mute Toggle (44x44 touch target via hitSlop) */}
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onToggleMute}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={styles.muteBtn}
        accessibilityLabel={soundEnabled ? 'Вимкнути фоновий звук' : 'Увімкнути фоновий звук'}
      >
        <VolumeIcon
          size={17}
          strokeWidth={2}
          enabled={soundEnabled && volume > 0}
          color={
            soundEnabled && volume > 0
              ? NATURE_THEME.colors.auroraMint
              : NATURE_THEME.colors.textMuted
          }
        />
      </TouchableOpacity>

      <Text style={styles.label}>
        Фоновий звук: <Text style={styles.percentText}>{percent}%</Text>
      </Text>

      {/* Interactive Slider */}
      <View style={styles.sliderWrap}>
        {Platform.OS === 'web' ? (
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={percent}
            aria-label="Гучність фонового звуку"
            onChange={(e) => {
              const raw = Number(e.target.value);
              const clamped = Number.isFinite(raw)
                ? Math.max(0, Math.min(1, raw / 100))
                : 0;
              onChangeVolume(clamped);
            }}
            style={{
              width: '100%',
              height: '20px',
              accentColor: '#8AE3C3',
              cursor: 'pointer',
              background: 'transparent',
              margin: 0,
            }}
          />
        ) : (
          <View
            style={styles.nativeTrackOuter}
            onLayout={handleTrackLayout}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={handleTouchSeek}
            onResponderMove={handleTouchSeek}
          >
            <View style={styles.nativeTrackBg}>
              <View
                style={[
                  styles.nativeTrackFill,
                  { width: `${percent}%` },
                ]}
              />
            </View>
            <View
              style={[
                styles.nativeThumb,
                { left: `${Math.max(0, Math.min(92, percent - 4))}%` },
              ]}
            />
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: NATURE_THEME.radius.md,
    backgroundColor: NATURE_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: NATURE_THEME.colors.cardBorder,
    gap: 8,
  },
  muteBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11.5,
    fontWeight: '500',
    color: NATURE_THEME.colors.textSecondary,
    minWidth: 118,
  },
  percentText: {
    fontWeight: '700',
    color: NATURE_THEME.colors.champagneGold,
    fontVariant: ['tabular-nums'],
  },
  sliderWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  nativeTrackOuter: {
    height: 32,
    justifyContent: 'center',
  },
  nativeTrackBg: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    overflow: 'hidden',
  },
  nativeTrackFill: {
    height: '100%',
    backgroundColor: NATURE_THEME.colors.auroraMint,
  },
  nativeThumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: NATURE_THEME.colors.champagneGold,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
});
