// RewardService — business logic for reward system
// Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6

import { loadRewardTransactions, saveRewardTransactions } from './DatabaseService';
import type { RewardTransaction } from '../models';
export { computeBalance, computeStreak } from './RewardLogic';
import { computeBalance, computeStreak } from './RewardLogic';

// ─── DB-backed operations ─────────────────────────────────────────────────────

/** Adds a reward transaction. Requirements: 5.2, 5.3 */
export async function addReward(tx: RewardTransaction): Promise<void> {
  const txs = await loadRewardTransactions();
  txs.push(tx);
  await saveRewardTransactions(txs);
}

/** Returns current reward balance. Requirements: 5.4 */
export async function getBalance(): Promise<number> {
  const txs = await loadRewardTransactions();
  return computeBalance(txs);
}

/** Returns full transaction history. Requirements: 5.4 */
export async function getHistory(): Promise<RewardTransaction[]> {
  return loadRewardTransactions();
}

/**
 * Awards a daily bonus and updates streak.
 * Returns the new streak count.
 * Requirements: 5.5, 5.6
 */
export async function getDailyBonus(
  date: string,
  bonusAmount: number,
  taskId: string,
): Promise<number> {
  const txs = await loadRewardTransactions();
  const completedDays = txs
    .filter((tx) => tx.type === 'daily_bonus')
    .map((tx) => tx.createdAt.slice(0, 10));
  completedDays.push(date);
  const streak = computeStreak(completedDays);
  const bonusTx: RewardTransaction = {
    id: `bonus-${date}`,
    taskId,
    taskTitle: 'Ежедневный бонус',
    amount: bonusAmount,
    type: 'daily_bonus',
    createdAt: `${date}T00:00:00.000Z`,
  };
  txs.push(bonusTx);
  await saveRewardTransactions(txs);
  return streak;
}

/**
 * Computes streak from persisted daily bonus records.
 * Requirements: 5.5, 5.6
 */
export async function updateStreak(): Promise<number> {
  const txs = await loadRewardTransactions();
  const completedDays = txs
    .filter((tx) => tx.type === 'daily_bonus')
    .map((tx) => tx.createdAt.slice(0, 10));
  return computeStreak(completedDays);
}
