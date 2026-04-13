import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PickHeartLogo } from '../components/PickHeartLogo';
import { colors, typography, spacing, radius } from '../constants/tokens';
import { BRAND } from '../constants/config';

interface HomeScreenProps {
  onStartSwipe: () => void;
  swipesLeft: number;
}

export function HomeScreen({ onStartSwipe, swipesLeft }: HomeScreenProps) {
  const t = colors.light;
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.logoRow}>
            <PickHeartLogo size={32} darkMode={false} />
            <Text style={[styles.title, { color: t.text }]}>{BRAND.name}</Text>
          </View>
          <Text style={[styles.subtitle, { color: t.textSub }]}>
            Your camera roll awaits
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: t.surface }]}>
            <Text style={[styles.statValue, { color: t.error }]}>0</Text>
            <Text style={[styles.statLabel, { color: t.textMuted }]}>Deleted</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: t.surface }]}>
            <Text style={[styles.statValue, { color: t.success }]}>0</Text>
            <Text style={[styles.statLabel, { color: t.textMuted }]}>Kept</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: t.surface }]}>
            <Text style={[styles.statValue, { color: t.warning }]}>0</Text>
            <Text style={[styles.statLabel, { color: t.textMuted }]}>Faves</Text>
          </View>
        </View>

        <TouchableOpacity onPress={onStartSwipe} style={styles.ctaButton}>
          <LinearGradient
            colors={[t.terracotta, t.peach]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.ctaGradient}
          >
            <Ionicons name="images" size={20} color="#fff" />
            <Text style={styles.ctaText}>
              Start Cleansing · {swipesLeft} left today
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: t.surface }]}>
            <Ionicons name="images-outline" size={48} color={t.textMuted} />
          </View>
          <Text style={[styles.emptyTitle, { color: t.text }]}>No activity yet</Text>
          <Text style={[styles.emptySubtitle, { color: t.textSub }]}>
            Start swiping to see your progress here
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 100,
  },
  header: {
    marginBottom: spacing.lg,
    marginTop: spacing.sm,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    ...typography.displayMd,
  },
  subtitle: {
    ...typography.bodySm,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 10,
    marginTop: 2,
  },
  ctaButton: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    marginBottom: spacing.xl,
  },
  ctaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  ctaText: {
    ...typography.titleMd,
    color: '#fff',
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: spacing.xxxl,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    ...typography.titleLg,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    ...typography.body,
    textAlign: 'center',
  },
});