import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SoundCategoryId, SoundItem, VisualTheme } from '../types/soundscapes';
import { SOUND_CATEGORIES } from '../constants/sounds';
import { safeHaptic } from '../utils/haptics';

interface SoundMixerProps {
  activeSoundVolumes: Record<string, number>;
  onToggleSound: (sound: SoundItem) => void;
  onSetVolume: (soundId: string, volume: number) => void;
  onClearAll: () => void;
  theme: VisualTheme;
}

export const SoundMixer: React.FC<SoundMixerProps> = ({
  activeSoundVolumes,
  onToggleSound,
  onSetVolume,
  onClearAll,
  theme,
}) => {
  const [selectedCatId, setSelectedCatId] = useState<SoundCategoryId>('water');

  const selectedCategory =
    SOUND_CATEGORIES.find((c) => c.id === selectedCatId) || SOUND_CATEGORIES[0];

  const activeCount = Object.keys(activeSoundVolumes).length;

  return (
    <View style={[styles.container, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
      {/* Category Tabs & Header */}
      <View style={styles.headerRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScroll}
        >
          {SOUND_CATEGORIES.map((cat) => {
            const isCatActive = cat.id === selectedCatId;
            // Check if any sound in this category is playing
            const catActiveSoundsCount = cat.sounds.filter(
              (s) => activeSoundVolumes[s.id] !== undefined
            ).length;

            return (
              <TouchableOpacity
                key={cat.id}
                activeOpacity={0.8}
                onPress={() => {
                  safeHaptic.selection(true);
                  setSelectedCatId(cat.id);
                }}
                style={[
                  styles.catTab,
                  isCatActive && {
                    backgroundColor: theme.accentColor,
                    borderColor: theme.accentColor,
                  },
                ]}
              >
                <Ionicons
                  name={cat.icon as any}
                  size={14}
                  color={isCatActive ? '#FFFFFF' : theme.textColor}
                />
                <Text
                  style={[
                    styles.catTabText,
                    { color: isCatActive ? '#FFFFFF' : theme.textColor },
                  ]}
                >
                  {cat.title}
                </Text>
                {catActiveSoundsCount > 0 && (
                  <View
                    style={[
                      styles.dotBadge,
                      { backgroundColor: isCatActive ? '#FFFFFF' : theme.accentColor },
                    ]}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Clear All button if sounds active */}
        {activeCount > 0 && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onClearAll}
            style={styles.clearBtn}
            accessibilityLabel="Очистить все звуки"
          >
            <Ionicons name="trash-outline" size={15} color={theme.subtextColor} />
          </TouchableOpacity>
        )}
      </View>

      {/* Grid of Sound Cards for Selected Category */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.soundsGrid}
        style={styles.scrollArea}
      >
        {selectedCategory.sounds.map((sound) => {
          const isSoundActive = activeSoundVolumes[sound.id] !== undefined;
          const currentVol = activeSoundVolumes[sound.id] ?? sound.defaultVolume;

          return (
            <View
              key={sound.id}
              style={[
                styles.soundCard,
                {
                  borderColor: isSoundActive ? theme.accentColor : 'rgba(0,0,0,0.06)',
                  backgroundColor: isSoundActive ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.45)',
                },
                isSoundActive && styles.soundCardActive,
              ]}
            >
              {/* Tap anywhere on header to toggle sound */}
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => onToggleSound(sound)}
                style={styles.cardHeader}
              >
                <View
                  style={[
                    styles.soundIconCircle,
                    {
                      backgroundColor: isSoundActive ? theme.accentColor : 'rgba(0,0,0,0.05)',
                    },
                  ]}
                >
                  <Ionicons
                    name={sound.icon as any}
                    size={17}
                    color={isSoundActive ? '#FFFFFF' : theme.textColor}
                  />
                </View>

                <View style={styles.soundTextContainer}>
                  <Text
                    style={[
                      styles.soundTitle,
                      { color: theme.textColor },
                      isSoundActive && styles.soundTitleActive,
                    ]}
                    numberOfLines={1}
                  >
                    {sound.title}
                  </Text>
                  <Text style={[styles.soundSubtitle, { color: theme.subtextColor }]} numberOfLines={1}>
                    {sound.subtitle}
                  </Text>
                </View>

                {/* Active check indicator */}
                <View
                  style={[
                    styles.toggleCircle,
                    {
                      borderColor: isSoundActive ? theme.accentColor : 'rgba(0,0,0,0.15)',
                      backgroundColor: isSoundActive ? theme.accentColor : 'transparent',
                    },
                  ]}
                >
                  {isSoundActive && <Ionicons name="checkmark" size={12} color="#FFFFFF" />}
                </View>
              </TouchableOpacity>

              {/* Volume Slider / Stepper when Active */}
              {isSoundActive && (
                <View style={styles.volumeRow}>
                  <TouchableOpacity
                    activeOpacity={0.6}
                    onPress={() => onSetVolume(sound.id, currentVol - 0.15)}
                    style={styles.volStepBtn}
                  >
                    <Ionicons name="remove" size={14} color={theme.textColor} />
                  </TouchableOpacity>

                  {/* Volume Bar */}
                  <View style={styles.volTrack}>
                    <View
                      style={[
                        styles.volFill,
                        {
                          width: `${Math.round(currentVol * 100)}%`,
                          backgroundColor: theme.accentColor,
                        },
                      ]}
                    />
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.6}
                    onPress={() => onSetVolume(sound.id, currentVol + 0.15)}
                    style={styles.volStepBtn}
                  >
                    <Ionicons name="add" size={14} color={theme.textColor} />
                  </TouchableOpacity>

                  <Text style={[styles.volPercent, { color: theme.subtextColor }]}>
                    {Math.round(currentVol * 100)}%
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1.5,
    paddingVertical: 12,
    maxHeight: 280,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginBottom: 10,
    gap: 8,
  },
  tabsScroll: {
    gap: 6,
    paddingRight: 6,
  },
  catTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  catTabText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  dotBadge: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginLeft: 1,
  },
  clearBtn: {
    padding: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  scrollArea: {
    paddingHorizontal: 12,
  },
  soundsGrid: {
    gap: 8,
    paddingBottom: 6,
  },
  soundCard: {
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
  },
  soundCardActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  soundIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  soundTextContainer: {
    flex: 1,
  },
  soundTitle: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  soundTitleActive: {
    fontWeight: '700',
  },
  soundSubtitle: {
    fontSize: 10.5,
    fontWeight: '400',
    marginTop: 1,
  },
  toggleCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    gap: 6,
  },
  volStepBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  volTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.08)',
    overflow: 'hidden',
  },
  volFill: {
    height: '100%',
    borderRadius: 3,
  },
  volPercent: {
    fontSize: 10.5,
    fontWeight: '600',
    width: 34,
    textAlign: 'right',
  },
});
