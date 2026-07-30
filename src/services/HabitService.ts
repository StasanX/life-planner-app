// HabitService — business logic for habit tracking
// Requirements: 8.1, 8.2, 8.3, 8.4

import { loadHabits, saveHabits } from './DatabaseService';
import type { Habit } from '../models';

/** Creates and persists a new habit. Requirements: 8.1 */
export async function createHabit(habit: Habit): Promise<void> {
  const habits = await loadHabits();
  habits.push(habit);
  await saveHabits(habits);
}

/** Updates an existing habit. Requirements: 8.3 */
export async function updateHabit(habit: Habit): Promise<void> {
  const habits = await loadHabits();
  const idx = habits.findIndex((h) => h.id === habit.id);
  if (idx === -1) return;
  habits[idx] = habit;
  await saveHabits(habits);
}

/** Deletes a habit by id. */
export async function deleteHabit(id: string): Promise<void> {
  const habits = await loadHabits();
  await saveHabits(habits.filter((h) => h.id !== id));
}

/** Marks a habit as completed for a given date. Requirements: 8.3 */
export async function markHabitCompleted(id: string, date: string): Promise<Habit | null> {
  const habits = await loadHabits();
  const idx = habits.findIndex((h) => h.id === id);
  if (idx === -1) return null;
  const habit = habits[idx]!;
  if (habit.completedDates.includes(date)) return habit;
  const completedDates = [...habit.completedDates, date].sort();
  const streak = computeHabitStreak(completedDates);
  const updated: Habit = { ...habit, completedDates, streak };
  habits[idx] = updated;
  await saveHabits(habits);
  return updated;
}

/** Returns all habits. Requirements: 8.2 */
export async function getHabits(): Promise<Habit[]> {
  return loadHabits();
}

/**
 * Computes the current streak from a sorted list of completed dates.
 * Requirements: 8.3
 */
export function computeHabitStreak(sortedDates: string[]): number {
  if (sortedDates.length === 0) return 0;
  let streak = 1;
  for (let i = sortedDates.length - 1; i > 0; i--) {
    const curr = new Date(sortedDates[i]!);
    const prev = new Date(sortedDates[i - 1]!);
    const diff = (curr.getTime() - prev.getTime()) / 86_400_000;
    if (diff === 1) streak++;
    else break;
  }
  return streak;
}

/**
 * Returns completion stats for a habit over the last N days.
 * Requirements: 8.4
 */
export function getWeeklyStats(habit: Habit): { date: string; completed: boolean }[] {
  const today = new Date();
  const result: { date: string; completed: boolean }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    result.push({ date: dateStr, completed: habit.completedDates.includes(dateStr) });
  }
  return result;
}
