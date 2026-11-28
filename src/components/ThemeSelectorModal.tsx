import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { VisualTheme, VisualThemeId } from '../types/soundscapes';
import { VISUAL_THEMES } from '../constants/themes';
import { safeHaptic } from '../utils/haptics';

interface ThemeSelectorModalProps {
  visible: boolean;
  currentThemeId: VisualThemeId;
  onSelectTheme: (theme: VisualTheme) => void;
  onClose: () => void;
  theme: VisualTheme;
}

export const ThemeSelectorModal: React.FC<ThemeSelectorModalProps> = ({
  visible,
  currentThemeId,
  onSelectTheme,
  onClose,
  theme,
}) => {
  const handleSelect = (t: VisualTheme) => {
    safeHaptic.selection(true);
    onSelectTheme(t);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: theme.textColor }]}>Атмосфера и темы</Text>
              <Text style={[styles.subtitle, { color: theme.subtextColor }]}>
                Выберите живой визуальный холст
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={20} color={theme.textColor} />
            </TouchableOpacity>
          </View>

          {/* List of 4 Themes */}
          <ScrollView contentContainerStyle={styles.list}>
            {VISUAL_THEMES.map((t) => {
              const isSelected = t.id === currentThemeId;
              return (
                <TouchableOpacity
                  key={t.id}
                  activeOpacity={0.85}
                  onPress={() => handleSelect(t)}
                  style={[
                    styles.themeItem,
                    {
                      borderColor: isSelected ? t.accentColor : 'rgba(0,0,0,0.08)',
                    },
                    isSelected && styles.themeItemSelected,
                  ]}
                >
                  {/* Theme Gradient Preview Circle */}
                  <LinearGradient
                    colors={t.gradientColors}
                    style={styles.previewCircle}
                  />

                  <View style={styles.themeInfo}>
                    <Text style={[styles.themeName, { color: t.textColor }]}>{t.name}</Text>
                    <Text style={[styles.themeSub, { color: t.subtextColor }]}>{t.subtitle}</Text>
                  </View>

                  {isSelected && (
                    <View style={[styles.checkCircle, { backgroundColor: t.accentColor }]}>
                      <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 28,
    borderWidth: 1.5,
    padding: 22,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '400',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  list: {
    gap: 10,
  },
  themeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  themeItemSelected: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  previewCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    marginRight: 12,
  },
  themeInfo: {
    flex: 1,
  },
  themeName: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  themeSub: {
    fontSize: 11.5,
    fontWeight: '400',
    marginTop: 2,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
});
