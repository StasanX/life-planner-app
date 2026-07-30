/**
 * Feature: task-planner-app, Property 2: Баланс бюджета не уходит в минус
 *
 * For any последовательности операций распределения средств, сумма всех
 * выделенных средств по нуждам никогда не должна превышать общий добавленный баланс.
 *
 * Validates: Requirements 4.3, 4.4
 */

import * as fc from 'fast-check';
import {
  totalAdded,
  totalAllocated,
  availableBalance,
  validateAllocation,
  BudgetError,
} from '../services/BudgetValidation';
import type { BudgetEntry, Need } from '../models';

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

const budgetEntryArb: fc.Arbitrary<BudgetEntry> = fc.record({
  id: fc.uuid(),
  amount: fc.integer({ min: 1, max: 100000 }).map((n) => n / 100),
  description: fc.string({ minLength: 1, maxLength: 100 }),
  createdAt: isoDateTime,
});

const needArb: fc.Arbitrary<Need> = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 100 }),
  allocated: fc.integer({ min: 0, max: 0 }).map(() => 0), // start at 0
  spent: fc.constant(0),
  color: fc.constant('#6200EE'),
});

// ─── Property 2 ───────────────────────────────────────────────────────────────

describe('Property 2: Баланс бюджета не уходит в минус', () => {
  test('total allocated never exceeds total added after valid allocations', () => {
    fc.assert(
      fc.property(
        fc.array(budgetEntryArb, { minLength: 1, maxLength: 10 }),
        fc.array(needArb, { minLength: 1, maxLength: 5 }),
        fc.array(fc.integer({ min: 1, max: 10000 }).map((n) => n / 100), { minLength: 1, maxLength: 20 }),
        (entries, needs, allocations) => {
          // Simulate sequential allocations, only applying valid ones
          const currentNeeds: Need[] = needs.map((n) => ({ ...n }));
          const total = totalAdded(entries);

          for (const amount of allocations) {
            const available = availableBalance(entries, currentNeeds);
            if (amount <= available && amount > 0) {
              // Apply to first need
              currentNeeds[0] = {
                ...currentNeeds[0]!,
                allocated: currentNeeds[0]!.allocated + amount,
              };
            }
            // Invariant: allocated never exceeds total
            expect(totalAllocated(currentNeeds)).toBeLessThanOrEqual(total + 0.001);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  test('validateAllocation rejects amounts exceeding available balance', () => {
    fc.assert(
      fc.property(
        fc.array(budgetEntryArb, { minLength: 1, maxLength: 5 }),
        fc.array(needArb, { minLength: 0, maxLength: 3 }),
        (entries, needs) => {
          const available = availableBalance(entries, needs);
          const overAmount = available + 1;
          expect(() => validateAllocation(overAmount, entries, needs)).toThrow(BudgetError);
        },
      ),
      { numRuns: 100 },
    );
  });

  test('validateAllocation accepts amounts within available balance', () => {
    fc.assert(
      fc.property(
        fc.array(budgetEntryArb, { minLength: 1, maxLength: 5 }),
        (entries) => {
          // No needs allocated yet — full total is available
          const needs: Need[] = [];
          const total = totalAdded(entries);
          // Any positive amount up to total should be valid
          expect(() => validateAllocation(total, entries, needs)).not.toThrow();
        },
      ),
      { numRuns: 100 },
    );
  });
});
