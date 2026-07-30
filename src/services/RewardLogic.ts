// RewardLogic — pure reward computation (no DB dependencies)
// Requirements: 5.2, 5.3, 5.5, 5.6

import type { RewardTransaction } from '../models';

/** Computes total reward balance from a list of transactions. */
export function computeBalance(transactions: RewardTransaction[]): number {
  return transactions.reduce((sum, tx) => sum + tx.amount, 0);
}

/**
 * Computes the current streak given a sorted list of dates (YYYY-MM-DD)
 * on which all required tasks were completed.
 * Streak = number of consecutive days ending on the most recent date.
 */
export function computeStreak(completedDays: string[]): number {
  if (completedDays.length === 0) return 0;
  const sorted = [...completedDays].sort();
  let streak = 1;
  for (let i = sorted.length - 1; i > 0; i--) {
    const curr = new Date(sorted[i]!);
    const prev = new Date(sorted[i - 1]!);
    const diffDays = Math.round(
      (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}
