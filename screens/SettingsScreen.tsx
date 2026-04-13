import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '../constants/tokens';
import { BRAND } from '../constants/config';
import { PickHeartLogo } from '../components/PickHeartLogo';

interface SettingsScreenProps {
  onBack: () => void;
  hapticsEnabled: boolean;
  onToggleHaptics: (enabled: boolean) => void;
  onResetStats: () => void;
  totalDeleted: number;
  totalKept: number;
  totalFaved: number;
}

export function SettingsScreen({
  onBack,
  hapticsEnabled,
  onToggleHaptics,
  onResetStats,
  totalDeleted,
  totalKept,
  totalFaved,
}: SettingsScreenProps) {
  const t = colors.light;
  const insets = useSafeAreaInsets();
  const totalProcessed = totalDeleted + totalKept + totalFaved;

  const handleResetStats = () => {
    Alert.alert(
      'Reset Statistics',
      'This will reset all your stats to zero. Your photos won\'t be affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reset', 
          style: 'destructive',
          onPress: onResetStats,
        },
      ]
    );
  };

  const handleContact = () => {
    Linking.openURL('mailto:hello@pikpik.app?subject=Pikpik Feedback');
  };

  const handleRate = () => {
    // Replace with actual App Store URL when published
    Alert.alert('Coming Soon', 'Rating will be available once the app is on the App Store!');
  };

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={t.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: t.text }]}>Settings</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Preferences Section */}
        <Text style={[styles.sectionTitle, { color: t.textMuted }]}>PREFERENCES</Text>
        <View style={[styles.card, { backgroundColor: t.surface }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Ionicons name="phone-portrait-outline" size={22} color={t.text} />
              <Text style={[styles.settingLabel, { color: t.text }]}>Haptic Feedback</Text>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={onToggleHaptics}
              trackColor={{ false: t.border, true: t.terracotta }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {/* Stats Section */}
        <Text style={[styles.sectionTitle, { color: t.textMuted }]}>YOUR STATS</Text>
        <View style={[styles.card, { backgroundColor: t.surface }]}>
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: t.textSub }]}>Photos processed</Text>
            <Text style={[styles.statValue, { color: t.text }]}>{totalProcessed.toLocaleString()}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: t.border }]} />
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: t.textSub }]}>Deleted</Text>
            <Text style={[styles.statValue, { color: t.error }]}>{totalDeleted.toLocaleString()}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: t.border }]} />
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: t.textSub }]}>Kept</Text>
            <Text style={[styles.statValue, { color: t.success }]}>{totalKept.toLocaleString()}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: t.border }]} />
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: t.textSub }]}>Favorited</Text>
            <Text style={[styles.statValue, { color: t.warning }]}>{totalFaved.toLocaleString()}</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.resetButton, { backgroundColor: t.surface }]}
          onPress={handleResetStats}
        >
          <Ionicons name="refresh-outline" size={20} color={t.error} />
          <Text style={[styles.resetText, { color: t.error }]}>Reset Statistics</Text>
        </TouchableOpacity>

        {/* Support Section */}
        <Text style={[styles.sectionTitle, { color: t.textMuted }]}>SUPPORT</Text>
        <View style={[styles.card, { backgroundColor: t.surface }]}>
          <TouchableOpacity style={styles.linkRow} onPress={handleContact}>
            <View style={styles.settingInfo}>
              <Ionicons name="mail-outline" size={22} color={t.text} />
              <Text style={[styles.settingLabel, { color: t.text }]}>Send Feedback</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={t.textMuted} />
          </TouchableOpacity>
          <View style={[styles.divider, { backgroundColor: t.border }]} />
          <TouchableOpacity style={styles.linkRow} onPress={handleRate}>
            <View style={styles.settingInfo}>
              <Ionicons name="star-outline" size={22} color={t.text} />
              <Text style={[styles.settingLabel, { color: t.text }]}>Rate the App</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={t.textMuted} />
          </TouchableOpacity>
        </View>

        {/* About Section */}
        <View style={styles.aboutSection}>
          <PickHeartLogo size={48} darkMode={false} />
          <Text style={[styles.aboutName, { color: t.text }]}>{BRAND.name}</Text>
          <Text style={[styles.aboutTagline, { color: t.textMuted }]}>{BRAND.tagline}</Text>
          <Text style={[styles.aboutVersion, { color: t.textMuted }]}>Version 1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    ...typography.titleMd,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 100,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  card: {
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  settingLabel: {
    ...typography.body,
    fontWeight: '500',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  statLabel: {
    ...typography.body,
  },
  statValue: {
    ...typography.titleMd,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginLeft: spacing.md,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.xl,
    marginTop: spacing.md,
  },
  resetText: {
    ...typography.body,
    fontWeight: '600',
  },
  aboutSection: {
    alignItems: 'center',
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xl,
  },
  aboutName: {
    ...typography.titleLg,
    marginTop: spacing.sm,
  },
  aboutTagline: {
    ...typography.bodySm,
    marginTop: 2,
  },
  aboutVersion: {
    ...typography.bodySm,
    marginTop: spacing.md,
  },
});
