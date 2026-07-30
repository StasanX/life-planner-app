// taskStore — Zustand store for tasks
// Requirements: 7.1, 7.2, 7.3

import { create } from 'zustand';
import type { Task, FreeTimeSlot } from '../models';
import {
  loadTasks,
  saveTasks,
  upsertTask,
  deleteTask as dbDeleteTask,
  loadFreeTimeSlots,
  saveFreeTimeSlots,
} from '../services/DatabaseService';

interface TaskState {
  tasks: Task[];
  freeTimeSlots: FreeTimeSlot[];
  isLoaded: boolean;

  loadFromDb: () => Promise<void>;
  addTask: (task: Task) => Promise<void>;
  updateTask: (task: Task) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  addFreeTimeSlot: (slot: FreeTimeSlot) => Promise<void>;
  removeFreeTimeSlot: (id: string) => Promise<void>;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  freeTimeSlots: [],
  isLoaded: false,

  loadFromDb: async () => {
    const [tasks, freeTimeSlots] = await Promise.all([loadTasks(), loadFreeTimeSlots()]);
    set({ tasks, freeTimeSlots, isLoaded: true });
  },

  addTask: async (task) => {
    await upsertTask(task);
    set((s) => ({ tasks: [...s.tasks, task] }));
  },

  updateTask: async (task) => {
    await upsertTask(task);
    set((s) => ({ tasks: s.tasks.map((t) => (t.id === task.id ? task : t)) }));
  },

  removeTask: async (id) => {
    await dbDeleteTask(id);
    set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
  },

  addFreeTimeSlot: async (slot) => {
    const slots = [...get().freeTimeSlots, slot];
    await saveFreeTimeSlots(slots);
    set({ freeTimeSlots: slots });
  },

  removeFreeTimeSlot: async (id) => {
    const slots = get().freeTimeSlots.filter((s) => s.id !== id);
    await saveFreeTimeSlots(slots);
    set({ freeTimeSlots: slots });
  },
}));
