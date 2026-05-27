import React, { createContext, useContext } from 'react';

// Pikpik is light-mode only. The provider still exists so screens can keep
// using useTheme() without rewiring, but isDark is hard-coded false and
// setMode is a no-op. If we ever bring back dark mode, restore the original
// AsyncStorage-backed implementation.
type ThemeMode = 'light';

interface ThemeContextType {
  mode: ThemeMode;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
}

const VALUE: ThemeContextType = {
  mode: 'light',
  isDark: false,
  setMode: () => {},
};

const ThemeContext = createContext<ThemeContextType>(VALUE);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return <ThemeContext.Provider value={VALUE}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
