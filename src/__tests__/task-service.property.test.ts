/**
 * Feature: task-planner-app
 *
 * Property 4: Валидация времени задачи
 * For any задачи с указанным временем начала и окончания, время окончания
 * всегда должно быть позже времени начала.
 * Validates: Requirements 1.2
 *
 * Property 6: Отклонение пустых задач
 * For any строки, состоящей только из пробельных символов, попытка создать
 * задачу с таким названием должна быть отклонена.
 * Validates: Requirements 1.3
 */

import * as fc from 'fast-check';
import { validateTask, ValidationError } from '../services/TaskValidation';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const hhmm = fc
  .tuple(fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 }))
  .map(([h, m]) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);

/** Generates a pair [start, end] where end <= start (invalid). */
const invalidTimePair = fc
  .tuple(hhmm, hhmm)
  .filter(([start, end]) => end <= start);

/** Generates a pair [start, end] where end > start (valid). */
const validTimePair = fc
  .tuple(hhmm, hhmm)
  .filter(([start, end]) => end > start);

// ─── Property 4 ───────────────────────────────────────────────────────────────

describe('Property 4: Валидация времени задачи', () => {
  test('rejects tasks where endTime <= startTime', () => {
    fc.assert(
      fc.property(invalidTimePair, ([startTime, endTime]) => {
        expect(() =>
          validateTask({ title: 'Valid title', startTime, endTime }),
        ).toThrow(ValidationError);
      }),
      { numRuns: 100 },
    );
  });

  test('accepts tasks where endTime > startTime', () => {
    fc.assert(
      fc.property(validTimePair, ([startTime, endTime]) => {
        expect(() =>
          validateTask({ title: 'Valid title', startTime, endTime }),
        ).not.toThrow();
      }),
      { numRuns: 100 },
    );
  });
});

// ─── Property 6 ───────────────────────────────────────────────────────────────

describe('Property 6: Отклонение пустых задач', () => {
  test('rejects any title composed entirely of whitespace', () => {
    const whitespaceString = fc
      .array(fc.constantFrom(' ', '\t', '\n', '\r'), { minLength: 0, maxLength: 20 })
      .map((chars) => chars.join(''));

    fc.assert(
      fc.property(whitespaceString, (title) => {
        expect(() => validateTask({ title })).toThrow(ValidationError);
      }),
      { numRuns: 100 },
    );
  });

  test('accepts tasks with at least one non-whitespace character in title', () => {
    const nonEmptyTitle = fc
      .string({ minLength: 1, maxLength: 100 })
      .filter((s) => s.trim().length > 0);

    fc.assert(
      fc.property(nonEmptyTitle, (title) => {
        expect(() => validateTask({ title })).not.toThrow();
      }),
      { numRuns: 100 },
    );
  });
});
