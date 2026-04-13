import * as MediaLibrary from 'expo-media-library';

export type Photo = MediaLibrary.Asset;

export type PhotoAction = 'delete' | 'keep' | 'fave';

export type SwipeDirection = 'left' | 'right' | 'up' | null;

export interface PhotoDecision {
  id: string;
  uri: string;
  action: PhotoAction;
  timestamp: number;
}

export type Screen = 
  | 'splash'
  | 'onboarding'
  | 'permissions'
  | 'home'
  | 'swipe'
  | 'albums'
  | 'favourites'
  | 'trash'
  | 'settings'
  | 'paywall'
  | 'stats';

export interface AppState {
  // Theme
  darkMode: boolean;
  toggleDarkMode: () => void;
  
  // Onboarding
  onboardingComplete: boolean;
  setOnboardingComplete: (value: boolean) => void;
  
  // Photos
  photos: Photo[];
  currentIndex: number;
  setPhotos: (photos: Photo[]) => void;
  nextPhoto: () => void;
  
  // Swipes
  swipesLeft: number;
  decrementSwipe: () => void;
  resetSwipes: () => void;
  
  // Decisions
  deletedPhotos: PhotoDecision[];
  favedPhotos: PhotoDecision[];
  keptPhotos: PhotoDecision[];
  addDecision: (photo: Photo, action: PhotoAction) => void;
  undoLastDecision: () => PhotoDecision | null;
  
  // Stats
  totalDeleted: number;
  totalKept: number;
  totalFaved: number;
  
  // Pro
  isPro: boolean;
  setIsPro: (value: boolean) => void;
}

export interface ToastConfig {
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
  action?: {
    label: string;
    onPress: () => void;
  };
  duration?: number;
}
