import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Animated, ActivityIndicator, Alert, Linking, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PurchasesOffering, PurchasesPackage } from 'react-native-purchases';
import { PickHeartLogo } from '../components/PickHeartLogo';
import { typography, spacing, radius } from '../constants/tokens';
import { URLS } from '../constants/config';
import { useColors } from '../hooks/useColors';
import { useTheme } from '../context/ThemeContext';
import { diagnoseOfferings, purchasePackage, restorePurchases, getPackageByType, purchasesConfigured, type OfferingsDiagnostic } from '../services/purchases';

const STORE_NAME = Platform.OS === 'android' ? 'Google Play' : 'the App Store';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface PaywallScreenProps {
  onClose: () => void;
  onPurchaseSuccess: () => void;
}

const FEATURES = [
  { icon: 'infinite-outline', text: 'Unlimited daily swipes' },
  { icon: 'albums-outline', text: 'Access all albums' },
  { icon: 'star-outline', text: 'Favorites collection' },
  { icon: 'flash-outline', text: 'Priority support' },
];

type PlanType = 'weekly' | 'yearly' | 'lifetime';

interface PlanDisplay {
  id: PlanType;
  label: string;
  badge: string | null;
  savings?: string;
  package?: PurchasesPackage | null;
}

export function PaywallScreen({ onClose, onPurchaseSuccess }: PaywallScreenProps) {
  const t = useColors();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  
  const [selectedPlan, setSelectedPlan] = useState<PlanType>('yearly');
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [diag, setDiag] = useState<OfferingsDiagnostic | null>(null);
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const featureAnims = useRef(FEATURES.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    loadOfferings();
    
    // Animations
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 8, tension: 40, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, tension: 50, useNativeDriver: true }),
    ]).start();

    const featureAnimations = featureAnims.map((anim, i) =>
      Animated.timing(anim, { toValue: 1, duration: 300, delay: 200 + i * 100, useNativeDriver: true })
    );
    Animated.stagger(100, featureAnimations).start();
  }, []);

  const loadOfferings = async () => {
    setIsLoading(true);
    if (!purchasesConfigured) {
      // Android before a Google Play key is wired into RevenueCat.
      setDiag({
        ok: false,
        reason: 'Pro isn\'t available on Android yet',
        details: 'In-app purchases for Android are still being set up. Pikpik is fully usable in the meantime — Pro will arrive in a future update.',
      });
      setOffering(null);
      setIsLoading(false);
      return;
    }
    const result = await diagnoseOfferings();
    setDiag(result);
    setOffering(result.ok ? result.offering : null);
    setIsLoading(false);
  };

  const plans: PlanDisplay[] = [
    { 
      id: 'weekly', 
      label: 'Weekly', 
      badge: null,
      package: offering ? getPackageByType(offering, 'weekly') : null,
    },
    { 
      id: 'yearly', 
      label: 'Yearly', 
      badge: 'BEST VALUE',
      savings: 'Save 80%',
      package: offering ? getPackageByType(offering, 'yearly') : null,
    },
    { 
      id: 'lifetime', 
      label: 'Lifetime', 
      badge: 'FOREVER',
      package: offering ? getPackageByType(offering, 'lifetime') : null,
    },
  ];

  const selectedPlanData = plans.find(p => p.id === selectedPlan)!;

  const handlePurchase = async () => {
    const pkg = selectedPlanData.package;
    if (!pkg) {
      Alert.alert('Error', 'Package not available. Please try again.');
      return;
    }

    setIsPurchasing(true);
    const result = await purchasePackage(pkg);
    setIsPurchasing(false);

    if (result.success) {
      onPurchaseSuccess();
      return;
    }

    if (result.entitlementMismatch) {
      // Apple charged but RC didn't activate the entitlement we look for.
      // This is the silent-failure case — give the user (and any tester)
      // an actionable explanation instead of an empty paywall.
      const { expected, activeIds } = result.entitlementMismatch;
      const found = activeIds.length === 0
        ? '(none active)'
        : activeIds.join(', ');
      Alert.alert(
        'Purchase recorded — but Pro didn\'t unlock',
        `Apple confirmed the purchase, but the entitlement "${expected}" isn't active in RevenueCat. ` +
        `Active entitlements found: ${found}. ` +
        `\n\nFix in RevenueCat: ensure your entitlement identifier is exactly "${expected}" (lowercase, no spaces) and all three products are attached to it. Then hit Restore Purchases below.`,
        [{ text: 'OK' }]
      );
      return;
    }

    if (result.error && result.error !== 'cancelled') {
      Alert.alert('Purchase Failed', result.error);
    }
  };

  const handleRestore = async () => {
    setIsRestoring(true);
    const result = await restorePurchases();
    setIsRestoring(false);

    if (result.isPro) {
      Alert.alert('Welcome back! 🎉', 'Your Pro access has been restored.');
      onPurchaseSuccess();
      return;
    }

    if (result.success) {
      // Restore call worked but didn't activate our expected entitlement.
      const active = result.activeEntitlementIds ?? [];
      if (active.length > 0) {
        // Apple returned entitlements but none is "pro" — naming mismatch.
        Alert.alert(
          'Found purchases — but Pro didn\'t unlock',
          `RevenueCat returned active entitlements: ${active.join(', ')}. ` +
          `The app is looking for "pro" (lowercase, no spaces). ` +
          `Fix in RevenueCat → Entitlements: rename the active entitlement to "pro" or attach products to a "pro" entitlement.`
        );
      } else {
        Alert.alert(
          'No purchases found',
          'We couldn\'t find any previous purchases on this Apple ID. If you bought on a different account, sign in with that one first.'
        );
      }
      return;
    }

    Alert.alert('Restore Failed', result.error || 'Please try again.');
  };

  const formatPrice = (pkg: PurchasesPackage | null | undefined): string => {
    if (!pkg) return '...';
    return pkg.product.priceString;
  };

  const formatPeriod = (plan: PlanType): string => {
    switch (plan) {
      case 'weekly': return '/week';
      case 'yearly': return '/year';
      case 'lifetime': return 'one-time';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: t.bg }]}>
      {/* Background gradient */}
      <LinearGradient
        colors={isDark ? ['rgba(212,82,42,0.15)', 'transparent'] : ['rgba(212,82,42,0.1)', 'transparent']}
        style={styles.bgGradient}
      />

      {/* Close button */}
      <TouchableOpacity 
        style={[styles.closeButton, { top: insets.top + spacing.sm }]} 
        onPress={onClose}
      >
        <Ionicons name="close" size={28} color={t.textMuted} />
      </TouchableOpacity>

      {/* Content */}
      <Animated.View
        style={[
          styles.content,
          {
            paddingTop: insets.top + 60,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
        {/* Header */}
        <Animated.View style={[styles.header, { transform: [{ scale: scaleAnim }] }]}>
          <PickHeartLogo size={56} darkMode={isDark} />
          <Text style={[styles.title, { color: t.text }]}>Go Pro</Text>
          <Text style={[styles.subtitle, { color: t.textSub }]}>
            Unlock unlimited photo cleansing
          </Text>
        </Animated.View>

        {/* Features */}
        <View style={styles.features}>
          {FEATURES.map((feature, i) => (
            <Animated.View 
              key={feature.text}
              style={[
                styles.featureRow,
                { 
                  opacity: featureAnims[i],
                  transform: [{ 
                    translateX: featureAnims[i].interpolate({
                      inputRange: [0, 1],
                      outputRange: [-20, 0],
                    })
                  }]
                }
              ]}
            >
              <View style={[styles.featureIcon, { backgroundColor: `${t.terracotta}15` }]}>
                <Ionicons name={feature.icon as any} size={20} color={t.terracotta} />
              </View>
              <Text style={[styles.featureText, { color: t.text }]}>{feature.text}</Text>
            </Animated.View>
          ))}
        </View>

        {/* Plans */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={t.terracotta} />
            <Text style={[styles.loadingText, { color: t.textMuted }]}>Loading plans...</Text>
          </View>
        ) : !offering && diag && !diag.ok ? (
          <View style={[styles.diagBox, { backgroundColor: `${t.error}10`, borderColor: t.error }]}>
            <Ionicons name="warning-outline" size={28} color={t.error} />
            <Text style={[styles.diagTitle, { color: t.error }]}>Plans couldn't load</Text>
            <Text style={[styles.diagReason, { color: t.text }]}>{diag.reason}</Text>
            <Text style={[styles.diagDetail, { color: t.textMuted }]}>{diag.details}</Text>
            <TouchableOpacity
              style={[styles.diagRetry, { borderColor: t.terracotta }]}
              onPress={loadOfferings}
            >
              <Text style={[styles.diagRetryText, { color: t.terracotta }]}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.plans}>
            {plans.map((plan) => {
              const isSelected = selectedPlan === plan.id;
              const price = formatPrice(plan.package);
              return (
                <TouchableOpacity
                  key={plan.id}
                  style={[
                    styles.planCard,
                    {
                      backgroundColor: isSelected ? `${t.terracotta}10` : t.surface,
                      borderColor: isSelected ? t.terracotta : t.border,
                      borderWidth: isSelected ? 2 : 1,
                    },
                  ]}
                  onPress={() => setSelectedPlan(plan.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.planLeft}>
                    <View style={styles.planLabelRow}>
                      <Text style={[styles.planLabel, { color: t.text }]}>{plan.label}</Text>
                      {plan.badge && (
                        <View style={[styles.planBadge, { backgroundColor: t.terracotta }]}>
                          <Text style={styles.planBadgeText}>{plan.badge}</Text>
                        </View>
                      )}
                    </View>
                    {plan.savings && (
                      <Text style={[styles.planSavings, { color: t.success }]}>{plan.savings}</Text>
                    )}
                  </View>
                  <View style={styles.planPricing}>
                    <Text style={[styles.planPrice, { color: t.text }]}>{price}</Text>
                    <Text style={[styles.planPeriod, { color: t.textMuted }]}>{formatPeriod(plan.id)}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        </ScrollView>
      </Animated.View>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <TouchableOpacity 
          style={[styles.purchaseButton, (isPurchasing || isLoading) && styles.buttonDisabled]}
          onPress={handlePurchase}
          activeOpacity={0.9}
          disabled={isPurchasing || isLoading}
        >
          <LinearGradient
            colors={[t.terracotta, t.peach]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.purchaseGradient}
          >
            {isPurchasing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.purchaseText}>
                  Continue with {selectedPlanData.label}
                </Text>
                <Text style={styles.purchasePrice}>
                  {formatPrice(selectedPlanData.package)} {formatPeriod(selectedPlan)}
                </Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={handleRestore} 
          style={styles.restoreButton}
          disabled={isRestoring}
        >
          {isRestoring ? (
            <ActivityIndicator size="small" color={t.textMuted} />
          ) : (
            <Text style={[styles.restoreText, { color: t.textMuted }]}>Restore Purchases</Text>
          )}
        </TouchableOpacity>

        <Text style={[styles.disclaimer, { color: t.textMuted }]}>
          Subscriptions auto-renew until cancelled. Cancel anytime in {STORE_NAME}.
        </Text>

        <View style={styles.legalLinks}>
          <TouchableOpacity onPress={() => Linking.openURL(URLS.TERMS)}>
            <Text style={[styles.legalLink, { color: t.textMuted }]}>Terms of Use</Text>
          </TouchableOpacity>
          <Text style={[styles.legalDot, { color: t.textMuted }]}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL(URLS.PRIVACY)}>
            <Text style={[styles.legalLink, { color: t.textMuted }]}>Privacy Policy</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  bgGradient: { position: 'absolute', top: 0, left: 0, right: 0, height: 300 },
  closeButton: { position: 'absolute', right: spacing.md, zIndex: 10, padding: spacing.xs },
  content: { flex: 1, paddingHorizontal: spacing.xl },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: spacing.md },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  title: { ...typography.displayMd, marginTop: spacing.md },
  subtitle: { ...typography.body, marginTop: spacing.xs, textAlign: 'center' },
  features: { gap: spacing.md, marginBottom: spacing.xl },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  featureIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  featureText: { ...typography.body, fontWeight: '500' },
  loadingContainer: { alignItems: 'center', paddingVertical: spacing.xl },
  loadingText: { marginTop: spacing.md, ...typography.body },
  diagBox: {
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: spacing.xs,
    marginVertical: spacing.md,
  },
  diagTitle: { ...typography.titleMd, marginTop: spacing.xs },
  diagReason: { ...typography.body, fontWeight: '600', textAlign: 'center' },
  diagDetail: { ...typography.bodySm, textAlign: 'center', marginTop: 4 },
  diagRetry: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  diagRetryText: { ...typography.bodySm, fontWeight: '700' },
  plans: { gap: spacing.sm },
  planCard: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderRadius: radius.xl, gap: spacing.sm },
  planLeft: { flex: 1, gap: 2 },
  planLabelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  planBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  planBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  planLabel: { ...typography.titleMd },
  planSavings: { ...typography.bodySm, fontWeight: '600' },
  planPricing: { alignItems: 'flex-end' },
  planPrice: { ...typography.titleLg, fontWeight: '700' },
  planPeriod: { ...typography.bodySm },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  purchaseButton: { borderRadius: radius.xl, overflow: 'hidden', marginBottom: spacing.md },
  buttonDisabled: { opacity: 0.7 },
  purchaseGradient: { paddingVertical: spacing.md, alignItems: 'center', minHeight: 56, justifyContent: 'center' },
  purchaseText: { ...typography.titleMd, color: '#fff', fontWeight: '700' },
  purchasePrice: { ...typography.bodySm, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  restoreButton: { alignItems: 'center', paddingVertical: spacing.sm, minHeight: 40, justifyContent: 'center' },
  restoreText: { ...typography.bodySm },
  disclaimer: { ...typography.caption, textAlign: 'center', marginTop: spacing.xs },
  legalLinks: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: spacing.xs, gap: spacing.xs },
  legalLink: { ...typography.caption, textDecorationLine: 'underline' },
  legalDot: { ...typography.caption },
});
