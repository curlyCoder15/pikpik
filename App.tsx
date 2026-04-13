import React, { useState, useEffect, useCallback } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CONFIG } from './constants/config';
import { AppProvider } from './context/AppContext';
import { SplashScreen } from './screens/SplashScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { SwipeScreen } from './screens/SwipeScreen';

type Screen = 'splash' | 'onboarding' | 'home' | 'swipe';

const STORAGE_KEYS = {
  ONBOARDING_COMPLETE: '@pikpik/onboarding_complete',
  SWIPES_LEFT: '@pikpik/swipes_left',
  LAST_SWIPE_DATE: '@pikpik/last_swipe_date',
  TOTAL_DELETED: '@pikpik/total_deleted',
  TOTAL_KEPT: '@pikpik/total_kept',
  TOTAL_FAVED: '@pikpik/total_faved',
  HAPTICS_ENABLED: '@pikpik/haptics_enabled',
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('splash');
  const [isReady, setIsReady] = useState(false);
  
  // Stats
  const [swipesLeft, setSwipesLeft] = useState(CONFIG.FREE_DAILY_SWIPES);
  const [totalDeleted, setTotalDeleted] = useState(0);
  const [totalKept, setTotalKept] = useState(0);
  const [totalFaved, setTotalFaved] = useState(0);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);

  // Load persisted state on mount
  useEffect(() => {
    loadPersistedState();
  }, []);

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
      ] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETE),
        AsyncStorage.getItem(STORAGE_KEYS.SWIPES_LEFT),
        AsyncStorage.getItem(STORAGE_KEYS.LAST_SWIPE_DATE),
        AsyncStorage.getItem(STORAGE_KEYS.TOTAL_DELETED),
        AsyncStorage.getItem(STORAGE_KEYS.TOTAL_KEPT),
        AsyncStorage.getItem(STORAGE_KEYS.TOTAL_FAVED),
        AsyncStorage.getItem(STORAGE_KEYS.HAPTICS_ENABLED),
      ]);

      // Check if it's a new day - reset swipes if so
      const today = new Date().toDateString();
      const lastDate = savedLastDate || '';
      
      if (lastDate !== today) {
        // New day - reset swipes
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

  const handleSwipe = useCallback(async (action: 'delete' | 'keep' | 'fave') => {
    // Update swipes left
    const newSwipesLeft = Math.max(0, swipesLeft - 1);
    setSwipesLeft(newSwipesLeft);
    await AsyncStorage.setItem(STORAGE_KEYS.SWIPES_LEFT, String(newSwipesLeft));
    await AsyncStorage.setItem(STORAGE_KEYS.LAST_SWIPE_DATE, new Date().toDateString());

    // Update totals immediately (optimistic)
    if (action === 'delete') {
      const newTotal = totalDeleted + 1;
      setTotalDeleted(newTotal);
      await AsyncStorage.setItem(STORAGE_KEYS.TOTAL_DELETED, String(newTotal));
    } else if (action === 'keep') {
      const newTotal = totalKept + 1;
      setTotalKept(newTotal);
      await AsyncStorage.setItem(STORAGE_KEYS.TOTAL_KEPT, String(newTotal));
    } else if (action === 'fave') {
      const newTotal = totalFaved + 1;
      setTotalFaved(newTotal);
      await AsyncStorage.setItem(STORAGE_KEYS.TOTAL_FAVED, String(newTotal));
    }
  }, [swipesLeft, totalDeleted, totalKept, totalFaved]);

  // Adjust delete count if user cancels batch delete
  const adjustDeleteCount = useCallback(async (cancelledCount: number) => {
    if (cancelledCount <= 0) return;
    
    const newTotal = Math.max(0, totalDeleted - cancelledCount);
    setTotalDeleted(newTotal);
    await AsyncStorage.setItem(STORAGE_KEYS.TOTAL_DELETED, String(newTotal));
  }, [totalDeleted]);

  const handleSplashComplete = useCallback(() => {
    if (onboardingComplete) {
      setScreen('home');
    } else {
      setScreen('onboarding');
    }
  }, [onboardingComplete]);

  // Don't render until state is loaded
  if (!isReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <StatusBar style="dark" />
          {screen === 'splash' && (
            <SplashScreen onComplete={handleSplashComplete} />
          )}
          {screen === 'onboarding' && (
            <OnboardingScreen 
              onComplete={() => {
                completeOnboarding();
                setScreen('home');
              }}
              onRequestPermission={() => {
                completeOnboarding();
                setScreen('home');
              }}
            />
          )}
          {screen === 'home' && (
            <HomeScreen 
              onStartSwipe={() => setScreen('swipe')}
              swipesLeft={swipesLeft}
              totalDeleted={totalDeleted}
              totalKept={totalKept}
              totalFaved={totalFaved}
            />
          )}
          {screen === 'swipe' && (
            <SwipeScreen 
              onBack={() => setScreen('home')}
              swipesLeft={swipesLeft}
              onSwipe={handleSwipe}
              onCancelDelete={adjustDeleteCount}
              hapticsEnabled={hapticsEnabled}
            />
          )}
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
