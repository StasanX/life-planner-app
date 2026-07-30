import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { useSettingsStore } from '../stores/settingsStore';

interface ThemeColors {
  background: string;
  card: string;
  text: string;
  subtext: string;
  border: string;
  accent: string;
}

interface ThemeContextValue {
  colors: ThemeColors;
  isDark: boolean;
}

const light: Omit<ThemeColors, 'accent'> = {
  background: '#f5f5f5',
  card: '#ffffff',
  text: '#1a1a1a',
  subtext: '#888888',
  border: '#e0e0e0',
};

const dark: Omit<ThemeColors, 'accent'> = {
  background: '#121212',
  card: '#1e1e1e',
  text: '#ffffff',
  subtext: '#aaaaaa',
  border: '#333333',
};

const ThemeContext = createContext<ThemeContextValue>({
  colors: { ...light, accent: '#6200EE' },
  isDark: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const { settings } = useSettingsStore();

  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' && systemScheme === 'dark');

  const base = isDark ? dark : light;
  const colors: ThemeColors = { ...base, accent: settings.accentColor };

  return (
    <ThemeContext.Provider value={{ colors, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
