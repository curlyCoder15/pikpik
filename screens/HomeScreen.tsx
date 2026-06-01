import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PickHeartLogo } from '../components/PickHeartLogo';
import { typography, spacing, radius } from '../constants/tokens';
import { BRAND } from '../constants/config';
import { useColors } from '../hooks/useColors';
import { useTheme } from '../context/ThemeContext';
import { formatFileSize } from '../utils/format';

interface HomeScreenProps {
  onStartSwipe: () => void;
  onOpenSettings: () => void;
  onOpenReview: () => void;
  onOpenPaywall: () => void;
  swipesLeft: number;
  totalDeleted: number;
  totalKept: number;
  totalFaved: number;
  totalBytesFreed: number;
  pendingDeleteCount: number;
  isPro: boolean;
}

export function HomeScreen({ 
  onStartSwipe,
  onOpenSettings,
  onOpenReview,
  onOpenPaywall,
  swipesLeft,
  totalDeleted,
  totalKept,
  totalFaved,
  totalBytesFreed,
  pendingDeleteCount,
  isPro,
}: HomeScreenProps) {
  const t = useColors();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const totalProcessed = totalDeleted + totalKept + totalFaved;

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.logoRow}>
            <PickHeartLogo size={32} darkMode={isDark} />
            <Text style={[styles.title, { color: t.text }]}>{BRAND.name}</Text>
            {isPro && (
              <View style={[styles.proBadge, { backgroundColor: t.terracotta }]}>
                <Text style={styles.proBadgeText}>PRO</Text>
              </View>
            )}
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

        {/* Pending deletes banner */}
        {pendingDeleteCount > 0 && (
          <TouchableOpacity 
            style={[styles.pendingBanner, { backgroundColor: `${t.error}15` }]}
            onPress={onOpenReview}
          >
            <View style={styles.pendingLeft}>
              <View style={[styles.pendingIcon, { backgroundColor: t.error }]}>
                <Ionicons name="trash" size={16} color="#fff" />
              </View>
              <View>
                <Text style={[styles.pendingTitle, { color: t.text }]}>
                  {pendingDeleteCount} photo{pendingDeleteCount !== 1 ? 's' : ''} pending
                </Text>
                <Text style={[styles.pendingSubtitle, { color: t.textMuted }]}>
                  Tap to review before deleting
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={t.textMuted} />
          </TouchableOpacity>
        )}

        {/* Upgrade banner for free users with low swipes */}
        {!isPro && swipesLeft <= 10 && swipesLeft > 0 && (
          <TouchableOpacity 
            style={[styles.upgradeBanner, { backgroundColor: `${t.terracotta}10` }]}
            onPress={onOpenPaywall}
          >
            <View style={styles.upgradeLeft}>
              <View style={[styles.upgradeIcon, { backgroundColor: t.terracotta }]}>
                <Ionicons name="infinite" size={18} color="#fff" />
              </View>
              <View>
                <Text style={[styles.upgradeTitle, { color: t.text }]}>
                  Only {swipesLeft} swipes left today
                </Text>
                <Text style={[styles.upgradeSubtitle, { color: t.textMuted }]}>
                  Go Pro for unlimited swipes
                </Text>
              </View>
            </View>
            <View style={[styles.upgradeArrow, { backgroundColor: t.terracotta }]}>
              <Ionicons name="arrow-forward" size={16} color="#fff" />
            </View>
          </TouchableOpacity>
        )}

        {/* Out of swipes banner */}
        {!isPro && swipesLeft === 0 && (
          <TouchableOpacity 
            style={[styles.outOfSwipesBanner, { backgroundColor: t.surface, borderColor: t.terracotta }]}
            onPress={onOpenPaywall}
          >
            <View style={[styles.outOfSwipesIcon, { backgroundColor: `${t.terracotta}15` }]}>
              <Ionicons name="time-outline" size={28} color={t.terracotta} />
            </View>
            <Text style={[styles.outOfSwipesTitle, { color: t.text }]}>
              No swipes left today
            </Text>
            <Text style={[styles.outOfSwipesSubtitle, { color: t.textMuted }]}>
              Come back tomorrow or unlock unlimited swipes
            </Text>
            <View style={styles.outOfSwipesButton}>
              <LinearGradient
                colors={[t.terracotta, t.peach]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.outOfSwipesGradient}
              >
                <Ionicons name="star" size={16} color="#fff" />
                <Text style={styles.outOfSwipesButtonText}>Go Pro</Text>
              </LinearGradient>
            </View>
          </TouchableOpacity>
        )}

        <TouchableOpacity 
          onPress={onStartSwipe} 
          style={[styles.ctaButton, (!isPro && swipesLeft === 0) && styles.ctaDisabled]}
          disabled={!isPro && swipesLeft === 0}
        >
          <LinearGradient
            colors={[t.terracotta, t.peach]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.ctaGradient}
          >
            <Ionicons name="images" size={20} color="#fff" />
            <Text style={styles.ctaText}>
              {isPro 
                ? 'Start Cleansing · Unlimited' 
                : `Start Cleansing · ${swipesLeft} left today`
              }
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        {totalProcessed === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: t.surface }]}>
              <Ionicons name="sparkles-outline" size={48} color={t.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: t.text }]}>Your library's waiting.</Text>
            <Text style={[styles.emptySubtitle, { color: t.textSub }]}>
              Left to delete. Right to keep. Up to favorite. That's the whole app.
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
                {totalBytesFreed > 0
                  ? `${formatFileSize(totalBytesFreed)} freed across ${totalDeleted.toLocaleString()} deleted photo${totalDeleted !== 1 ? 's' : ''}`
                  : totalDeleted >= 100
                  ? `You've freed up space by deleting ${totalDeleted} photos`
                  : totalDeleted >= 50
                  ? `${totalDeleted} photos deleted, ${100 - totalDeleted} more to hit 100!`
                  : `Every photo deleted is space reclaimed`}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.xl, paddingBottom: 100 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  title: { ...typography.displayMd },
  proBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginLeft: 4 },
  proBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  settingsButton: { padding: spacing.xs },
  subtitle: { ...typography.bodySm, marginTop: 2, marginBottom: spacing.lg },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: spacing.lg },
  statCard: { flex: 1, borderRadius: radius.lg, paddingVertical: spacing.sm, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '700' },
  statLabel: { fontSize: 10, marginTop: 2 },
  pendingBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, borderRadius: radius.xl, marginBottom: spacing.md },
  pendingLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pendingIcon: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  pendingTitle: { ...typography.titleSm },
  pendingSubtitle: { ...typography.bodySm, marginTop: 2 },
  upgradeBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, borderRadius: radius.xl, marginBottom: spacing.md },
  upgradeLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  upgradeIcon: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  upgradeTitle: { ...typography.titleSm },
  upgradeSubtitle: { ...typography.bodySm, marginTop: 2 },
  upgradeArrow: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  outOfSwipesBanner: { alignItems: 'center', padding: spacing.xl, borderRadius: radius.xxl, marginBottom: spacing.lg, borderWidth: 2 },
  outOfSwipesIcon: { width: 60, height: 60, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.md },
  outOfSwipesTitle: { ...typography.titleLg, marginBottom: spacing.xs },
  outOfSwipesSubtitle: { ...typography.body, textAlign: 'center', marginBottom: spacing.md },
  outOfSwipesButton: { borderRadius: radius.lg, overflow: 'hidden' },
  outOfSwipesGradient: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingVertical: 10 },
  outOfSwipesButtonText: { ...typography.titleSm, color: '#fff', fontWeight: '700' },
  ctaButton: { borderRadius: radius.xl, overflow: 'hidden', marginBottom: spacing.xl },
  ctaDisabled: { opacity: 0.5 },
  ctaGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  ctaText: { ...typography.titleMd, color: '#fff', fontWeight: '700' },
  emptyState: { alignItems: 'center', paddingTop: spacing.xl },
  emptyIcon: { width: 100, height: 100, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  emptyTitle: { ...typography.titleLg, marginBottom: spacing.xs },
  emptySubtitle: { ...typography.body, textAlign: 'center' },
  motivationCard: { marginTop: spacing.md },
  motivationBg: { borderRadius: radius.xl, padding: spacing.lg, alignItems: 'center' },
  motivationEmoji: { fontSize: 40, marginBottom: spacing.sm },
  motivationTitle: { ...typography.titleLg, marginBottom: spacing.xxs },
  motivationSubtitle: { ...typography.bodySm, textAlign: 'center' },
});
