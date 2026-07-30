// alarmStore — Zustand store for alarms
// Requirements: 6.4, 6.5, 6.6

import { create } from 'zustand';
import type { Alarm } from '../models';
import { loadAlarms, saveAlarms } from '../services/DatabaseService';

interface AlarmState {
  alarms: Alarm[];
  isLoaded: boolean;

  loadFromDb: () => Promise<void>;
  addAlarm: (alarm: Alarm) => Promise<void>;
  updateAlarm: (alarm: Alarm) => Promise<void>;
  removeAlarm: (id: string) => Promise<void>;
}

export const useAlarmStore = create<AlarmState>((set, get) => ({
  alarms: [],
  isLoaded: false,

  loadFromDb: async () => {
    const alarms = await loadAlarms();
    set({ alarms, isLoaded: true });
  },

  addAlarm: async (alarm) => {
    const alarms = [...get().alarms, alarm];
    await saveAlarms(alarms);
    set({ alarms });
  },

  updateAlarm: async (alarm) => {
    const alarms = get().alarms.map((a) => (a.id === alarm.id ? alarm : a));
    await saveAlarms(alarms);
    set({ alarms });
  },

  removeAlarm: async (id) => {
    const alarms = get().alarms.filter((a: Alarm) => a.id !== id);
    await saveAlarms(alarms);
    set({ alarms });
  },
}));
