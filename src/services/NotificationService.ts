// NotificationService — push notification scheduling for tasks
// Requirements: 6.1, 6.2, 6.3, 6.5, 6.7

import * as Notifications from 'expo-notifications';
import type { Task } from '../models';
import {
  notificationIdForTask,
  shouldScheduleNotification,
  computeTriggerDate,
} from './NotificationLogic';

export { notificationIdForTask } from './NotificationLogic';

// Configure how notifications appear when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ─── Permissions ──────────────────────────────────────────────────────────────

/**
 * Requests notification permissions on first run.
 * Returns true if granted, false otherwise.
 * Requirements: 6.7
 */
export async function requestPermissions(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Returns whether notification permissions are currently granted.
 * Requirements: 6.7
 */
export async function hasPermissions(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

// ─── Scheduling ───────────────────────────────────────────────────────────────

/**
 * Schedules a notification for a task.
 * Fires `notifyBefore` minutes before startTime (default 15 min).
 * Returns the notification identifier, or null if scheduling was skipped.
 * Requirements: 6.1, 6.2, 6.3
 */
export async function scheduleTaskNotification(task: Task): Promise<string | null> {
  if (!shouldScheduleNotification(task, new Date())) return null;

  const notifyBefore = task.notifyBefore ?? 15;
  const triggerDate = computeTriggerDate(task.date, task.startTime!, notifyBefore);

  const identifier = await Notifications.scheduleNotificationAsync({
    identifier: notificationIdForTask(task.id),
    content: {
      title: task.title,
      body: `Начало через ${notifyBefore} мин`,
      data: { taskId: task.id },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });

  return identifier;
}

/**
 * Cancels the scheduled notification for a task.
 * Requirements: 1.5 (cancel on delete)
 */
export async function cancelTaskNotification(taskId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationIdForTask(taskId));
}

/**
 * Returns all currently scheduled notification identifiers for a task.
 * Used for property testing — verifies exactly one notification exists per task.
 * Requirements: 6.1
 */
export async function getScheduledNotificationsForTask(
  taskId: string,
): Promise<Notifications.NotificationRequest[]> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.filter((n) => n.identifier === notificationIdForTask(taskId));
}

/**
 * Cancels all scheduled notifications.
 */
export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
// notificationIdForTask is re-exported from NotificationLogic
