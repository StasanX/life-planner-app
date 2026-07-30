// settingsStore — Zustand store for app settings
// Requirements: 7.1, 7.2, 7.3

import { create } from 'zustand';
import type { AppSettings } from '../models';
import { loadSettings, saveSettings } from '../services/DatabaseService';

interface SettingsState {
  settings: AppSettings;
  isLoaded: boolean;

  loadFromDb: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  accentColor: '#6200EE',
  language: 'ru',
  defaultRequiredReward: 100,
  defaultOptionalReward: 50,
  notificationsEnabled: true,
  vibrationEnabled: true,
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  isLoaded: false,

  loadFromDb: async () => {
    const settings = await loadSettings();
    set({ settings, isLoaded: true });
  },

  updateSettings: async (patch) => {
    const settings = { ...get().settings, ...patch };
    await saveSettings(settings);
    set({ settings });
  },
}));
