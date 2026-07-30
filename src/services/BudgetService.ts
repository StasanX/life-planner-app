// BudgetService — business logic for budget management
// Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6

import {
  loadBudgetEntries,
  saveBudgetEntries,
  loadNeeds,
  saveNeeds,
} from './DatabaseService';
import type { BudgetEntry, Need } from '../models';
export {
  BudgetError,
  totalAdded,
  totalAllocated,
  availableBalance,
  validateAllocation,
} from './BudgetValidation';
import { validateAllocation, availableBalance, totalAdded, totalAllocated } from './BudgetValidation';

// ─── DB-backed operations ─────────────────────────────────────────────────────

/** Adds funds to the budget. Requirements: 4.1 */
export async function addFunds(entry: BudgetEntry): Promise<void> {
  const entries = await loadBudgetEntries();
  entries.push(entry);
  await saveBudgetEntries(entries);
}

/** Creates a new need (spending category). Requirements: 4.2 */
export async function createNeed(need: Need): Promise<void> {
  const needs = await loadNeeds();
  needs.push(need);
  await saveNeeds(needs);
}

/** Allocates funds to a need. Requirements: 4.3, 4.4 */
export async function allocateToNeed(needId: string, amount: number): Promise<void> {
  const [entries, needs] = await Promise.all([loadBudgetEntries(), loadNeeds()]);
  validateAllocation(amount, entries, needs);
  const idx = needs.findIndex((n) => n.id === needId);
  if (idx === -1) throw new BudgetError('Нужда не найдена');
  needs[idx] = { ...needs[idx]!, allocated: needs[idx]!.allocated + amount };
  await saveNeeds(needs);
}

/** Returns current balance summary. Requirements: 4.5 */
export async function getBalance(): Promise<{
  total: number;
  allocated: number;
  available: number;
}> {
  const [entries, needs] = await Promise.all([loadBudgetEntries(), loadNeeds()]);
  const total = totalAdded(entries);
  const allocated = totalAllocated(needs);
  return { total, allocated, available: total - allocated };
}

/** Returns full history of budget entries. Requirements: 4.6 */
export async function getHistory(): Promise<BudgetEntry[]> {
  return loadBudgetEntries();
}
