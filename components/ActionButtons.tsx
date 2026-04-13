import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, shadows } from '../constants/tokens';

interface ActionButtonsProps {
  onDelete: () => void;
  onFave: () => void;
  onKeep: () => void;
  disabled?: boolean;
  darkMode?: boolean;
}

export function ActionButtons({
  onDelete,
  onFave,
  onKeep,
  disabled = false,
  darkMode = false,
}: ActionButtonsProps) {
  const t = darkMode ? colors.dark : colors.light;
  
  const handlePress = (action: () => void, hapticType: 'light' | 'medium' | 'heavy') => {
    if (disabled) return;
    
    Haptics.impactAsync(
      hapticType === 'light' 
        ? Haptics.ImpactFeedbackStyle.Light
        : hapticType === 'medium'
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Heavy
    );
    
    action();
  };
  
  return (
    <View style={styles.container}>
      {/* Delete */}
      <TouchableOpacity
        onPress={() => handlePress(onDelete, 'medium')}
        disabled={disabled}
        style={[
          styles.button,
          styles.buttonSmall,
          { backgroundColor: t.error },
          disabled && styles.disabled,
        ]}
        accessibilityLabel="Delete photo"
        accessibilityRole="button"
      >
        <Ionicons name="close" size={24} color="#fff" />
      </TouchableOpacity>
      
      {/* Favourite */}
      <TouchableOpacity
        onPress={() => handlePress(onFave, 'light')}
        disabled={disabled}
        style={[
          styles.button,
          styles.buttonMedium,
          { backgroundColor: t.warning },
          disabled && styles.disabled,
        ]}
        accessibilityLabel="Add to favourites"
        accessibilityRole="button"
      >
        <Ionicons name="star" size={26} color="#fff" />
      </TouchableOpacity>
      
      {/* Keep */}
      <TouchableOpacity
        onPress={() => handlePress(onKeep, 'heavy')}
        disabled={disabled}
        style={[
          styles.button,
          styles.buttonLarge,
          { backgroundColor: t.success },
          disabled && styles.disabled,
        ]}
        accessibilityLabel="Keep photo"
        accessibilityRole="button"
      >
        <Ionicons name="checkmark" size={32} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
  },
  button: {
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  buttonSmall: {
    width: 52,
    height: 52,
  },
  buttonMedium: {
    width: 56,
    height: 56,
  },
  buttonLarge: {
    width: 64,
    height: 64,
  },
  disabled: {
    opacity: 0.5,
  },
});
