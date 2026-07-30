/**
 * Feature: task-planner-app
 *
 * Property 7: Уведомление создаётся для каждой задачи с временем
 * For any задачи с указанным временем начала, после сохранения задачи должно
 * существовать ровно одно запланированное уведомление, связанное с этой задачей.
 * Validates: Requirements 6.1
 */

import * as fc from 'fast-check';
import {
  notificationIdForTask,
  shouldScheduleNotification,
  computeTriggerDate,
} from '../services/NotificationLogic';

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const hhmm = fc
  .tuple(fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 }))
  .map(([h, m]) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);

// Future date: year 2030–2040 to ensure trigger is always in the future
const futureDate = fc
  .tuple(
    fc.integer({ min: 2030, max: 2040 }),
    fc.integer({ min: 1, max: 12 }),
    fc.integer({ min: 1, max: 28 }),
  )
  .map(([y, m, d]) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);

const notifyBeforeMinutes = fc.constantFrom(5, 10, 15, 30, 60);

const taskId = fc.uuid();

// ─── Property 7 ───────────────────────────────────────────────────────────────

describe('Property 7: Уведомление создаётся для каждой задачи с временем', () => {
  /**
   * For any task with a future date and startTime, shouldSchedule returns true,
   * meaning exactly one notification would be created.
   */
  test('tasks with future startTime should be scheduled', () => {
    fc.assert(
      fc.property(futureDate, hhmm, notifyBeforeMinutes, (date, startTime, notifyBefore) => {
        const task = { date, startTime, notifyBefore };
        const now = new Date('2025-01-01T00:00:00.000Z');
        expect(shouldScheduleNotification(task, now)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  /**
   * For any task without startTime, no notification should be scheduled.
   */
  test('tasks without startTime should not be scheduled', () => {
    fc.assert(
      fc.property(futureDate, (date) => {
        const task = { date, startTime: undefined };
        const now = new Date('2025-01-01T00:00:00.000Z');
        expect(shouldScheduleNotification(task, now)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  /**
   * For any task, the notification ID is deterministically derived from the task ID.
   * This guarantees exactly one notification per task (no duplicates).
   */
  test('notification ID is deterministic and unique per task', () => {
    fc.assert(
      fc.property(taskId, taskId, (id1, id2) => {
        const notifId1 = notificationIdForTask(id1);
        const notifId2 = notificationIdForTask(id2);
        if (id1 === id2) {
          expect(notifId1).toBe(notifId2);
        } else {
          expect(notifId1).not.toBe(notifId2);
        }
      }),
      { numRuns: 100 },
    );
  });

  /**
   * For any task, the trigger date is exactly notifyBefore minutes before startTime.
   */
  test('trigger date is exactly notifyBefore minutes before task start', () => {
    fc.assert(
      fc.property(futureDate, hhmm, notifyBeforeMinutes, (date, startTime, notifyBefore) => {
        const [year, month, day] = date.split('-').map(Number);
        const [hours, minutes] = startTime.split(':').map(Number);
        const taskStart = new Date(year, month - 1, day, hours, minutes, 0);
        const triggerDate = computeTriggerDate(date, startTime, notifyBefore);
        const diffMs = taskStart.getTime() - triggerDate.getTime();
        expect(diffMs).toBe(notifyBefore * 60 * 1000);
      }),
      { numRuns: 100 },
    );
  });
});
