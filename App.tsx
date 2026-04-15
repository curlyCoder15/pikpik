import React, { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as MediaLibrary from 'expo-media-library';
import { CONFIG } from './constants/config';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import * as db from './database/db';
import { SplashScreen } from './screens/SplashScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { SwipeScreen } from './screens/SwipeScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { PaywallScreen } from './screens/PaywallScreen';
import { HelpScreen } from './screens/HelpScreen';

type Screen = 'splash' | 'onboarding' | 'home' | 'swipe' | 'settings' | 'review' | 'paywall' | 'help';

const STORAGE_KEYS = {
  ONBOARDING_COMPLETE: '@pikpik/onboarding_complete',
  SWIPES_LEFT: '@pikpik/swipes_left',
  LAST_SWIPE_DATE: '@pikpik/last_swipe_date',
  TOTAL_DELETED: '@pikpik/total_deleted',
  TOTAL_KEPT: '@pikpik/total_kept',
  TOTAL_FAVED: '@pikpik/total_faved',
  HAPTICS_ENABLED: '@pikpik/haptics_enabled',
  IS_PRO: '@pikpik/is_pro',
};

function AppContent() {
  const { isDark } = useTheme();
  
  const [screen, setScreen] = useState<Screen>('splash');
  const [previousScreen, setPreviousScreen] = useState<Screen>('home');
  const [isReady, setIsReady] = useState(false);
  const [dbReady, setDbReady] = useState(false);
  
  // Stats
  const [swipesLeft, setSwipesLeft] = useState(CONFIG.FREE_DAILY_SWIPES);
  const [totalDeleted, setTotalDeleted] = useState(0);
  const [totalKept, setTotalKept] = useState(0);
  const [totalFaved, setTotalFaved] = useState(0);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [isPro, setIsPro] = useState(false);
  const [seenCount, setSeenCount] = useState(0);
  
  // Pending deletes
  const [toDeleteIds, setToDeleteIds] = useState<string[]>([]);

  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    try {
      // Initialize database
      await db.getDatabase();
      const count = await db.getSeenCount();
      setSeenCount(count);
      setDbReady(true);
      
      // Load other persisted state
      await loadPersistedState();
    } catch (e) {
      console.log('Init error:', e);
      setDbReady(true);
      setIsReady(true);
    }
  };

  const loadPersistedState = async () => {
    try {
      const [
        savedOnboarding,
        savedSwipes,
        savedLastDate,
        savedDeleted,
        savedKept,
        savedFaved,
        savedHaptics,
        savedIsPro,
      ] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETE),
        AsyncStorage.getItem(STORAGE_KEYS.SWIPES_LEFT),
        AsyncStorage.getItem(STORAGE_KEYS.LAST_SWIPE_DATE),
        AsyncStorage.getItem(STORAGE_KEYS.TOTAL_DELETED),
        AsyncStorage.getItem(STORAGE_KEYS.TOTAL_KEPT),
        AsyncStorage.getItem(STORAGE_KEYS.TOTAL_FAVED),
        AsyncStorage.getItem(STORAGE_KEYS.HAPTICS_ENABLED),
        AsyncStorage.getItem(STORAGE_KEYS.IS_PRO),
      ]);

      const today = new Date().toDateString();
      const lastDate = savedLastDate || '';
      
      if (lastDate !== today) {
        setSwipesLeft(CONFIG.FREE_DAILY_SWIPES);
        await AsyncStorage.setItem(STORAGE_KEYS.SWIPES_LEFT, String(CONFIG.FREE_DAILY_SWIPES));
        await AsyncStorage.setItem(STORAGE_KEYS.LAST_SWIPE_DATE, today);
      } else if (savedSwipes) {
        setSwipesLeft(parseInt(savedSwipes, 10));
      }

      if (savedOnboarding === 'true') setOnboardingComplete(true);
      if (savedDeleted) setTotalDeleted(parseInt(savedDeleted, 10));
      if (savedKept) setTotalKept(parseInt(savedKept, 10));
      if (savedFaved) setTotalFaved(parseInt(savedFaved, 10));
      if (savedHaptics !== null) setHapticsEnabled(savedHaptics !== 'false');
      if (savedIsPro === 'true') setIsPro(true);

      setIsReady(true);
    } catch (e) {
      console.log('Failed to load state:', e);
      setIsReady(true);
    }
  };

  const completeOnboarding = useCallback(async () => {
    setOnboardingComplete(true);
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETE, 'true');
  }, []);

  const handleSwipe = useCallback(async (action: 'delete' | 'keep' | 'fave', assetId?: string, creationTime?: number) => {
    // Update seen count
    setSeenCount(prev => prev + 1);

    // Pro users have unlimited swipes
    if (!isPro) {
      const newSwipesLeft = Math.max(0, swipesLeft - 1);
      setSwipesLeft(newSwipesLeft);
      await AsyncStorage.setItem(STORAGE_KEYS.SWIPES_LEFT, String(newSwipesLeft));
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_SWIPE_DATE, new Date().toDateString());
    }

    if (action === 'delete') {
      const newTotal = totalDeleted + 1;
      setTotalDeleted(newTotal);
      await AsyncStorage.setItem(STORAGE_KEYS.TOTAL_DELETED, String(newTotal));
      if (assetId) setToDeleteIds(prev => [...prev, assetId]);
    } else if (action === 'keep') {
      const newTotal = totalKept + 1;
      setTotalKept(newTotal);
      await AsyncStorage.setItem(STORAGE_KEYS.TOTAL_KEPT, String(newTotal));
    } else if (action === 'fave') {
      const newTotal = totalFaved + 1;
      setTotalFaved(newTotal);
      await AsyncStorage.setItem(STORAGE_KEYS.TOTAL_FAVED, String(newTotal));
    }
  }, [swipesLeft, totalDeleted, totalKept, totalFaved, isPro]);

  const adjustDeleteCount = useCallback(async (cancelledCount: number) => {
    if (cancelledCount <= 0) return;
    const newTotal = Math.max(0, totalDeleted - cancelledCount);
    setTotalDeleted(newTotal);
    await AsyncStorage.setItem(STORAGE_KEYS.TOTAL_DELETED, String(newTotal));
  }, [totalDeleted]);

  const handleToggleHaptics = useCallback(async (enabled: boolean) => {
    setHapticsEnabled(enabled);
    await AsyncStorage.setItem(STORAGE_KEYS.HAPTICS_ENABLED, String(enabled));
  }, []);

  const handleResetStats = useCallback(async () => {
    setTotalDeleted(0);
    setTotalKept(0);
    setTotalFaved(0);
    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEYS.TOTAL_DELETED, '0'),
      AsyncStorage.setItem(STORAGE_KEYS.TOTAL_KEPT, '0'),
      AsyncStorage.setItem(STORAGE_KEYS.TOTAL_FAVED, '0'),
    ]);
  }, []);

  const handleResetSeenHistory = useCallback(async () => {
    await db.resetSeenHistory();
    setSeenCount(0);
  }, []);

  const handleSplashComplete = useCallback(() => {
    setScreen(onboardingComplete ? 'home' : 'onboarding');
  }, [onboardingComplete]);

  // Paywall handlers
  const showPaywall = useCallback((from: Screen) => {
    setPreviousScreen(from);
    setScreen('paywall');
  }, []);

  const handlePurchase = useCallback(async (plan: 'weekly' | 'yearly' | 'lifetime') => {
    Alert.alert(
      'Purchase',
      `This will integrate with RevenueCat for ${plan} plan. For testing, tap "Simulate Purchase" to unlock Pro.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Simulate Purchase', 
          onPress: async () => {
            setIsPro(true);
            await AsyncStorage.setItem(STORAGE_KEYS.IS_PRO, 'true');
            setScreen(previousScreen);
            Alert.alert('Welcome! 🎉', 'You now have unlimited swipes!');
          }
        },
      ]
    );
  }, [previousScreen]);

  const handleRestore = useCallback(async () => {
    Alert.alert(
      'Restore Purchases',
      'This will check for existing purchases via RevenueCat.',
      [{ text: 'OK' }]
    );
  }, []);

  // Review screen handlers
  const handleConfirmDelete = useCallback(async () => {
    if (toDeleteIds.length === 0) return;
    try {
      await MediaLibrary.deleteAssetsAsync(toDeleteIds);
    } catch (e) {
      console.log('Delete error:', e);
      adjustDeleteCount(toDeleteIds.length);
    }
    setToDeleteIds([]);
    setScreen('home');
  }, [toDeleteIds, adjustDeleteCount]);

  const handleRemoveFromDelete = useCallback(async (id: string) => {
    setToDeleteIds(prev => prev.filter(i => i !== id));
    adjustDeleteCount(1);
  }, [adjustDeleteCount]);

  const handleClearAllDeletes = useCallback(async () => {
    const count = toDeleteIds.length;
    setToDeleteIds([]);
    adjustDeleteCount(count);
    setScreen('home');
  }, [toDeleteIds, adjustDeleteCount]);

  const handleSwipeBack = useCallback(() => {
    if (toDeleteIds.length > 0) {
      setScreen('review');
    } else {
      setScreen('home');
    }
  }, [toDeleteIds]);

  const handleStartSwipe = useCallback(() => {
    if (!isPro && swipesLeft <= 0) {
      showPaywall('home');
    } else {
      setScreen('swipe');
    }
  }, [isPro, swipesLeft, showPaywall]);

  // Wait for both app state and database to be ready
  if (!isReady || !dbReady) return null;

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {screen === 'splash' && <SplashScreen onComplete={handleSplashComplete} />}
      {screen === 'onboarding' && (
        <OnboardingScreen 
          onComplete={() => { completeOnboarding(); setScreen('home'); }}
          onRequestPermission={() => { completeOnboarding(); setScreen('home'); }}
        />
      )}
      {screen === 'home' && (
        <HomeScreen 
          onStartSwipe={handleStartSwipe}
          onOpenSettings={() => setScreen('settings')}
          onOpenReview={() => setScreen('review')}
          onOpenPaywall={() => showPaywall('home')}
          swipesLeft={swipesLeft}
          totalDeleted={totalDeleted}
          totalKept={totalKept}
          totalFaved={totalFaved}
          pendingDeleteCount={toDeleteIds.length}
          isPro={isPro}
        />
      )}
      {screen === 'swipe' && (
        <SwipeScreen 
          onBack={handleSwipeBack}
          swipesLeft={swipesLeft}
          onSwipe={handleSwipe}
          onCancelDelete={adjustDeleteCount}
          hapticsEnabled={hapticsEnabled}
          toDeleteIds={toDeleteIds}
          setToDeleteIds={setToDeleteIds}
          isPro={isPro}
          onShowPaywall={() => showPaywall('swipe')}
        />
      )}
      {screen === 'settings' && (
        <SettingsScreen
          onBack={() => setScreen('home')}
          hapticsEnabled={hapticsEnabled}
          onToggleHaptics={handleToggleHaptics}
          onResetStats={handleResetStats}
          onResetSeenHistory={handleResetSeenHistory}
          totalDeleted={totalDeleted}
          totalKept={totalKept}
          totalFaved={totalFaved}
          isPro={isPro}
          onOpenPaywall={() => showPaywall('settings')}
          seenCount={seenCount}
          onOpenHelp={() => setScreen('help')}
        />
      )}
      {screen === 'review' && (
        <ReviewScreen
          toDeleteIds={toDeleteIds}
          onBack={() => setScreen('home')}
          onConfirmDelete={handleConfirmDelete}
          onRemoveFromDelete={handleRemoveFromDelete}
          onClearAll={handleClearAllDeletes}
        />
      )}
      {screen === 'paywall' && (
        <PaywallScreen
          onClose={() => setScreen(previousScreen)}
          onPurchase={handlePurchase}
          onRestore={handleRestore}
        />
      )}
      {screen === 'help' && (
        <HelpScreen onBack={() => setScreen('settings')} />
      )}
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppContent />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
