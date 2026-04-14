import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as MediaLibrary from 'expo-media-library';
import { PickHeartLogo } from '../components/PickHeartLogo';
import { typography, spacing, radius } from '../constants/tokens';
import { BRAND } from '../constants/config';
import { useColors } from '../hooks/useColors';
import { useTheme } from '../context/ThemeContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingScreenProps {
  onComplete: () => void;
  onRequestPermission: () => void;
}

const STEPS = [
  {
    icon: 'images-outline',
    title: 'Declutter with joy',
    subtitle: 'Swipe through your photos like a game. Left to delete, right to keep, up to favorite.',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'Your photos stay yours',
    subtitle: 'We never upload your photos. Everything happens on your device, privately and securely.',
  },
];

export function OnboardingScreen({ onComplete, onRequestPermission }: OnboardingScreenProps) {
  const t = useColors();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [isRequesting, setIsRequesting] = useState(false);
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const iconRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    animateIn();
  }, [step]);

  const animateIn = () => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    scaleAnim.setValue(0.8);
    iconRotate.setValue(0);

    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 8, tension: 40, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, tension: 50, useNativeDriver: true }),
      Animated.timing(iconRotate, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();
  };

  const animateOut = (callback: () => void) => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: -30, duration: 200, useNativeDriver: true }),
    ]).start(callback);
  };

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      animateOut(() => setStep(step + 1));
    }
  };

  const handleGetStarted = async () => {
    setIsRequesting(true);
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status === 'granted') {
        onRequestPermission();
      } else {
        onComplete();
      }
    } catch {
      onComplete();
    }
  };

  const currentStep = STEPS[step];
  const isLastStep = step === STEPS.length - 1;

  const iconSpin = iconRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      {/* Skip button */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onComplete} style={styles.skipButton}>
          <Text style={[styles.skipText, { color: t.textMuted }]}>Skip</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Logo */}
        <Animated.View style={[styles.logoContainer, { transform: [{ scale: scaleAnim }] }]}>
          <PickHeartLogo size={64} darkMode={isDark} />
        </Animated.View>

        {/* Icon */}
        <Animated.View 
          style={[
            styles.iconContainer, 
            { backgroundColor: `${t.terracotta}15`, opacity: fadeAnim, transform: [{ rotate: iconSpin }] }
          ]}
        >
          <Ionicons name={currentStep.icon as any} size={48} color={t.terracotta} />
        </Animated.View>

        {/* Text */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <Text style={[styles.title, { color: t.text }]}>{currentStep.title}</Text>
          <Text style={[styles.subtitle, { color: t.textSub }]}>{currentStep.subtitle}</Text>
        </Animated.View>

        {/* Demo swipe hint on first step */}
        {step === 0 && (
          <Animated.View style={[styles.swipeDemo, { opacity: fadeAnim }]}>
            <View style={styles.swipeHints}>
              <View style={[styles.swipeHint, { backgroundColor: `${t.error}20` }]}>
                <Ionicons name="arrow-back" size={16} color={t.error} />
                <Text style={[styles.swipeHintText, { color: t.error }]}>Delete</Text>
              </View>
              <View style={[styles.swipeHint, { backgroundColor: `${t.warning}20` }]}>
                <Ionicons name="arrow-up" size={16} color={t.warning} />
                <Text style={[styles.swipeHintText, { color: t.warning }]}>Fave</Text>
              </View>
              <View style={[styles.swipeHint, { backgroundColor: `${t.success}20` }]}>
                <Ionicons name="arrow-forward" size={16} color={t.success} />
                <Text style={[styles.swipeHintText, { color: t.success }]}>Keep</Text>
              </View>
            </View>
          </Animated.View>
        )}
      </View>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
        {/* Dots */}
        <View style={styles.dots}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                { backgroundColor: i === step ? t.terracotta : t.border },
                i === step && styles.dotActive,
              ]}
            />
          ))}
        </View>

        {/* Button */}
        <TouchableOpacity 
          onPress={isLastStep ? handleGetStarted : handleNext} 
          style={styles.button}
          disabled={isRequesting}
        >
          <LinearGradient
            colors={[t.terracotta, t.peach]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.buttonGradient}
          >
            <Text style={styles.buttonText}>
              {isRequesting ? 'Requesting...' : isLastStep ? 'Get Started' : 'Next'}
            </Text>
            {!isLastStep && <Ionicons name="arrow-forward" size={20} color="#fff" />}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  skipButton: { padding: spacing.xs },
  skipText: { ...typography.body, fontWeight: '500' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xxxl },
  logoContainer: { marginBottom: spacing.xl },
  iconContainer: { width: 100, height: 100, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  title: { ...typography.displaySm, textAlign: 'center', marginBottom: spacing.sm },
  subtitle: { ...typography.body, textAlign: 'center', lineHeight: 24 },
  swipeDemo: { marginTop: spacing.xl },
  swipeHints: { flexDirection: 'row', gap: spacing.sm },
  swipeHint: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.lg },
  swipeHintText: { fontSize: 13, fontWeight: '600' },
  footer: { paddingHorizontal: spacing.xl },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs, marginBottom: spacing.lg },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
  button: { borderRadius: radius.xl, overflow: 'hidden' },
  buttonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  buttonText: { ...typography.titleMd, color: '#fff', fontWeight: '700' },
});
