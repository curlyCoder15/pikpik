import React, { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ExpoSplashScreen from 'expo-splash-screen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system/legacy';
import { Image } from 'expo-image';
import { CONFIG } from './constants/config';

// masala: prevent the native splash from auto-hiding the instant our JS
// loads. The earlier behaviour was: native splash → white "Downloading
// 100%..." flash → JS SplashScreen → home. By holding the native splash
// up until we're hydrated and ready to render the first real screen, we
// eliminate the white flash AND remove the need for the JS SplashScreen
// entirely (it was a double of the native one). The call is sync and
// must run at module load, before any React render.
ExpoSplashScreen.preventAutoHideAsync().catch(() => {
  // No-op: hideAsync below will still work even if this was a no-op
  // because the splash already hid (e.g. fast-refresh in dev).
});
import { ThemeProvider, useTheme } from './context/ThemeContext';
import * as db from './database/db';
import { initializePurchases, checkProStatus, resetRevenueCatUser } from './services/purchases';
import { SplashScreen } from './screens/SplashScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { SwipeScreen } from './screens/SwipeScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { PaywallScreen } from './screens/PaywallScreen';
import { HelpScreen } from './screens/HelpScreen';
import { ErrorBoundary } from './components/ErrorBoundary';

type Screen = 'splash' | 'onboarding' | 'home' | 'swipe' | 'settings' | 'review' | 'paywall' | 'help';

const STORAGE_KEYS = {
  ONBOARDING_COMPLETE: '@pikpik/onboarding_complete',
  SWIPES_LEFT: '@pikpik/swipes_left',
  LAST_SWIPE_DATE: '@pikpik/last_swipe_date',
  TOTAL_DELETED: '@pikpik/total_deleted',
  TOTAL_KEPT: '@pikpik/total_kept',
  TOTAL_FAVED: '@pikpik/total_faved',
  TOTAL_BYTES_FREED: '@pikpik/total_bytes_freed',
  HAPTICS_ENABLED: '@pikpik/haptics_enabled',
  IS_PRO: '@pikpik/is_pro',
  SWIPE_FILTERS: '@pikpik/swipe_filters',
  TO_DELETE_IDS: '@pikpik/to_delete_ids',
};

function AppContent() {
  const { isDark } = useTheme();
  
  const [screen, setScreen] = useState<Screen>('splash');
  const [previousScreen, setPreviousScreen] = useState<Screen>('home');
  const [isReady, setIsReady] = useState(false);
  const [dbReady, setDbReady] = useState(false);
  
  // Stats
  const [swipesLeft, setSwipesLeft] = useState<number>(CONFIG.FREE_DAILY_SWIPES);
  const [totalDeleted, setTotalDeleted] = useState(0);
  const [totalKept, setTotalKept] = useState(0);
  const [totalFaved, setTotalFaved] = useState(0);
  const [totalBytesFreed, setTotalBytesFreed] = useState(0);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [isPro, setIsPro] = useState(false);
  const [seenCount, setSeenCount] = useState(0);
  
  // Pending deletes
  const [toDeleteIds, setToDeleteIds] = useState<string[]>([]);

  useEffect(() => {
    initApp();
  }, []);

  // masala: hide the native splash the moment our state is hydrated AND we
  // know which screen to render. Skipping the in-app SplashScreen entirely:
  // before masala the flow was native-splash → JS-splash (with its own
  // 2s wait) → home, which felt slow and double. Now it's native-splash
  // → home directly.
  useEffect(() => {
    if (!isReady) return;
    setScreen(onboardingComplete ? 'home' : 'onboarding');
    ExpoSplashScreen.hideAsync().catch(() => {
      // If it was already hidden (fast refresh, etc.) ignore.
    });
  }, [isReady, onboardingComplete]);

  // Persist the pending-delete queue whenever it changes. Gated on isReady so
  // we don't write an empty [] over the persisted value before hydration has
  // had a chance to load it.
  useEffect(() => {
    if (!isReady) return;
    AsyncStorage.setItem(
      STORAGE_KEYS.TO_DELETE_IDS,
      JSON.stringify(toDeleteIds)
    ).catch(() => {});
  }, [toDeleteIds, isReady]);

  const initApp = async () => {
    try {
      // Initialize RevenueCat
      await initializePurchases();
      
      // Check Pro status from RevenueCat. RC is the source of truth — when
      // it returns 'pro' or 'free', we overwrite the local cache. Only
      // 'unknown' (network error / SDK not configured) preserves the cache,
      // so a user offline for one launch doesn't lose their Pro badge.
      const proStatus = await checkProStatus();
      const rcAuthoritative = proStatus === 'pro' || proStatus === 'free';
      if (proStatus === 'pro') {
        setIsPro(true);
        await AsyncStorage.setItem(STORAGE_KEYS.IS_PRO, 'true');
      } else if (proStatus === 'free') {
        setIsPro(false);
        await AsyncStorage.setItem(STORAGE_KEYS.IS_PRO, 'false');
      }
      // if 'unknown', loadPersistedState will fall back to the cached value.

      // Initialize database
      await db.getDatabase();
      const count = await db.getSeenCount();
      setSeenCount(count);
      setDbReady(true);

      // Load other persisted state
      await loadPersistedState(rcAuthoritative);
    } catch (e) {
      console.log('Init error:', e);
      setDbReady(true);
      setIsReady(true);
    }
  };

  const loadPersistedState = async (rcAuthoritative: boolean = false) => {
    try {
      const [
        savedOnboarding,
        savedSwipes,
        savedLastDate,
        savedDeleted,
        savedKept,
        savedFaved,
        savedBytesFreed,
        savedHaptics,
        savedIsPro,
        savedToDelete,
      ] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETE),
        AsyncStorage.getItem(STORAGE_KEYS.SWIPES_LEFT),
        AsyncStorage.getItem(STORAGE_KEYS.LAST_SWIPE_DATE),
        AsyncStorage.getItem(STORAGE_KEYS.TOTAL_DELETED),
        AsyncStorage.getItem(STORAGE_KEYS.TOTAL_KEPT),
        AsyncStorage.getItem(STORAGE_KEYS.TOTAL_FAVED),
        AsyncStorage.getItem(STORAGE_KEYS.TOTAL_BYTES_FREED),
        AsyncStorage.getItem(STORAGE_KEYS.HAPTICS_ENABLED),
        AsyncStorage.getItem(STORAGE_KEYS.IS_PRO),
        AsyncStorage.getItem(STORAGE_KEYS.TO_DELETE_IDS),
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
      if (savedBytesFreed) setTotalBytesFreed(parseInt(savedBytesFreed, 10));
      if (savedToDelete) {
        try {
          const parsed = JSON.parse(savedToDelete);
          if (Array.isArray(parsed)) {
            setToDeleteIds(parsed.filter((x): x is string => typeof x === 'string'));
          }
        } catch {
          // Malformed JSON — start with empty queue rather than crashing.
        }
      }
      if (savedHaptics !== null) setHapticsEnabled(savedHaptics !== 'false');
      // Only fall back to the local cache if RC couldn't be reached. When RC
      // gave us a definitive yes/no, that answer wins — don't let a stale
      // cached 'true' resurrect Pro after RC said the entitlement is free.
      if (!rcAuthoritative) {
        if (savedIsPro === 'true') setIsPro(true);
        else if (savedIsPro === 'false') setIsPro(false);
      }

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
      if (assetId) {
        setToDeleteIds(prev => (prev.includes(assetId) ? prev : [...prev, assetId]));
      }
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
    setTotalBytesFreed(0);
    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEYS.TOTAL_DELETED, '0'),
      AsyncStorage.setItem(STORAGE_KEYS.TOTAL_KEPT, '0'),
      AsyncStorage.setItem(STORAGE_KEYS.TOTAL_FAVED, '0'),
      AsyncStorage.setItem(STORAGE_KEYS.TOTAL_BYTES_FREED, '0'),
    ]);
  }, []);

  const handleResetSeenHistory = useCallback(async () => {
    await db.resetSeenHistory();
    setSeenCount(0);
  }, []);

  const handleEraseAllData = useCallback(async () => {
    // Wipe local DB
    await db.eraseAllData();
    // Wipe every AsyncStorage key we own
    await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
    // Nuke expo-image's on-disk + in-memory cache. Before arepa we used
    // cachePolicy="memory-disk" which meant a 10K-photo review session left
    // many gigabytes of thumbnails on disk. "Erase All Data" promises a
    // fresh-install experience; without this the user would reset onboarding
    // but still see the legacy disk footprint.
    try {
      await Image.clearDiskCache();
      await Image.clearMemoryCache();
    } catch {
      // Cache clear is best-effort — never block the reset on it.
    }
    // Reset RC's anonymous user ID so testing as "a new user" actually works
    // (otherwise the device's RC user persists across sandbox account changes,
    // and the next launch reports the old Pro entitlement). Pro purchases
    // remain on file with Apple — Restore Purchases on the paywall pulls them
    // back to whatever the new anonymous RC user is.
    await resetRevenueCatUser();
    // Reset all in-memory state
    setIsPro(false);
    setSwipesLeft(CONFIG.FREE_DAILY_SWIPES);
    setTotalDeleted(0);
    setTotalKept(0);
    setTotalFaved(0);
    setTotalBytesFreed(0);
    setOnboardingComplete(false);
    setHapticsEnabled(true);
    setSeenCount(0);
    setToDeleteIds([]);
    // Send the user back through onboarding so it feels like a fresh install.
    setScreen('onboarding');
  }, []);

  const handleSplashComplete = useCallback(() => {
    setScreen(onboardingComplete ? 'home' : 'onboarding');
  }, [onboardingComplete]);

  // Paywall handlers
  const showPaywall = useCallback((from: Screen) => {
    setPreviousScreen(from);
    setScreen('paywall');
  }, []);

  const handlePurchaseSuccess = useCallback(async () => {
    setIsPro(true);
    await AsyncStorage.setItem(STORAGE_KEYS.IS_PRO, 'true');
    setScreen(previousScreen);
  }, [previousScreen]);

  // Review screen handlers
  const handleConfirmDelete = useCallback(async () => {
    if (toDeleteIds.length === 0) return;

    // ── Snapshot + parallel kick-off ─────────────────────────────────
    // Two things happen in parallel from this point:
    //   1. deleteAssetsAsync — the iOS system "Are you sure?" prompt
    //      appears IMMEDIATELY (within ~tens of ms). Previously the
    //      bytes-credit loop blocked here, so for a 10K queue the prompt
    //      didn't appear for ~60 seconds.
    //   2. Sampled bytes estimate — we look at the FIRST 20 IDs in the
    //      queue, compute their average file size, and extrapolate to
    //      the full queue count. Always finishes in ~200ms regardless
    //      of queue size. Loses some accuracy vs the old per-asset
    //      summation, but for a "Storage freed" counter that's a fair
    //      trade for not making the user wait a minute. iCloud-only
    //      assets contribute 0 to the sample so the estimate skews low
    //      if most of the queue is iCloud, which is the conservative
    //      direction we want.
    const idsSnapshot = [...toDeleteIds];

    const bytesEstimatePromise = (async (): Promise<number> => {
      const SAMPLE_SIZE = Math.min(20, idsSnapshot.length);
      if (SAMPLE_SIZE === 0) return 0;
      const sample = idsSnapshot.slice(0, SAMPLE_SIZE);
      const BATCH = 10;
      const sampleSizes: number[] = [];
      try {
        for (let i = 0; i < sample.length; i += BATCH) {
          const chunk = sample.slice(i, i + BATCH);
          const chunkSizes = await Promise.all(
            chunk.map(async (id) => {
              try {
                const info = await MediaLibrary.getAssetInfoAsync(id);
                const localUri = info.localUri;
                if (!localUri) return 0;
                const fi = await FileSystem.getInfoAsync(localUri);
                return fi.exists ? fi.size : 0;
              } catch {
                return 0;
              }
            })
          );
          for (const s of chunkSizes) sampleSizes.push(s);
        }
      } catch {
        return 0;
      }
      const valid = sampleSizes.filter((s) => s > 0);
      if (valid.length === 0) return 0;
      const avg = valid.reduce((a, b) => a + b, 0) / valid.length;
      return Math.round(avg * idsSnapshot.length);
    })();

    try {
      await MediaLibrary.deleteAssetsAsync(toDeleteIds);
      // Deletion succeeded. Credit the bytes estimate if it's ready.
      const bytesToCredit = await bytesEstimatePromise;
      if (bytesToCredit > 0) {
        const newTotal = totalBytesFreed + bytesToCredit;
        setTotalBytesFreed(newTotal);
        await AsyncStorage.setItem(STORAGE_KEYS.TOTAL_BYTES_FREED, String(newTotal));
      }
      setToDeleteIds([]);
      setScreen('home');
    } catch (e) {
      // iOS prompt cancelled OR genuine native error. Don't clear the queue
      // and don't decrement totalDeleted — the photos are still queued, the
      // swipe-left decisions still count. Stay on the Review screen so the
      // user can re-tap Delete or restore items individually.
      console.log('Delete cancelled or failed (queue preserved):', e);
    }
  }, [toDeleteIds, totalBytesFreed]);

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
      {/* masala: 'splash' state stays mounted only while native splash is
          still up. As soon as initApp() finishes, the effect above bumps
          us to 'home' or 'onboarding' and calls ExpoSplashScreen.hideAsync().
          So rendering nothing for 'splash' is correct — the native splash
          is what the user sees during this phase. */}
      {screen === 'splash' && null}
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
          totalBytesFreed={totalBytesFreed}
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
          totalBytesFreed={totalBytesFreed}
          isPro={isPro}
          onOpenPaywall={() => showPaywall('settings')}
          seenCount={seenCount}
          onOpenHelp={() => setScreen('help')}
          onEraseAllData={handleEraseAllData}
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
          onPurchaseSuccess={handlePurchaseSuccess}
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
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <ThemeProvider>
            <AppContent />
          </ThemeProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
