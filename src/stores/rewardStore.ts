// rewardStore — Zustand store for reward system
// Requirements: 7.1, 7.2, 7.3

import { create } from 'zustand';
import type { RewardTransaction } from '../models';
import {
  loadRewardTransactions,
  saveRewardTransactions,
} from '../services/DatabaseService';
import { computeBalance, computeStreak } from '../services/RewardService';

interface RewardState {
  transactions: RewardTransaction[];
  balance: number;
  streak: number;
  bestStreak: number;
  isLoaded: boolean;

  loadFromDb: () => Promise<void>;
  addTransaction: (tx: RewardTransaction) => Promise<void>;
}

export const useRewardStore = create<RewardState>((set, get) => ({
  transactions: [],
  balance: 0,
  streak: 0,
  bestStreak: 0,
  isLoaded: false,

  loadFromDb: async () => {
    const transactions = await loadRewardTransactions();
    const balance = computeBalance(transactions);
    const completedDays = transactions
      .filter((tx) => tx.type === 'daily_bonus')
      .map((tx) => tx.createdAt.slice(0, 10));
    const streak = computeStreak(completedDays);
    set({ transactions, balance, streak, bestStreak: streak, isLoaded: true });
  },

  addTransaction: async (tx) => {
    const transactions = [...get().transactions, tx];
    await saveRewardTransactions(transactions);
    const balance = computeBalance(transactions);
    const completedDays = transactions
      .filter((t) => t.type === 'daily_bonus')
      .map((t) => t.createdAt.slice(0, 10));
    const streak = computeStreak(completedDays);
    const bestStreak = Math.max(get().bestStreak, streak);
    set({ transactions, balance, streak, bestStreak });
  },
}));
