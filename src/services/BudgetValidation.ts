// BudgetValidation — pure budget logic (no DB dependencies)
// Requirements: 4.3, 4.4

import type { BudgetEntry, Need } from '../models';

export class BudgetError extends Error {}

/** Returns total funds added across all entries. */
export function totalAdded(entries: BudgetEntry[]): number {
  return entries.reduce((sum, e) => sum + e.amount, 0);
}

/** Returns total funds allocated across all needs. */
export function totalAllocated(needs: Need[]): number {
  return needs.reduce((sum, n) => sum + n.allocated, 0);
}

/** Returns available (unallocated) balance. */
export function availableBalance(entries: BudgetEntry[], needs: Need[]): number {
  return totalAdded(entries) - totalAllocated(needs);
}

/**
 * Validates that allocating `amount` is possible given current state.
 * Throws BudgetError if not enough available balance.
 */
export function validateAllocation(
  amount: number,
  entries: BudgetEntry[],
  needs: Need[],
): void {
  if (amount <= 0) {
    throw new BudgetError('Сумма должна быть больше нуля');
  }
  const available = availableBalance(entries, needs);
  if (amount > available) {
    throw new BudgetError(
      `Недостаточно средств. Доступно: ${available.toFixed(2)} руб.`,
    );
  }
}
