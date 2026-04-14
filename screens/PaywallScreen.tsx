import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PickHeartLogo } from '../components/PickHeartLogo';
import { typography, spacing, radius } from '../constants/tokens';
import { useColors } from '../hooks/useColors';
import { useTheme } from '../context/ThemeContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface PaywallScreenProps {
  onClose: () => void;
  onPurchase: (plan: 'weekly' | 'yearly' | 'lifetime') => void;
  onRestore: () => void;
}

const FEATURES = [
  { icon: 'infinite-outline', text: 'Unlimited daily swipes' },
  { icon: 'albums-outline', text: 'Access all albums' },
  { icon: 'star-outline', text: 'Favorites collection' },
  { icon: 'flash-outline', text: 'Priority support' },
];

const PLANS = [
  { 
    id: 'weekly' as const, 
    label: 'Weekly', 
    price: '$1.99', 
    period: '/week',
    badge: null,
  },
  { 
    id: 'yearly' as const, 
    label: 'Yearly', 
    price: '$19.99', 
    period: '/year',
    badge: 'BEST VALUE',
    savings: 'Save 80%',
  },
  { 
    id: 'lifetime' as const, 
    label: 'Lifetime', 
    price: '$39.99', 
    period: 'one-time',
    badge: 'FOREVER',
  },
];

export function PaywallScreen({ onClose, onPurchase, onRestore }: PaywallScreenProps) {
  const t = useColors();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  
  const [selectedPlan, setSelectedPlan] = React.useState<'weekly' | 'yearly' | 'lifetime'>('yearly');
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const featureAnims = useRef(FEATURES.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    // Main content animation
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 8, tension: 40, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, tension: 50, useNativeDriver: true }),
    ]).start();

    // Staggered feature animations
    const featureAnimations = featureAnims.map((anim, i) =>
      Animated.timing(anim, { toValue: 1, duration: 300, delay: 200 + i * 100, useNativeDriver: true })
    );
    Animated.stagger(100, featureAnimations).start();
  }, []);

  const selectedPlanData = PLANS.find(p => p.id === selectedPlan)!;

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
        <View style={styles.plans}>
          {PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.id;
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
                  <Text style={[styles.planPrice, { color: t.text }]}>{plan.price}</Text>
                  <Text style={[styles.planPeriod, { color: t.textMuted }]}>{plan.period}</Text>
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
      </Animated.View>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <TouchableOpacity 
          style={styles.purchaseButton}
          onPress={() => onPurchase(selectedPlan)}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={[t.terracotta, t.peach]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.purchaseGradient}
          >
            <Text style={styles.purchaseText}>
              Continue with {selectedPlanData.label}
            </Text>
            <Text style={styles.purchasePrice}>
              {selectedPlanData.price} {selectedPlanData.period}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity onPress={onRestore} style={styles.restoreButton}>
          <Text style={[styles.restoreText, { color: t.textMuted }]}>Restore Purchases</Text>
        </TouchableOpacity>

        <Text style={[styles.disclaimer, { color: t.textMuted }]}>
          Cancel anytime. Subscription auto-renews.
        </Text>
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
  purchaseGradient: { paddingVertical: spacing.md, alignItems: 'center' },
  purchaseText: { ...typography.titleMd, color: '#fff', fontWeight: '700' },
  purchasePrice: { ...typography.bodySm, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  restoreButton: { alignItems: 'center', paddingVertical: spacing.sm },
  restoreText: { ...typography.bodySm },
  disclaimer: { ...typography.caption, textAlign: 'center', marginTop: spacing.xs },
});
