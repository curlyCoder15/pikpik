import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { PickHeartLogo } from './PickHeartLogo';
import { typography, spacing } from '../constants/tokens';
import { useColors } from '../hooks/useColors';

interface Props {
  label?: string;
  size?: number;
}

/**
 * Loading indicator that "breathes" the heart-check logo, on theme with
 * the app's tagline ("Pick. Keep. Breathe."). Scale animates 0.85 ↔ 1.05
 * forever on a slow easing, so the user always sees motion even when an
 * async fetch is taking a beat. UI-thread driven via Reanimated worklets
 * so it stays smooth while JS is busy loading data.
 */
export function LoadingPulse({ label = 'Loading…', size = 48 }: Props) {
  const t = useColors();
  const scale = useSharedValue(0.85);

  useEffect(() => {
    scale.value = withRepeat(
      withTiming(1.05, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <View style={styles.container}>
      <Animated.View style={animatedStyle}>
        <PickHeartLogo size={size} />
      </Animated.View>
      {label ? (
        <Text style={[styles.label, { color: t.textMuted }]}>{label}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  label: {
    ...typography.body,
    textAlign: 'center',
  },
});
