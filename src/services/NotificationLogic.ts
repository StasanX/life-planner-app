// NotificationLogic — pure, testable notification scheduling logic
// No native dependencies — safe to import in Jest tests
// Requirements: 6.1, 6.2

/** Deterministic notification ID derived from task ID. */
export function notificationIdForTask(taskId: string): string {
  return `task-notif-${taskId}`;
}

/**
 * Determines whether a notification should be scheduled for a task.
 * Returns false if the task has no date/startTime, or if the trigger
 * time is already in the past relative to `now`.
 * Requirements: 6.1
 */
export function shouldScheduleNotification(
  task: { startTime?: string; date?: string; notifyBefore?: number },
  now: Date,
): boolean {
  if (!task.startTime || !task.date) return false;
  const triggerDate = computeTriggerDate(task.date, task.startTime, task.notifyBefore ?? 15);
  return triggerDate > now;
}

/**
 * Computes the exact Date at which the notification should fire.
 * That is: task start time minus notifyBefore minutes.
 * Requirements: 6.2
 */
export function computeTriggerDate(
  date: string,
  startTime: string,
  notifyBefore: number,
): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = startTime.split(':').map(Number);
  const taskStart = new Date(year, month - 1, day, hours, minutes, 0);
  return new Date(taskStart.getTime() - notifyBefore * 60 * 1000);
}
