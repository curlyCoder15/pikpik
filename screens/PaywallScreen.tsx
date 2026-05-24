import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated, ActivityIndicator, Alert, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PurchasesOffering, PurchasesPackage } from 'react-native-purchases';
import { PickHeartLogo } from '../components/PickHeartLogo';
import { typography, spacing, radius } from '../constants/tokens';
import { URLS } from '../constants/config';
import { useColors } from '../hooks/useColors';
import { useTheme } from '../context/ThemeContext';
import { getOfferings, purchasePackage, restorePurchases, getPackageByType } from '../services/purchases';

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
    const currentOffering = await getOfferings();
    setOffering(currentOffering);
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
    } else if (result.error && result.error !== 'cancelled') {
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
    } else if (result.success) {
      Alert.alert('No Purchases Found', 'We couldn\'t find any previous purchases to restore.');
    } else {
      Alert.alert('Restore Failed', result.error || 'Please try again.');
    }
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
          }
        ]}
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
                  {plan.badge && (
                    <View style={[styles.planBadge, { backgroundColor: t.terracotta }]}>
                      <Text style={styles.planBadgeText}>{plan.badge}</Text>
                    </View>
                  )}
                  <View style={styles.planHeader}>
                    <Text style={[styles.planLabel, { color: t.text }]}>{plan.label}</Text>
                    {plan.savings && (
                      <Text style={[styles.planSavings, { color: t.success }]}>{plan.savings}</Text>
                    )}
                  </View>
                  <View style={styles.planPricing}>
                    <Text style={[styles.planPrice, { color: t.text }]}>{price}</Text>
                    <Text style={[styles.planPeriod, { color: t.textMuted }]}>{formatPeriod(plan.id)}</Text>
                  </View>
                  {isSelected && (
                    <View style={[styles.selectedCheck, { backgroundColor: t.terracotta }]}>
                      <Ionicons name="checkmark" size={14} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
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
          Subscriptions auto-renew until cancelled. Cancel anytime in the App Store.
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
  header: { alignItems: 'center', marginBottom: spacing.xl },
  title: { ...typography.displayMd, marginTop: spacing.md },
  subtitle: { ...typography.body, marginTop: spacing.xs, textAlign: 'center' },
  features: { gap: spacing.md, marginBottom: spacing.xl },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  featureIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  featureText: { ...typography.body, fontWeight: '500' },
  loadingContainer: { alignItems: 'center', paddingVertical: spacing.xl },
  loadingText: { marginTop: spacing.md, ...typography.body },
  plans: { gap: spacing.sm },
  planCard: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderRadius: radius.xl, position: 'relative', overflow: 'hidden' },
  planBadge: { position: 'absolute', top: 0, right: 0, paddingHorizontal: 10, paddingVertical: 4, borderBottomLeftRadius: radius.md },
  planBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  planHeader: { flex: 1 },
  planLabel: { ...typography.titleMd },
  planSavings: { ...typography.bodySm, fontWeight: '600', marginTop: 2 },
  planPricing: { alignItems: 'flex-end' },
  planPrice: { ...typography.titleLg, fontWeight: '700' },
  planPeriod: { ...typography.bodySm },
  selectedCheck: { position: 'absolute', left: spacing.md, width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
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
