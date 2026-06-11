import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Alert, Linking } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Updates from 'expo-updates';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { typography, spacing, radius } from '../constants/tokens';
import { BRAND, BUILD_CODE, URLS } from '../constants/config';
import { PickHeartLogo } from '../components/PickHeartLogo';
import { BackSwipeZone } from '../components/BackSwipeZone';
import { useColors } from '../hooks/useColors';
import { useTheme } from '../context/ThemeContext';
import { getCurrentPlanInfo, type ProPlanInfo } from '../services/purchases';
import { formatFileSize } from '../utils/format';

// Tiny relative-time helper for the build label. Avoids pulling in date-fns
// just for this one string.
function relativeTime(date: Date): string {
  const ms = Date.now() - date.getTime();
  const min = Math.floor(ms / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day}d ago`;
  return date.toISOString().slice(0, 10);
}

// Returns a short label showing what code is currently running:
//   "dev (spice)"       — Metro / __DEV__ build, BUILD_CODE in parens
//   "embedded (spice)"  — TestFlight/App Store build, no OTA applied yet
//   "spice · 3h ago"    — OTA bundle is running, BUILD_CODE + deploy time
function getBuildLabel(): string {
  if (__DEV__) return `dev (${BUILD_CODE})`;
  if (Updates.isEmbeddedLaunch) return `embedded (${BUILD_CODE})`;
  const created = Updates.createdAt;
  if (created) return `${BUILD_CODE} · ${relativeTime(created)}`;
  return BUILD_CODE;
}

interface SettingsScreenProps {
  onBack: () => void;
  hapticsEnabled: boolean;
  onToggleHaptics: (enabled: boolean) => void;
  onResetStats: () => void;
  onResetSeenHistory: () => void;
  totalDeleted: number;
  totalKept: number;
  totalFaved: number;
  totalBytesFreed: number;
  isPro: boolean;
  onOpenPaywall: () => void;
  seenCount: number;
  onOpenHelp: () => void;
  onEraseAllData: () => void;
}

export function SettingsScreen({
  onBack,
  hapticsEnabled,
  onToggleHaptics,
  onResetStats,
  onResetSeenHistory,
  totalDeleted,
  totalKept,
  totalFaved,
  totalBytesFreed,
  isPro,
  onOpenPaywall,
  seenCount,
  onOpenHelp,
  onEraseAllData,
}: SettingsScreenProps) {
  const t = useColors();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const totalProcessed = totalDeleted + totalKept + totalFaved;

  const [planInfo, setPlanInfo] = useState<ProPlanInfo | null>(null);
  useEffect(() => {
    if (isPro) {
      getCurrentPlanInfo().then(setPlanInfo);
    } else {
      setPlanInfo(null);
    }
  }, [isPro]);

  // Compose the subtitle shown under "Pikpik Pro" on the Pro card.
  // Examples:
  //   "Lifetime — yours forever"
  //   "Yearly · Renews Mar 12, 2027"
  //   "Weekly · Expires today (cancelled)"  (when willRenew=false)
  //   "7-day free trial · ends Jun 1, 2026"
  const proSubtitle = (() => {
    if (!planInfo) return 'Unlimited swipes active';
    if (planInfo.planLabel === 'Lifetime') return 'Lifetime — yours forever';
    const dateStr = planInfo.expirationDate
      ? planInfo.expirationDate.toLocaleDateString(undefined, {
          month: 'short', day: 'numeric', year: 'numeric',
        })
      : null;
    if (planInfo.inTrial && dateStr) return `Free trial · ends ${dateStr}`;
    if (planInfo.willRenew && dateStr) return `${planInfo.planLabel} · Renews ${dateStr}`;
    if (!planInfo.willRenew && dateStr) return `${planInfo.planLabel} · Expires ${dateStr}`;
    return `${planInfo.planLabel} subscription`;
  })();

  const handleResetStats = () => {
    Alert.alert(
      'Reset Statistics',
      'This will reset all your stats to zero. Your photos won\'t be affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: onResetStats },
      ]
    );
  };

  const handleResetSeenHistory = () => {
    Alert.alert(
      'Reset Seen History',
      `This will clear your history of ${seenCount.toLocaleString()} seen photos. You'll see all photos again when swiping.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: onResetSeenHistory },
      ]
    );
  };

  const handleContact = () => {
    Linking.openURL('mailto:thepikpikapp@gmail.com?subject=Pikpik Feedback');
  };

  const handleRate = () => {
    Alert.alert('Coming Soon', 'Rating will be available once the app is on the App Store!');
  };

  const handleManageSubscription = () => {
    Linking.openURL('https://apps.apple.com/account/subscriptions');
  };

  // Clear expo-image's on-disk + in-memory cache. Two-tap confirmation since
  // this can be a multi-GB operation on the user's "Documents and Data"
  // figure in iOS Settings. The cache silently regrows as the user keeps
  // swiping, but old / no-longer-relevant entries (every photo they've
  // already seen) are gone — which is the whole point. From arepa onwards
  // we set cachePolicy="memory" so this shouldn't accumulate the same way
  // again, but the button stays as the user-controlled escape hatch.
  const handleClearImageCache = () => {
    Alert.alert(
      'Clear Image Cache',
      "This frees up space taken by Pikpik's cached photo thumbnails. Your photos are NOT affected. The cache will rebuild automatically as you swipe.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          onPress: async () => {
            try {
              await Image.clearDiskCache();
              await Image.clearMemoryCache();
              Alert.alert(
                'Cache cleared',
                'You can check the new size in iOS Settings → General → iPhone Storage → Pikpik.'
              );
            } catch (e: any) {
              Alert.alert('Could not clear cache', e?.message ?? 'Unknown error');
            }
          },
        },
      ]
    );
  };

  const handleCheckForUpdates = async () => {
    if (__DEV__) {
      Alert.alert('Dev mode', 'OTA checks are disabled in dev builds.');
      return;
    }
    try {
      const result = await Updates.checkForUpdateAsync();
      if (result.isAvailable) {
        Alert.alert(
          'Update available',
          'A new version of Pikpik is ready to download.',
          [
            { text: 'Later', style: 'cancel' },
            {
              text: 'Download',
              onPress: async () => {
                try {
                  await Updates.fetchUpdateAsync();
                  Alert.alert(
                    'Update downloaded',
                    'Restart Pikpik to apply the new version.',
                    [
                      { text: 'Later', style: 'cancel' },
                      { text: 'Restart now', onPress: () => Updates.reloadAsync() },
                    ]
                  );
                } catch (e: any) {
                  Alert.alert('Download failed', e?.message ?? 'Unknown error');
                }
              },
            },
          ]
        );
      } else {
        Alert.alert("You're up to date", 'No new updates available.');
      }
    } catch (e: any) {
      Alert.alert('Update check failed', e?.message ?? 'Unknown error');
    }
  };

  const handleEraseAllData = () => {
    Alert.alert(
      'Start Over?',
      'This clears your stats, seen-photo history, filters, preferences, and onboarding state. Every photo in your library will appear again in the swipe deck — like a fresh install.\n\nWhat is NOT touched:\n• Your actual photos\n• Your Pro subscription (still on file with Apple — tap "Restore Purchases" on the paywall to bring it back to this device)\n\nThis cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Erase Everything',
          style: 'destructive',
          onPress: () => {
            // Second confirmation — Apple's reviewers expect double-confirm
            // for irreversible destructive actions.
            Alert.alert(
              'Are you sure?',
              "Last chance. You'll be back at the onboarding screen, every photo will be ready to review again, and the device will look like a new install to RevenueCat.",
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Yes, erase', style: 'destructive', onPress: onEraseAllData },
              ]
            );
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={t.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: t.text }]}>Settings</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Pro Status */}
        {isPro ? (
          <View style={[styles.proCard, { backgroundColor: `${t.terracotta}10` }]}>
            <View style={styles.proCardHeader}>
              <View style={[styles.proIcon, { backgroundColor: t.terracotta }]}>
                <Ionicons name="star" size={20} color="#fff" />
              </View>
              <View style={styles.proInfo}>
                <View style={styles.proTitleRow}>
                  <Text style={[styles.proTitle, { color: t.text }]}>Pikpik Pro</Text>
                  {planInfo?.isSandbox && (
                    <View style={[styles.sandboxBadge, { backgroundColor: t.warning }]}>
                      <Text style={styles.sandboxBadgeText}>SANDBOX</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.proSubtitle, { color: t.textMuted }]}>{proSubtitle}</Text>
              </View>
            </View>
            <TouchableOpacity 
              style={[styles.manageButton, { backgroundColor: t.surface }]}
              onPress={handleManageSubscription}
            >
              <Text style={[styles.manageText, { color: t.text }]}>Manage Subscription</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.upgradeCard} onPress={onOpenPaywall}>
            <LinearGradient
              colors={[t.terracotta, t.peach]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.upgradeGradient}
            >
              <View style={styles.upgradeLeft}>
                <Ionicons name="infinite" size={28} color="#fff" />
                <View>
                  <Text style={styles.upgradeTitle}>Upgrade to Pro</Text>
                  <Text style={styles.upgradeSubtitle}>Unlimited swipes & more</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.8)" />
            </LinearGradient>
          </TouchableOpacity>
        )}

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
          <View style={[styles.divider, { backgroundColor: t.border }]} />
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: t.textSub }]}>Storage freed</Text>
            <Text style={[styles.statValue, { color: t.terracotta }]}>{formatFileSize(totalBytesFreed)}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: t.border }]} />
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: t.textSub }]}>Photos seen</Text>
            <Text style={[styles.statValue, { color: t.text }]}>{seenCount.toLocaleString()}</Text>
          </View>
        </View>

        <View style={styles.resetButtons}>
          <TouchableOpacity style={[styles.resetButton, { backgroundColor: t.surface }]} onPress={handleResetStats}>
            <Ionicons name="refresh-outline" size={18} color={t.error} />
            <Text style={[styles.resetText, { color: t.error }]}>Reset Statistics</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.resetButton, { backgroundColor: t.surface }]} 
            onPress={handleResetSeenHistory}
            disabled={seenCount === 0}
          >
            <Ionicons name="eye-off-outline" size={18} color={seenCount === 0 ? t.textMuted : t.terracotta} />
            <Text style={[styles.resetText, { color: seenCount === 0 ? t.textMuted : t.terracotta }]}>Reset Seen</Text>
          </TouchableOpacity>
        </View>

        {/* Storage Section. Pikpik decodes ~1 photo per swipe and historically
            kept those decoded thumbnails on disk forever (expo-image's default
            memory-disk policy). For users who've reviewed 10K+ photos that
            blew past 10GB of "Documents and Data". From arepa onward we cache
            in memory only, but a manual Clear button is the lever for anyone
            still carrying a fat legacy cache. */}
        <Text style={[styles.sectionTitle, { color: t.textMuted }]}>STORAGE</Text>
        <View style={[styles.card, { backgroundColor: t.surface }]}>
          <TouchableOpacity style={styles.linkRow} onPress={handleClearImageCache}>
            <View style={styles.settingInfo}>
              <Ionicons name="trash-bin-outline" size={22} color={t.text} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.settingLabel, { color: t.text }]}>Clear Image Cache</Text>
                <Text style={[styles.storageSubLabel, { color: t.textMuted }]}>
                  Frees up disk space. Your photos are not affected.
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={t.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Support Section */}
        <Text style={[styles.sectionTitle, { color: t.textMuted }]}>SUPPORT</Text>
        <View style={[styles.card, { backgroundColor: t.surface }]}>
          <TouchableOpacity style={styles.linkRow} onPress={onOpenHelp}>
            <View style={styles.settingInfo}>
              <Ionicons name="help-circle-outline" size={22} color={t.text} />
              <Text style={[styles.settingLabel, { color: t.text }]}>How to Use</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={t.textMuted} />
          </TouchableOpacity>
          <View style={[styles.divider, { backgroundColor: t.border }]} />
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

        {/* Legal section. Apple's review guidelines require accessible
            privacy + terms links from inside paid apps. Both open the
            authoritative version on pikpikapp.com via the system browser
            so the content can be updated independently of OTAs. */}
        <Text style={[styles.sectionTitle, { color: t.textMuted }]}>LEGAL</Text>
        <View style={[styles.card, { backgroundColor: t.surface }]}>
          <TouchableOpacity
            style={styles.linkRow}
            onPress={() => Linking.openURL(URLS.PRIVACY)}
          >
            <View style={styles.settingInfo}>
              <Ionicons name="shield-checkmark-outline" size={22} color={t.text} />
              <Text style={[styles.settingLabel, { color: t.text }]}>Privacy Policy</Text>
            </View>
            <Ionicons name="open-outline" size={18} color={t.textMuted} />
          </TouchableOpacity>
          <View style={[styles.divider, { backgroundColor: t.border }]} />
          <TouchableOpacity
            style={styles.linkRow}
            onPress={() => Linking.openURL(URLS.TERMS)}
          >
            <View style={styles.settingInfo}>
              <Ionicons name="document-text-outline" size={22} color={t.text} />
              <Text style={[styles.settingLabel, { color: t.text }]}>Terms of Use</Text>
            </View>
            <Ionicons name="open-outline" size={18} color={t.textMuted} />
          </TouchableOpacity>
        </View>

        {/* About Section — long-press the version number to trigger the
            (otherwise hidden) Erase All Data flow. Used for QA + tester
            resets; invisible to regular App Store users. */}
        <View style={styles.aboutSection}>
          <PickHeartLogo size={48} darkMode={isDark} />
          <Text style={[styles.aboutName, { color: t.text }]}>{BRAND.name}</Text>
          <Text style={[styles.aboutTagline, { color: t.textMuted }]}>{BRAND.tagline}</Text>
          <TouchableOpacity
            onLongPress={handleEraseAllData}
            delayLongPress={1200}
            activeOpacity={1}
          >
            <Text style={[styles.aboutVersion, { color: t.textMuted }]}>Version 1.0.0</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleCheckForUpdates} activeOpacity={0.6}>
            <Text style={[styles.aboutBuild, { color: t.textMuted }]}>{getBuildLabel()}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <BackSwipeZone onBack={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  backButton: { padding: 4 },
  headerTitle: { flex: 1, textAlign: 'center', ...typography.titleMd },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: 100 },
  proCard: { borderRadius: radius.xxl, padding: spacing.md, marginTop: spacing.sm, marginBottom: spacing.sm },
  proCardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  proIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  proInfo: { flex: 1 },
  proTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  proTitle: { ...typography.titleMd },
  sandboxBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  sandboxBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  proSubtitle: { ...typography.bodySm, marginTop: 2 },
  manageButton: { paddingVertical: spacing.sm, borderRadius: radius.lg, alignItems: 'center' },
  manageText: { ...typography.bodySm, fontWeight: '600' },
  upgradeCard: { borderRadius: radius.xxl, overflow: 'hidden', marginTop: spacing.sm, marginBottom: spacing.sm },
  upgradeGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  upgradeLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  upgradeTitle: { ...typography.titleMd, color: '#fff' },
  upgradeSubtitle: { ...typography.bodySm, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, marginTop: spacing.xl, marginBottom: spacing.sm, marginLeft: spacing.xs },
  card: { borderRadius: radius.xl, overflow: 'hidden' },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  settingInfo: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  settingLabel: { ...typography.body, fontWeight: '500' },
  linkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  storageSubLabel: { ...typography.caption, marginTop: 2 },
  statRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  statLabel: { ...typography.body },
  statValue: { ...typography.titleMd, fontWeight: '700' },
  divider: { height: 1, marginLeft: spacing.md },
  resetButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  resetButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, padding: spacing.md, borderRadius: radius.xl },
  resetText: { ...typography.bodySm, fontWeight: '600' },
  dangerNote: { ...typography.caption, marginTop: spacing.xs, marginHorizontal: spacing.xs },
  aboutSection: { alignItems: 'center', paddingTop: spacing.xxxl, paddingBottom: spacing.xl },
  aboutName: { ...typography.titleLg, marginTop: spacing.sm },
  aboutTagline: { ...typography.bodySm, marginTop: 2 },
  aboutVersion: { ...typography.bodySm, marginTop: spacing.md },
  aboutBuild: { ...typography.caption, marginTop: 4, opacity: 0.7 },
});
