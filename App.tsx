import React, { useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { CONFIG } from './constants/config';
import { AppProvider } from './context/AppContext';
import { SplashScreen } from './screens/SplashScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { SwipeScreen } from './screens/SwipeScreen';

type Screen = 'splash' | 'onboarding' | 'home' | 'swipe';

export default function App() {
  const [screen, setScreen] = useState<Screen>('splash');
  const [swipesLeft, setSwipesLeft] = useState(CONFIG.FREE_DAILY_SWIPES);
  const [hapticsEnabled, setHapticsEnabled] = useState(false);

  const handleSwipe = () => {
    setSwipesLeft(prev => Math.max(0, prev - 1));
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <StatusBar style="dark" />
          {screen === 'splash' && (
            <SplashScreen onComplete={() => setScreen('onboarding')} />
          )}
          {screen === 'onboarding' && (
            <OnboardingScreen 
              onComplete={() => setScreen('home')}
              onRequestPermission={() => setScreen('home')}
            />
          )}
          {screen === 'home' && (
            <HomeScreen 
              onStartSwipe={() => setScreen('swipe')}
              swipesLeft={swipesLeft}
            />
          )}
          {screen === 'swipe' && (
            <SwipeScreen 
              onBack={() => setScreen('home')}
              swipesLeft={swipesLeft}
              onSwipe={handleSwipe}
              hapticsEnabled={hapticsEnabled}
            />
          )}
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
