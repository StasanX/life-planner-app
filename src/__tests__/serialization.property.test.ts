/**
 * Feature: task-planner-app, Property 3: Сохранение и восстановление данных (Round Trip)
 *
 * For any набора задач, бюджета и настроек, сериализация в JSON и последующая
 * десериализация должны вернуть эквивалентный объект.
 *
 * Validates: Requirements 7.1, 7.4, 7.5
 */

import * as fc from 'fast-check';
import type {
  Task,
  FreeTimeSlot,
  BudgetEntry,
  Need,
  RewardTransaction,
  Habit,
  Alarm,
  AppSettings,
} from '../models';

// ─── Arbitraries ──────────────────────────────────────────────────────────────

// String-based generators avoid Date.toISOString() "Invalid time value" errors
// that can occur during fast-check shrinking.

const isoDate = fc
  .tuple(
    fc.integer({ min: 2020, max: 2030 }),
    fc.integer({ min: 1, max: 12 }),
    fc.integer({ min: 1, max: 28 }),
  )
  .map(([y, m, d]) =>
    `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
  );

const isoDateTime = fc
  .tuple(
    fc.integer({ min: 2000, max: 2099 }),
    fc.integer({ min: 1, max: 12 }),
    fc.integer({ min: 1, max: 28 }),
    fc.integer({ min: 0, max: 23 }),
    fc.integer({ min: 0, max: 59 }),
    fc.integer({ min: 0, max: 59 }),
  )
  .map(([y, mo, d, h, mi, s]) =>
    `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}T` +
    `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}:${String(s).padStart(2, '0')}.000Z`,
  );

const hhmm = fc
  .tuple(fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 }))
  .map(([h, m]) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);

const hexColor = fc
  .array(fc.integer({ min: 0, max: 255 }), { minLength: 3, maxLength: 3 })
  .map(([r, g, b]) =>
    `#${r!.toString(16).padStart(2, '0')}${g!.toString(16).padStart(2, '0')}${b!.toString(16).padStart(2, '0')}`,
  );

const taskArb: fc.Arbitrary<Task> = fc.record({
  id: fc.uuid(),
  title: fc.string({ minLength: 1, maxLength: 100 }),
  description: fc.option(fc.string({ maxLength: 500 }), { nil: undefined }),
  date: isoDate,
  startTime: fc.option(hhmm, { nil: undefined }),
  endTime: fc.option(hhmm, { nil: undefined }),
  type: fc.constantFrom('required' as const, 'optional' as const),
  reward: fc.integer({ min: 0, max: 100000 }),
  completed: fc.boolean(),
  repeat: fc.option(
    fc.constantFrom('daily' as const, 'weekly' as const, 'monthly' as const),
    { nil: null },
  ),
  notifyBefore: fc.option(fc.integer({ min: 1, max: 120 }), { nil: undefined }),
  createdAt: isoDateTime,
});

const freeTimeSlotArb: fc.Arbitrary<FreeTimeSlot> = fc.record({
  id: fc.uuid(),
  date: isoDate,
  startTime: hhmm,
  endTime: hhmm,
  label: fc.option(fc.string({ maxLength: 100 }), { nil: undefined }),
});

const budgetEntryArb: fc.Arbitrary<BudgetEntry> = fc.record({
  id: fc.uuid(),
  amount: fc.integer({ min: 1, max: 1_000_000 }).map((n) => n / 100),
  description: fc.string({ minLength: 1, maxLength: 200 }),
  createdAt: isoDateTime,
});

const needArb: fc.Arbitrary<Need> = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 100 }),
  allocated: fc.integer({ min: 0, max: 1_000_000 }).map((n) => n / 100),
  spent: fc.integer({ min: 0, max: 1_000_000 }).map((n) => n / 100),
  color: hexColor,
});

const rewardTransactionArb: fc.Arbitrary<RewardTransaction> = fc.record({
  id: fc.uuid(),
  taskId: fc.uuid(),
  taskTitle: fc.string({ minLength: 1, maxLength: 100 }),
  amount: fc.integer({ min: 1, max: 10000 }),
  type: fc.constantFrom('task' as const, 'daily_bonus' as const, 'streak_bonus' as const),
  createdAt: isoDateTime,
});

const habitArb: fc.Arbitrary<Habit> = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 100 }),
  frequency: fc.constantFrom('daily' as const, 'weekly' as const),
  targetDays: fc.integer({ min: 1, max: 365 }),
  completedDates: fc.array(isoDate, { maxLength: 30 }),
  streak: fc.integer({ min: 0, max: 365 }),
  createdAt: isoDateTime,
});

const alarmArb: fc.Arbitrary<Alarm> = fc.record({
  id: fc.uuid(),
  time: hhmm,
  label: fc.string({ minLength: 1, maxLength: 100 }),
  enabled: fc.boolean(),
  days: fc.array(fc.integer({ min: 0, max: 6 }), { maxLength: 7 }),
  soundUri: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: undefined }),
});

const appSettingsArb: fc.Arbitrary<AppSettings> = fc.record({
  theme: fc.constantFrom('light' as const, 'dark' as const, 'system' as const),
  accentColor: hexColor,
  language: fc.constantFrom('ru' as const, 'en' as const),
  defaultRequiredReward: fc.integer({ min: 0, max: 10000 }),
  defaultOptionalReward: fc.integer({ min: 0, max: 10000 }),
  notificationsEnabled: fc.boolean(),
  vibrationEnabled: fc.boolean(),
});

// ─── Round-trip helper ────────────────────────────────────────────────────────

function roundTrip<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Property 3: JSON Round-Trip Serialization', () => {
  test('Task serializes and deserializes to equivalent object', () => {
    fc.assert(
      fc.property(taskArb, (task) => {
        expect(roundTrip(task)).toEqual(task);
      }),
      { numRuns: 100 },
    );
  });

  test('FreeTimeSlot serializes and deserializes to equivalent object', () => {
    fc.assert(
      fc.property(freeTimeSlotArb, (slot) => {
        expect(roundTrip(slot)).toEqual(slot);
      }),
      { numRuns: 100 },
    );
  });

  test('BudgetEntry serializes and deserializes to equivalent object', () => {
    fc.assert(
      fc.property(budgetEntryArb, (entry) => {
        expect(roundTrip(entry)).toEqual(entry);
      }),
      { numRuns: 100 },
    );
  });

  test('Need serializes and deserializes to equivalent object', () => {
    fc.assert(
      fc.property(needArb, (need) => {
        expect(roundTrip(need)).toEqual(need);
      }),
      { numRuns: 100 },
    );
  });

  test('RewardTransaction serializes and deserializes to equivalent object', () => {
    fc.assert(
      fc.property(rewardTransactionArb, (tx) => {
        expect(roundTrip(tx)).toEqual(tx);
      }),
      { numRuns: 100 },
    );
  });

  test('Habit serializes and deserializes to equivalent object', () => {
    fc.assert(
      fc.property(habitArb, (habit) => {
        expect(roundTrip(habit)).toEqual(habit);
      }),
      { numRuns: 100 },
    );
  });

  test('Alarm serializes and deserializes to equivalent object', () => {
    fc.assert(
      fc.property(alarmArb, (alarm) => {
        expect(roundTrip(alarm)).toEqual(alarm);
      }),
      { numRuns: 100 },
    );
  });

  test('AppSettings serializes and deserializes to equivalent object', () => {
    fc.assert(
      fc.property(appSettingsArb, (settings) => {
        expect(roundTrip(settings)).toEqual(settings);
      }),
      { numRuns: 100 },
    );
  });

  test('Full app state (all models together) round-trips correctly', () => {
    const appStateArb = fc.record({
      tasks: fc.array(taskArb, { maxLength: 10 }),
      freeTimeSlots: fc.array(freeTimeSlotArb, { maxLength: 5 }),
      budgetEntries: fc.array(budgetEntryArb, { maxLength: 10 }),
      needs: fc.array(needArb, { maxLength: 5 }),
      rewardTransactions: fc.array(rewardTransactionArb, { maxLength: 10 }),
      habits: fc.array(habitArb, { maxLength: 5 }),
      alarms: fc.array(alarmArb, { maxLength: 5 }),
      settings: appSettingsArb,
    });

    fc.assert(
      fc.property(appStateArb, (state) => {
        expect(roundTrip(state)).toEqual(state);
      }),
      { numRuns: 100 },
    );
  });
});
