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
            />
          )}
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}


// import React, { useState, useEffect, useCallback } from 'react';
// import { StatusBar } from 'expo-status-bar';
// import { GestureHandlerRootView } from 'react-native-gesture-handler';
// import { SafeAreaProvider } from 'react-native-safe-area-context';
// import * as MediaLibrary from 'expo-media-library';

// import { AppProvider, useApp, useTheme } from './context/AppContext';
// import { SplashScreen } from './screens/SplashScreen';
// import { OnboardingScreen } from './screens/OnboardingScreen';
// import { HomeScreen } from './screens/HomeScreen';
// import { SwipeScreen } from './screens/SwipeScreen';
// import { usePhotos } from './hooks/usePhotos';

// type Screen = 'splash' | 'onboarding' | 'home' | 'swipe' | 'limitReached' | 'allDone';

// function AppContent() {
//   const [currentScreen, setCurrentScreen] = useState<Screen>('splash');
//   const { state, setPhotos, setHasPermission, setLoading } = useApp();
//   const t = useTheme();
//   const { photos, loadPhotos, requestPermission, permissionStatus } = usePhotos();
  
//   // Update app state when photos load
//   useEffect(() => {
//     if (photos.length > 0) {
//       setPhotos(photos);
//       setLoading(false);
//     }
//   }, [photos]);
  
//   const handleSplashComplete = useCallback(() => {
//     if (state.onboardingComplete && permissionStatus === 'granted') {
//       loadPhotos();
//       setCurrentScreen('home');
//     } else {
//       setCurrentScreen('onboarding');
//     }
//   }, [state.onboardingComplete, permissionStatus, loadPhotos]);
  
//   const handleRequestPermission = useCallback(async () => {
//     const granted = await requestPermission();
//     setHasPermission(granted);
    
//     if (granted) {
//       await loadPhotos();
//       setCurrentScreen('home');
//     } else {
//       // Stay on onboarding or show error
//       setCurrentScreen('home');
//     }
//   }, [requestPermission, loadPhotos, setHasPermission]);
  
//   const handleStartSwipe = useCallback(() => {
//     setCurrentScreen('swipe');
//   }, []);
  
//   const handleBackToHome = useCallback(() => {
//     setCurrentScreen('home');
//   }, []);
  
//   const handleLimitReached = useCallback(() => {
//     // For MVP, just go back to home
//     // TODO: Show paywall
//     setCurrentScreen('home');
//   }, []);
  
//   const handleAllDone = useCallback(() => {
//     // For MVP, just go back to home
//     // TODO: Show celebration screen
//     setCurrentScreen('home');
//   }, []);
  
//   const renderScreen = () => {
//     switch (currentScreen) {
//       case 'splash':
//         return <SplashScreen onComplete={handleSplashComplete} />;
        
//       case 'onboarding':
//         return (
//           <OnboardingScreen
//             onComplete={() => setCurrentScreen('home')}
//             onRequestPermission={handleRequestPermission}
//           />
//         );
        
//       case 'home':
//         return (
//           <HomeScreen
//             onStartSwipe={handleStartSwipe}
//             onOpenSearch={() => {/* TODO */}}
//             onOpenStats={() => {/* TODO */}}
//           />
//         );
        
//       case 'swipe':
//         return (
//           <SwipeScreen
//             onBack={handleBackToHome}
//             onLimitReached={handleLimitReached}
//             onAllDone={handleAllDone}
//           />
//         );
        
//       default:
//         return <HomeScreen onStartSwipe={handleStartSwipe} onOpenSearch={() => {}} onOpenStats={() => {}} />;
//     }
//   };
  
//   return (
//     <>
//       <StatusBar style={state.darkMode ? 'light' : 'dark'} />
//       {renderScreen()}
//     </>
//   );
// }

// export default function App() {
//   return (
//     <GestureHandlerRootView style={{ flex: 1 }}>
//       <SafeAreaProvider>
//         <AppProvider>
//           <AppContent />
//         </AppProvider>
//       </SafeAreaProvider>
//     </GestureHandlerRootView>
//   );
// }
