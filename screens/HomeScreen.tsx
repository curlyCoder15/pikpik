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
  onOpenSettings: () => void;
  swipesLeft: number;
  totalDeleted: number;
  totalKept: number;
  totalFaved: number;
}

export function HomeScreen({ 
  onStartSwipe,
  onOpenSettings,
  swipesLeft,
  totalDeleted,
  totalKept,
  totalFaved,
}: HomeScreenProps) {
  const t = colors.light;
  const insets = useSafeAreaInsets();
  const totalProcessed = totalDeleted + totalKept + totalFaved;

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.logoRow}>
            <PickHeartLogo size={32} darkMode={false} />
            <Text style={[styles.title, { color: t.text }]}>{BRAND.name}</Text>
          </View>
          <TouchableOpacity onPress={onOpenSettings} style={styles.settingsButton}>
            <Ionicons name="settings-outline" size={24} color={t.textMuted} />
          </TouchableOpacity>
        </View>
        
        <Text style={[styles.subtitle, { color: t.textSub }]}>
          {totalProcessed > 0 
            ? `${totalProcessed.toLocaleString()} photos processed`
            : 'Your camera roll awaits'
          }
        </Text>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: t.surface }]}>
            <Text style={[styles.statValue, { color: t.error }]}>{totalDeleted}</Text>
            <Text style={[styles.statLabel, { color: t.textMuted }]}>Deleted</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: t.surface }]}>
            <Text style={[styles.statValue, { color: t.success }]}>{totalKept}</Text>
            <Text style={[styles.statLabel, { color: t.textMuted }]}>Kept</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: t.surface }]}>
            <Text style={[styles.statValue, { color: t.warning }]}>{totalFaved}</Text>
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

        {totalProcessed === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: t.surface }]}>
              <Ionicons name="sparkles-outline" size={48} color={t.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: t.text }]}>Ready to declutter?</Text>
            <Text style={[styles.emptySubtitle, { color: t.textSub }]}>
              Swipe left to delete, right to keep, up to favorite
            </Text>
          </View>
        ) : (
          <View style={styles.motivationCard}>
            <View style={[styles.motivationBg, { backgroundColor: t.surface }]}>
              <Text style={styles.motivationEmoji}>
                {totalDeleted >= 100 ? '🔥' : totalDeleted >= 50 ? '💪' : totalDeleted >= 10 ? '✨' : '🌱'}
              </Text>
              <Text style={[styles.motivationTitle, { color: t.text }]}>
                {totalDeleted >= 100 
                  ? 'Storage warrior!' 
                  : totalDeleted >= 50 
                  ? 'Great progress!' 
                  : totalDeleted >= 10 
                  ? 'Nice start!' 
                  : 'Keep going!'}
              </Text>
              <Text style={[styles.motivationSubtitle, { color: t.textSub }]}>
                {totalDeleted >= 100
                  ? `You've freed up space by deleting ${totalDeleted} photos`
                  : totalDeleted >= 50
                  ? `${totalDeleted} photos deleted, ${100 - totalDeleted} more to hit 100!`
                  : `Every photo deleted is space reclaimed`
                }
              </Text>
            </View>
          </View>
        )}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  settingsButton: {
    padding: spacing.xs,
  },
  subtitle: {
    ...typography.bodySm,
    marginTop: 2,
    marginBottom: spacing.lg,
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
    paddingTop: spacing.xl,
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
  motivationCard: {
    marginTop: spacing.md,
  },
  motivationBg: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    alignItems: 'center',
  },
  motivationEmoji: {
    fontSize: 40,
    marginBottom: spacing.sm,
  },
  motivationTitle: {
    ...typography.titleLg,
    marginBottom: spacing.xxs,
  },
  motivationSubtitle: {
    ...typography.bodySm,
    textAlign: 'center',
  },
});
