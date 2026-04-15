import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as MediaLibrary from 'expo-media-library';
import { PickHeartLogo } from '../components/PickHeartLogo';
import { typography, spacing, radius } from '../constants/tokens';
import { useColors } from '../hooks/useColors';
import { useTheme } from '../context/ThemeContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingScreenProps {
  onComplete: () => void;
  onRequestPermission: () => void;
}

interface OnboardingStep {
  id: string;
  title: string;
  subtitle: string;
  icon?: string;
  visual?: 'logo' | 'swipe-demo' | 'filters' | 'privacy';
}

const STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    title: 'Declutter with joy',
    subtitle: 'Swipe through your camera roll and decide what stays, what goes, and what you love.',
    visual: 'logo',
  },
  {
    id: 'swipe',
    title: 'Swipe to decide',
    subtitle: 'Left to delete, right to keep, up to favorite. It\'s that simple.',
    visual: 'swipe-demo',
  },
  {
    id: 'filters',
    title: 'Find what matters',
    subtitle: 'Filter by date, size, or media type. Target old photos or big videos first.',
    visual: 'filters',
  },
  {
    id: 'privacy',
    title: 'Your photos stay yours',
    subtitle: 'Everything happens on your device. We never see or upload your photos.',
    visual: 'privacy',
  },
];

export function OnboardingScreen({ onComplete, onRequestPermission }: OnboardingScreenProps) {
  const t = useColors();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [currentStep, setCurrentStep] = useState(0);
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const swipeLeftAnim = useRef(new Animated.Value(0)).current;
  const swipeRightAnim = useRef(new Animated.Value(0)).current;
  const swipeUpAnim = useRef(new Animated.Value(0)).current;
  
  const step = STEPS[currentStep];
  const isLastStep = currentStep === STEPS.length - 1;

  useEffect(() => {
    // Reset and animate on step change
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    scaleAnim.setValue(0.95);
    
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 8, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, useNativeDriver: true }),
    ]).start();

    // Swipe demo animation
    if (step.visual === 'swipe-demo') {
      runSwipeDemo();
    }
  }, [currentStep]);

  const runSwipeDemo = () => {
    swipeLeftAnim.setValue(0);
    swipeRightAnim.setValue(0);
    swipeUpAnim.setValue(0);

    Animated.sequence([
      Animated.delay(500),
      // Swipe left
      Animated.timing(swipeLeftAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(swipeLeftAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      Animated.delay(300),
      // Swipe right
      Animated.timing(swipeRightAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(swipeRightAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      Animated.delay(300),
      // Swipe up
      Animated.timing(swipeUpAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(swipeUpAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => {
      // Loop the demo
      if (step.visual === 'swipe-demo') {
        setTimeout(runSwipeDemo, 1000);
      }
    });
  };

  const handleNext = async () => {
    if (isLastStep) {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status === 'granted') {
        onRequestPermission();
      } else {
        onComplete();
      }
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleSkip = () => {
    setCurrentStep(STEPS.length - 1);
  };

  const renderVisual = () => {
    switch (step.visual) {
      case 'logo':
        return (
          <Animated.View style={[styles.visualContainer, { transform: [{ scale: scaleAnim }] }]}>
            <View style={[styles.logoCircle, { backgroundColor: `${t.terracotta}15` }]}>
              <PickHeartLogo size={80} darkMode={isDark} />
            </View>
          </Animated.View>
        );
      
      case 'swipe-demo':
        return (
          <View style={styles.swipeDemoContainer}>
            {/* Demo card */}
            <View style={[styles.demoCard, { backgroundColor: t.surface }]}>
              <View style={[styles.demoCardInner, { backgroundColor: t.border }]}>
                <Ionicons name="image-outline" size={48} color={t.textMuted} />
              </View>
            </View>
            
            {/* Swipe indicators */}
            <Animated.View style={[
              styles.swipeIndicator, 
              styles.swipeLeft,
              { 
                backgroundColor: '#EF4444',
                opacity: swipeLeftAnim,
                transform: [{ 
                  translateX: swipeLeftAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -40],
                  })
                }]
              }
            ]}>
              <Ionicons name="close" size={24} color="#fff" />
              <Text style={styles.swipeLabel}>Delete</Text>
            </Animated.View>
            
            <Animated.View style={[
              styles.swipeIndicator, 
              styles.swipeRight,
              { 
                backgroundColor: '#22C55E',
                opacity: swipeRightAnim,
                transform: [{ 
                  translateX: swipeRightAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 40],
                  })
                }]
              }
            ]}>
              <Ionicons name="checkmark" size={24} color="#fff" />
              <Text style={styles.swipeLabel}>Keep</Text>
            </Animated.View>
            
            <Animated.View style={[
              styles.swipeIndicator, 
              styles.swipeUp,
              { 
                backgroundColor: '#EAB308',
                opacity: swipeUpAnim,
                transform: [{ 
                  translateY: swipeUpAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -40],
                  })
                }]
              }
            ]}>
              <Ionicons name="star" size={24} color="#fff" />
              <Text style={styles.swipeLabel}>Fave</Text>
            </Animated.View>
          </View>
        );
      
      case 'filters':
        return (
          <Animated.View style={[styles.visualContainer, { transform: [{ scale: scaleAnim }] }]}>
            <View style={styles.filtersGrid}>
              <View style={[styles.filterChip, { backgroundColor: `${t.terracotta}20` }]}>
                <Ionicons name="calendar-outline" size={20} color={t.terracotta} />
                <Text style={[styles.filterChipText, { color: t.terracotta }]}>2024</Text>
              </View>
              <View style={[styles.filterChip, { backgroundColor: `${t.terracotta}20` }]}>
                <Ionicons name="cloud-outline" size={20} color={t.terracotta} />
                <Text style={[styles.filterChipText, { color: t.terracotta }]}>&gt;10MB</Text>
              </View>
              <View style={[styles.filterChip, { backgroundColor: `${t.terracotta}20` }]}>
                <Ionicons name="videocam-outline" size={20} color={t.terracotta} />
                <Text style={[styles.filterChipText, { color: t.terracotta }]}>Videos</Text>
              </View>
              <View style={[styles.filterChip, { backgroundColor: `${t.terracotta}20` }]}>
                <Ionicons name="folder-outline" size={20} color={t.terracotta} />
                <Text style={[styles.filterChipText, { color: t.terracotta }]}>Albums</Text>
              </View>
            </View>
          </Animated.View>
        );
      
      case 'privacy':
        return (
          <Animated.View style={[styles.visualContainer, { transform: [{ scale: scaleAnim }] }]}>
            <View style={[styles.privacyIcon, { backgroundColor: `${t.success}15` }]}>
              <Ionicons name="shield-checkmark" size={64} color={t.success} />
            </View>
          </Animated.View>
        );
      
      default:
        return null;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      {/* Skip button */}
      {!isLastStep && (
        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={[styles.skipText, { color: t.textMuted }]}>Skip</Text>
        </TouchableOpacity>
      )}

      {/* Content */}
      <View style={styles.content}>
        {/* Visual */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {renderVisual()}
        </Animated.View>

        {/* Text */}
        <Animated.View style={[styles.textContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Text style={[styles.title, { color: t.text }]}>{step.title}</Text>
          <Text style={[styles.subtitle, { color: t.textSub }]}>{step.subtitle}</Text>
        </Animated.View>
      </View>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
        {/* Dots */}
        <View style={styles.dots}>
          {STEPS.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                { backgroundColor: index === currentStep ? t.terracotta : t.border },
                index === currentStep && styles.dotActive,
              ]}
            />
          ))}
        </View>

        {/* Button */}
        <TouchableOpacity onPress={handleNext} style={styles.button}>
          <LinearGradient
            colors={[t.terracotta, t.peach]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.buttonGradient}
          >
            <Text style={styles.buttonText}>
              {isLastStep ? 'Get Started' : 'Continue'}
            </Text>
            <Ionicons name={isLastStep ? 'checkmark' : 'arrow-forward'} size={20} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  skipButton: { position: 'absolute', top: 60, right: spacing.lg, zIndex: 10, padding: spacing.sm },
  skipText: { ...typography.body, fontWeight: '600' },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.xl },
  visualContainer: { marginBottom: spacing.xxxl },
  logoCircle: { width: 160, height: 160, borderRadius: 80, justifyContent: 'center', alignItems: 'center' },
  swipeDemoContainer: { width: SCREEN_WIDTH - 80, height: 220, justifyContent: 'center', alignItems: 'center' },
  demoCard: { width: 160, height: 200, borderRadius: radius.xxl, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 8 },
  demoCardInner: { width: 120, height: 120, borderRadius: radius.xl, justifyContent: 'center', alignItems: 'center' },
  swipeIndicator: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  swipeLeft: { left: 0, top: '50%', marginTop: -20 },
  swipeRight: { right: 0, top: '50%', marginTop: -20 },
  swipeUp: { top: 0, left: '50%', marginLeft: -45, flexDirection: 'row' },
  swipeLabel: { color: '#fff', fontWeight: '700', fontSize: 14 },
  filtersGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm, maxWidth: 280 },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.lg },
  filterChipText: { fontWeight: '600' },
  privacyIcon: { width: 140, height: 140, borderRadius: 70, justifyContent: 'center', alignItems: 'center' },
  textContainer: { alignItems: 'center', paddingHorizontal: spacing.lg },
  title: { ...typography.displayMd, textAlign: 'center', marginBottom: spacing.sm },
  subtitle: { ...typography.body, textAlign: 'center', lineHeight: 24 },
  footer: { paddingHorizontal: spacing.xl },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: spacing.lg },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
  button: { borderRadius: radius.xl, overflow: 'hidden' },
  buttonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  buttonText: { ...typography.titleMd, color: '#fff', fontWeight: '700' },
});
