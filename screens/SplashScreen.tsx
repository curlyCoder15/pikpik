import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PickHeartLogo } from '../components/PickHeartLogo';
import { typography, spacing } from '../constants/tokens';
import { BRAND } from '../constants/config';
import { useColors } from '../hooks/useColors';
import { useTheme } from '../context/ThemeContext';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const t = useColors();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const taglineAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate in
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 6, tension: 50, useNativeDriver: true }),
      ]),
      Animated.timing(taglineAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();

    // Navigate after delay
    const timer = setTimeout(onComplete, 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: t.bg }]}>
      <View style={styles.content}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}>
          <PickHeartLogo size={80} darkMode={isDark} />
        </Animated.View>
        
        <Animated.Text style={[styles.title, { color: t.text, opacity: fadeAnim }]}>
          {BRAND.name}
        </Animated.Text>
        
        <Animated.Text style={[styles.tagline, { color: t.textMuted, opacity: taglineAnim }]}>
          {BRAND.tagline}
        </Animated.Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { alignItems: 'center' },
  title: { ...typography.displayLg, marginTop: spacing.md },
  tagline: { ...typography.body, marginTop: spacing.xs },
});
