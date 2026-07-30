// habitStore — Zustand store for habit tracking
// Requirements: 7.1, 7.2, 7.3

import { create } from 'zustand';
import type { Habit } from '../models';
import { loadHabits, saveHabits } from '../services/DatabaseService';

interface HabitState {
  habits: Habit[];
  isLoaded: boolean;

  loadFromDb: () => Promise<void>;
  addHabit: (habit: Habit) => Promise<void>;
  updateHabit: (habit: Habit) => Promise<void>;
  removeHabit: (id: string) => Promise<void>;
  markCompleted: (id: string, date: string) => Promise<void>;
}

export const useHabitStore = create<HabitState>((set, get) => ({
  habits: [],
  isLoaded: false,

  loadFromDb: async () => {
    const habits = await loadHabits();
    set({ habits, isLoaded: true });
  },

  addHabit: async (habit) => {
    const habits = [...get().habits, habit];
    await saveHabits(habits);
    set({ habits });
  },

  updateHabit: async (habit) => {
    const habits = get().habits.map((h) => (h.id === habit.id ? habit : h));
    await saveHabits(habits);
    set({ habits });
  },

  removeHabit: async (id) => {
    const habits = get().habits.filter((h) => h.id !== id);
    await saveHabits(habits);
    set({ habits });
  },

  markCompleted: async (id, date) => {
    const habits = get().habits.map((h) => {
      if (h.id !== id) return h;
      if (h.completedDates.includes(date)) return h;
      const completedDates = [...h.completedDates, date].sort();
      const streak = computeHabitStreak(completedDates);
      return { ...h, completedDates, streak };
    });
    await saveHabits(habits);
    set({ habits });
  },
}));

function computeHabitStreak(sortedDates: string[]): number {
  if (sortedDates.length === 0) return 0;
  let streak = 1;
  for (let i = sortedDates.length - 1; i > 0; i--) {
    const curr = new Date(sortedDates[i]!);
    const prev = new Date(sortedDates[i - 1]!);
    const diff = (curr.getTime() - prev.getTime()) / 86400000;
    if (diff === 1) streak++;
    else break;
  }
  return streak;
}
