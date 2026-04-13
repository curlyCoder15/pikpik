import React, { createContext, useContext, useReducer, useCallback, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CONFIG } from '../constants/config';
import { Photo, PhotoAction, PhotoDecision } from '../types';

// ─── STATE ────────────────────────────────────────────────────────────────────

interface AppState {
  // Theme
  darkMode: boolean;
  
  // Onboarding
  onboardingComplete: boolean;
  hasPermission: boolean;
  
  // Photos
  photos: Photo[];
  currentIndex: number;
  isLoading: boolean;
  
  // Swipes
  swipesLeft: number;
  lastSwipeDate: string | null;
  
  // Decisions
  deletedPhotos: PhotoDecision[];
  favedPhotos: PhotoDecision[];
  keptPhotos: PhotoDecision[];
  
  // Pro
  isPro: boolean;
}

const initialState: AppState = {
  darkMode: false,
  onboardingComplete: false,
  hasPermission: false,
  photos: [],
  currentIndex: 0,
  isLoading: true,
  swipesLeft: CONFIG.FREE_DAILY_SWIPES,
  lastSwipeDate: null,
  deletedPhotos: [],
  favedPhotos: [],
  keptPhotos: [],
  isPro: false,
};

// ─── ACTIONS ──────────────────────────────────────────────────────────────────

type Action =
  | { type: 'SET_DARK_MODE'; payload: boolean }
  | { type: 'TOGGLE_DARK_MODE' }
  | { type: 'SET_ONBOARDING_COMPLETE'; payload: boolean }
  | { type: 'SET_HAS_PERMISSION'; payload: boolean }
  | { type: 'SET_PHOTOS'; payload: Photo[] }
  | { type: 'APPEND_PHOTOS'; payload: Photo[] }
  | { type: 'NEXT_PHOTO' }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'DECREMENT_SWIPE' }
  | { type: 'RESET_SWIPES' }
  | { type: 'ADD_DECISION'; payload: { photo: Photo; action: PhotoAction } }
  | { type: 'UNDO_LAST_DECISION' }
  | { type: 'SET_IS_PRO'; payload: boolean }
  | { type: 'HYDRATE'; payload: Partial<AppState> };

// ─── REDUCER ──────────────────────────────────────────────────────────────────

function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_DARK_MODE':
      return { ...state, darkMode: action.payload };
      
    case 'TOGGLE_DARK_MODE':
      return { ...state, darkMode: !state.darkMode };
      
    case 'SET_ONBOARDING_COMPLETE':
      return { ...state, onboardingComplete: action.payload };
      
    case 'SET_HAS_PERMISSION':
      return { ...state, hasPermission: action.payload };
      
    case 'SET_PHOTOS':
      return { ...state, photos: action.payload, currentIndex: 0 };
      
    case 'APPEND_PHOTOS':
      return { ...state, photos: [...state.photos, ...action.payload] };
      
    case 'NEXT_PHOTO':
      return { ...state, currentIndex: state.currentIndex + 1 };
      
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
      
    case 'DECREMENT_SWIPE': {
      const today = new Date().toDateString();
      return {
        ...state,
        swipesLeft: Math.max(0, state.swipesLeft - 1),
        lastSwipeDate: today,
      };
    }
    
    case 'RESET_SWIPES':
      return { ...state, swipesLeft: CONFIG.FREE_DAILY_SWIPES };
      
    case 'ADD_DECISION': {
      const { photo, action: photoAction } = action.payload;
      const decision: PhotoDecision = {
        id: photo.id,
        uri: photo.uri,
        action: photoAction,
        timestamp: Date.now(),
      };
      
      switch (photoAction) {
        case 'delete':
          return { ...state, deletedPhotos: [decision, ...state.deletedPhotos] };
        case 'fave':
          return { ...state, favedPhotos: [decision, ...state.favedPhotos] };
        case 'keep':
          return { ...state, keptPhotos: [decision, ...state.keptPhotos] };
        default:
          return state;
      }
    }
    
    case 'UNDO_LAST_DECISION': {
      // Find the most recent decision across all arrays
      const allDecisions = [
        ...state.deletedPhotos,
        ...state.favedPhotos,
        ...state.keptPhotos,
      ].sort((a, b) => b.timestamp - a.timestamp);
      
      if (allDecisions.length === 0) return state;
      
      const lastDecision = allDecisions[0];
      
      return {
        ...state,
        currentIndex: Math.max(0, state.currentIndex - 1),
        swipesLeft: Math.min(CONFIG.FREE_DAILY_SWIPES, state.swipesLeft + 1),
        deletedPhotos: state.deletedPhotos.filter(d => d.id !== lastDecision.id),
        favedPhotos: state.favedPhotos.filter(d => d.id !== lastDecision.id),
        keptPhotos: state.keptPhotos.filter(d => d.id !== lastDecision.id),
      };
    }
    
    case 'SET_IS_PRO':
      return { ...state, isPro: action.payload };
      
    case 'HYDRATE':
      return { ...state, ...action.payload };
      
    default:
      return state;
  }
}

// ─── CONTEXT ──────────────────────────────────────────────────────────────────

interface AppContextValue {
  state: AppState;
  
  // Theme
  toggleDarkMode: () => void;
  
  // Onboarding
  completeOnboarding: () => void;
  setHasPermission: (value: boolean) => void;
  
  // Photos
  setPhotos: (photos: Photo[]) => void;
  appendPhotos: (photos: Photo[]) => void;
  nextPhoto: () => void;
  setLoading: (value: boolean) => void;
  
  // Swipes
  decrementSwipe: () => void;
  checkAndResetSwipes: () => void;
  
  // Decisions
  addDecision: (photo: Photo, action: PhotoAction) => void;
  undoLastDecision: () => void;
  
  // Pro
  setIsPro: (value: boolean) => void;
  
  // Computed
  currentPhoto: Photo | null;
  hasMorePhotos: boolean;
  canSwipe: boolean;
  totalProcessed: number;
}

const AppContext = createContext<AppContextValue | null>(null);

// ─── PROVIDER ─────────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  
  // Hydrate from storage on mount
  useEffect(() => {
    async function hydrate() {
      try {
        const [
          darkMode,
          onboardingComplete,
          swipesLeft,
          lastSwipeDate,
          deletedPhotos,
          favedPhotos,
          keptPhotos,
        ] = await Promise.all([
          AsyncStorage.getItem(CONFIG.STORAGE_KEYS.THEME),
          AsyncStorage.getItem(CONFIG.STORAGE_KEYS.ONBOARDING_COMPLETE),
          AsyncStorage.getItem(CONFIG.STORAGE_KEYS.DAILY_SWIPES),
          AsyncStorage.getItem(CONFIG.STORAGE_KEYS.LAST_SWIPE_DATE),
          AsyncStorage.getItem(CONFIG.STORAGE_KEYS.DELETED_PHOTOS),
          AsyncStorage.getItem(CONFIG.STORAGE_KEYS.FAVED_PHOTOS),
          AsyncStorage.getItem(CONFIG.STORAGE_KEYS.KEPT_PHOTOS),
        ]);
        
        dispatch({
          type: 'HYDRATE',
          payload: {
            darkMode: darkMode === 'true',
            onboardingComplete: onboardingComplete === 'true',
            swipesLeft: swipesLeft ? parseInt(swipesLeft, 10) : CONFIG.FREE_DAILY_SWIPES,
            lastSwipeDate,
            deletedPhotos: deletedPhotos ? JSON.parse(deletedPhotos) : [],
            favedPhotos: favedPhotos ? JSON.parse(favedPhotos) : [],
            keptPhotos: keptPhotos ? JSON.parse(keptPhotos) : [],
            isLoading: false,
          },
        });
      } catch (e) {
        console.error('Failed to hydrate state:', e);
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    }
    
    hydrate();
  }, []);
  
  // Persist changes
  useEffect(() => {
    AsyncStorage.setItem(CONFIG.STORAGE_KEYS.THEME, String(state.darkMode));
  }, [state.darkMode]);
  
  useEffect(() => {
    AsyncStorage.setItem(CONFIG.STORAGE_KEYS.ONBOARDING_COMPLETE, String(state.onboardingComplete));
  }, [state.onboardingComplete]);
  
  useEffect(() => {
    AsyncStorage.setItem(CONFIG.STORAGE_KEYS.DAILY_SWIPES, String(state.swipesLeft));
    if (state.lastSwipeDate) {
      AsyncStorage.setItem(CONFIG.STORAGE_KEYS.LAST_SWIPE_DATE, state.lastSwipeDate);
    }
  }, [state.swipesLeft, state.lastSwipeDate]);
  
  useEffect(() => {
    AsyncStorage.setItem(CONFIG.STORAGE_KEYS.DELETED_PHOTOS, JSON.stringify(state.deletedPhotos));
  }, [state.deletedPhotos]);
  
  useEffect(() => {
    AsyncStorage.setItem(CONFIG.STORAGE_KEYS.FAVED_PHOTOS, JSON.stringify(state.favedPhotos));
  }, [state.favedPhotos]);
  
  useEffect(() => {
    AsyncStorage.setItem(CONFIG.STORAGE_KEYS.KEPT_PHOTOS, JSON.stringify(state.keptPhotos));
  }, [state.keptPhotos]);
  
  // ─── ACTIONS ────────────────────────────────────────────────────────────────
  
  const toggleDarkMode = useCallback(() => {
    dispatch({ type: 'TOGGLE_DARK_MODE' });
  }, []);
  
  const completeOnboarding = useCallback(() => {
    dispatch({ type: 'SET_ONBOARDING_COMPLETE', payload: true });
  }, []);
  
  const setHasPermission = useCallback((value: boolean) => {
    dispatch({ type: 'SET_HAS_PERMISSION', payload: value });
  }, []);
  
  const setPhotos = useCallback((photos: Photo[]) => {
    dispatch({ type: 'SET_PHOTOS', payload: photos });
  }, []);
  
  const appendPhotos = useCallback((photos: Photo[]) => {
    dispatch({ type: 'APPEND_PHOTOS', payload: photos });
  }, []);
  
  const nextPhoto = useCallback(() => {
    dispatch({ type: 'NEXT_PHOTO' });
  }, []);
  
  const setLoading = useCallback((value: boolean) => {
    dispatch({ type: 'SET_LOADING', payload: value });
  }, []);
  
  const decrementSwipe = useCallback(() => {
    if (state.isPro || state.swipesLeft > 0) {
      dispatch({ type: 'DECREMENT_SWIPE' });
    }
  }, [state.isPro, state.swipesLeft]);
  
  const checkAndResetSwipes = useCallback(() => {
    const today = new Date().toDateString();
    if (state.lastSwipeDate !== today) {
      dispatch({ type: 'RESET_SWIPES' });
    }
  }, [state.lastSwipeDate]);
  
  const addDecision = useCallback((photo: Photo, action: PhotoAction) => {
    dispatch({ type: 'ADD_DECISION', payload: { photo, action } });
    dispatch({ type: 'NEXT_PHOTO' });
    if (!state.isPro) {
      dispatch({ type: 'DECREMENT_SWIPE' });
    }
  }, [state.isPro]);
  
  const undoLastDecision = useCallback(() => {
    dispatch({ type: 'UNDO_LAST_DECISION' });
  }, []);
  
  const setIsPro = useCallback((value: boolean) => {
    dispatch({ type: 'SET_IS_PRO', payload: value });
  }, []);
  
  // ─── COMPUTED ───────────────────────────────────────────────────────────────
  
  const currentPhoto = state.photos[state.currentIndex] || null;
  const hasMorePhotos = state.currentIndex < state.photos.length;
  const canSwipe = state.isPro || state.swipesLeft > 0;
  const totalProcessed = state.deletedPhotos.length + state.favedPhotos.length + state.keptPhotos.length;
  
  // ─── VALUE ──────────────────────────────────────────────────────────────────
  
  const value: AppContextValue = {
    state,
    toggleDarkMode,
    completeOnboarding,
    setHasPermission,
    setPhotos,
    appendPhotos,
    nextPhoto,
    setLoading,
    decrementSwipe,
    checkAndResetSwipes,
    addDecision,
    undoLastDecision,
    setIsPro,
    currentPhoto,
    hasMorePhotos,
    canSwipe,
    totalProcessed,
  };
  
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// ─── HOOK ─────────────────────────────────────────────────────────────────────

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}

// ─── THEME HOOK ───────────────────────────────────────────────────────────────

import { colors, ThemeColors } from '../constants/tokens';

export function useTheme(): ThemeColors {
  const { state } = useApp();
  return state.darkMode ? colors.dark : colors.light;
}
