// budgetStore — Zustand store for budget management
// Requirements: 7.1, 7.2, 7.3

import { create } from 'zustand';
import type { BudgetEntry, Need } from '../models';
import {
  loadBudgetEntries,
  saveBudgetEntries,
  loadNeeds,
  saveNeeds,
} from '../services/DatabaseService';
import { totalAdded, totalAllocated, validateAllocation, BudgetError } from '../services/BudgetService';

interface BudgetState {
  entries: BudgetEntry[];
  needs: Need[];
  isLoaded: boolean;

  loadFromDb: () => Promise<void>;
  addFunds: (entry: BudgetEntry) => Promise<void>;
  editFunds: (entryId: string, newAmount: number) => Promise<void>;
  createNeed: (need: Need) => Promise<void>;
  allocateToNeed: (needId: string, amount: number) => Promise<void>;
  spendFromNeed: (needId: string, amount: number) => Promise<void>;
  removeNeed: (id: string) => Promise<void>;
}

export const useBudgetStore = create<BudgetState>((set, get) => ({
  entries: [],
  needs: [],
  isLoaded: false,

  loadFromDb: async () => {
    const [entries, needs] = await Promise.all([loadBudgetEntries(), loadNeeds()]);
    set({ entries, needs, isLoaded: true });
  },

  addFunds: async (entry) => {
    const entries = [...get().entries, entry];
    await saveBudgetEntries(entries);
    set({ entries });
  },

  editFunds: async (entryId, newAmount) => {
    const entries = get().entries.map((e) =>
      e.id === entryId ? { ...e, amount: newAmount } : e,
    );
    await saveBudgetEntries(entries);
    set({ entries });
  },

  createNeed: async (need) => {
    const needs = [...get().needs, need];
    await saveNeeds(needs);
    set({ needs });
  },

  allocateToNeed: async (needId, amount) => {
    const { entries, needs } = get();
    validateAllocation(amount, entries, needs);
    const updated = needs.map((n) =>
      n.id === needId ? { ...n, allocated: n.allocated + amount } : n,
    );
    await saveNeeds(updated);
    set({ needs: updated });
  },

  spendFromNeed: async (needId, amount) => {
    const needs = get().needs.map((n) =>
      n.id === needId ? { ...n, spent: n.spent + amount } : n,
    );
    await saveNeeds(needs);
    set({ needs });
  },

  removeNeed: async (id) => {
    const needs = get().needs.filter((n) => n.id !== id);
    await saveNeeds(needs);
    set({ needs });
  },
}));
