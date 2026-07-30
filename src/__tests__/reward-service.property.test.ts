/**
 * Feature: task-planner-app
 *
 * Property 1: Начисление награды при выполнении задачи
 * For any задачи с ненулевой наградой, при отметке задачи как выполненной
 * баланс наград должен увеличиться ровно на сумму награды задачи.
 * Validates: Requirements 5.2, 5.3
 *
 * Property 5: Серия монотонно растёт при ежедневном выполнении
 * For any последовательности дней, в которые пользователь выполнял все
 * обязательные задачи подряд, счётчик серии должен увеличиваться на 1
 * каждый день и сбрасываться до 0 при пропуске дня.
 * Validates: Requirements 5.5, 5.6
 */

import * as fc from 'fast-check';
import { computeBalance, computeStreak } from '../services/RewardLogic';
import type { RewardTransaction } from '../models';

// ─── Arbitraries ──────────────────────────────────────────────────────────────

const isoDateTime = fc
  .tuple(
    fc.integer({ min: 2020, max: 2030 }),
    fc.integer({ min: 1, max: 12 }),
    fc.integer({ min: 1, max: 28 }),
  )
  .map(([y, m, d]) =>
    `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T00:00:00.000Z`,
  );

const rewardTransactionArb: fc.Arbitrary<RewardTransaction> = fc.record({
  id: fc.uuid(),
  taskId: fc.uuid(),
  taskTitle: fc.string({ minLength: 1, maxLength: 100 }),
  amount: fc.integer({ min: 1, max: 10000 }),
  type: fc.constantFrom('task' as const, 'daily_bonus' as const, 'streak_bonus' as const),
  createdAt: isoDateTime,
});

// ─── Property 1 ───────────────────────────────────────────────────────────────

describe('Property 1: Начисление награды при выполнении задачи', () => {
  test('balance increases by exactly the task reward amount', () => {
    fc.assert(
      fc.property(
        fc.array(rewardTransactionArb, { maxLength: 20 }),
        fc.integer({ min: 1, max: 10000 }),
        (existingTxs, rewardAmount) => {
          const balanceBefore = computeBalance(existingTxs);
          const newTx: RewardTransaction = {
            id: 'new-tx',
            taskId: 'task-1',
            taskTitle: 'Test task',
            amount: rewardAmount,
            type: 'task',
            createdAt: '2025-01-01T00:00:00.000Z',
          };
          const balanceAfter = computeBalance([...existingTxs, newTx]);
          expect(balanceAfter).toBe(balanceBefore + rewardAmount);
        },
      ),
      { numRuns: 100 },
    );
  });

  test('balance is sum of all transaction amounts', () => {
    fc.assert(
      fc.property(
        fc.array(rewardTransactionArb, { minLength: 0, maxLength: 20 }),
        (txs) => {
          const expected = txs.reduce((sum, tx) => sum + tx.amount, 0);
          expect(computeBalance(txs)).toBe(expected);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ─── Property 5 ───────────────────────────────────────────────────────────────

describe('Property 5: Серия монотонно растёт при ежедневном выполнении', () => {
  /** Generates a sequence of N consecutive dates starting from a base date. */
  function consecutiveDates(base: string, count: number): string[] {
    const result: string[] = [];
    const start = new Date(base);
    for (let i = 0; i < count; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      result.push(d.toISOString().slice(0, 10));
    }
    return result;
  }

  test('streak equals number of consecutive days', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 30 }),
        (n) => {
          const days = consecutiveDates('2025-01-01', n);
          expect(computeStreak(days)).toBe(n);
        },
      ),
      { numRuns: 100 },
    );
  });

  test('streak resets when a day is skipped', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }),
        fc.integer({ min: 1, max: 10 }),
        (beforeGap, afterGap) => {
          // Build days with a gap of 2 days in the middle
          const firstBlock = consecutiveDates('2025-01-01', beforeGap);
          const lastDayOfFirst = firstBlock[firstBlock.length - 1]!;
          const gapStart = new Date(lastDayOfFirst);
          gapStart.setDate(gapStart.getDate() + 2); // skip one day
          const secondBlock = consecutiveDates(gapStart.toISOString().slice(0, 10), afterGap);
          const allDays = [...firstBlock, ...secondBlock];
          // Streak should equal only the second block length
          expect(computeStreak(allDays)).toBe(afterGap);
        },
      ),
      { numRuns: 100 },
    );
  });

  test('streak grows by 1 each consecutive day', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20 }),
        (n) => {
          const days = consecutiveDates('2025-03-01', n);
          // Each prefix of consecutive days should have streak equal to its length
          for (let i = 1; i <= n; i++) {
            expect(computeStreak(days.slice(0, i))).toBe(i);
          }
        },
      ),
      { numRuns: 50 },
    );
  });
});
