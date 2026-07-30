// TaskValidation — pure validation logic (no DB dependencies)
// Requirements: 1.2, 1.3

export class ValidationError extends Error {}

/** Validates task fields. Throws ValidationError on failure. */
export function validateTask(task: { title: string; startTime?: string; endTime?: string }): void {
  if (!task.title || task.title.trim().length === 0) {
    throw new ValidationError('Название задачи не может быть пустым');
  }
  if (task.startTime && task.endTime) {
    if (task.endTime <= task.startTime) {
      throw new ValidationError('Время окончания должно быть позже времени начала');
    }
  }
}
