
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius } from '../constants/tokens';
import { CONFIG, BRAND } from '../constants/config';

interface OnboardingScreenProps {
  onComplete: () => void;
  onRequestPermission: () => void;
}

export function OnboardingScreen({ onComplete, onRequestPermission }: OnboardingScreenProps) {
  const [step, setStep] = useState(0);
  const t = colors.light;

  const handleNext = () => {
    if (step === 0) {
      setStep(1);
    } else {
      onRequestPermission();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: t.bg }]}>
      {step === 0 ? (
        <View style={styles.content}>
          <View style={styles.actionsPreview}>
            <View style={styles.actionItem}>
              <View style={[styles.actionButton, { backgroundColor: t.error }]}>
                <Ionicons name="close" size={22} color="#fff" />
              </View>
              <Text style={[styles.actionLabel, { color: t.textSub }]}>Delete</Text>
            </View>
            <View style={styles.actionItem}>
              <View style={[styles.actionButton, { backgroundColor: t.warning }]}>
                <Ionicons name="star" size={22} color="#fff" />
              </View>
              <Text style={[styles.actionLabel, { color: t.textSub }]}>Fave</Text>
            </View>
            <View style={styles.actionItem}>
              <View style={[styles.actionButton, { backgroundColor: t.success }]}>
                <Ionicons name="checkmark" size={22} color="#fff" />
              </View>
              <Text style={[styles.actionLabel, { color: t.textSub }]}>Keep</Text>
            </View>
          </View>

          <Text style={[styles.title, { color: t.text }]}>
            Swipe through{'\n'}your camera roll
          </Text>
          <Text style={[styles.subtitle, { color: t.textSub }]}>
            Right to keep, left to delete,{'\n'}up to favourite — it's that simple.
          </Text>
        </View>
      ) : (
        <View style={styles.content}>
          <Text style={styles.emoji}>✨</Text>
          <Text style={[styles.title, { color: t.text }]}>
            Free to start.{'\n'}Pro when ready.
          </Text>
          <Text style={[styles.subtitle, { color: t.textSub }]}>
            {CONFIG.FREE_DAILY_SWIPES} swipes/day for free.{'\n'}Unlimited for {CONFIG.PRO_YEARLY_PRICE}/year.
          </Text>
        </View>
      )}

      <TouchableOpacity onPress={handleNext} style={styles.ctaButton}>
        <LinearGradient
          colors={[t.terracotta, t.peach]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.ctaGradient}
        >
          <Text style={styles.ctaText}>{step === 0 ? 'Next →' : 'Get Started'}</Text>
        </LinearGradient>
      </TouchableOpacity>

      <View style={styles.dots}>
        <View style={[styles.dot, { backgroundColor: step === 0 ? t.terracotta : t.surface }]} />
        <View style={[styles.dot, { backgroundColor: step === 1 ? t.terracotta : t.surface }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 100,
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.huge,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
  },
  actionsPreview: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  actionItem: {
    alignItems: 'center',
    gap: 6,
  },
  actionButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  title: {
    ...typography.displayMd,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    textAlign: 'center',
  },
  emoji: {
    fontSize: 64,
  },
  ctaButton: {
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  ctaGradient: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
  },
  ctaText: {
    ...typography.titleMd,
    color: '#fff',
    fontWeight: '700',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.lg,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});