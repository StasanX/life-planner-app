// AlarmService — alarm scheduling via expo-notifications + expo-av
// Requirements: 6.4, 6.5, 6.6

import * as Notifications from 'expo-notifications';
import type { Alarm } from '../models';

// ─── Notification ID helpers ──────────────────────────────────────────────────

export function notificationIdForAlarm(alarmId: string): string {
  return `alarm-${alarmId}`;
}

// ─── Scheduling ───────────────────────────────────────────────────────────────

/**
 * Schedules (or re-schedules) a notification for an alarm.
 * For one-shot alarms (days=[]) schedules for the next occurrence of the time today or tomorrow.
 * For recurring alarms schedules a weekly repeat for each day.
 * Requirements: 6.4, 6.5
 */
export async function scheduleAlarm(alarm: Alarm): Promise<void> {
  if (!alarm.enabled) return;

  // Cancel any existing notification first to avoid duplicates
  await cancelAlarm(alarm.id);

  const [hours, minutes] = alarm.time.split(':').map(Number);

  if (alarm.days.length === 0) {
    // One-shot: fire at the next occurrence of this time
    const now = new Date();
    const trigger = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0);
    if (trigger <= now) {
      trigger.setDate(trigger.getDate() + 1);
    }

    await Notifications.scheduleNotificationAsync({
      identifier: notificationIdForAlarm(alarm.id),
      content: {
        title: alarm.label || 'Будильник',
        body: alarm.time,
        data: { alarmId: alarm.id },
        sound: alarm.soundUri ?? true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: trigger,
      },
    });
  } else {
    // Recurring: schedule for each selected weekday (0=Sun … 6=Sat)
    for (const weekday of alarm.days) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${notificationIdForAlarm(alarm.id)}-day${weekday}`,
        content: {
          title: alarm.label || 'Будильник',
          body: alarm.time,
          data: { alarmId: alarm.id },
          sound: alarm.soundUri ?? true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: weekday + 1, // expo uses 1-7 (Sun=1)
          hour: hours,
          minute: minutes,
        },
      });
    }
  }
}

/**
 * Cancels all scheduled notifications for an alarm.
 * Requirements: 6.4
 */
export async function cancelAlarm(alarmId: string): Promise<void> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  const prefix = notificationIdForAlarm(alarmId);
  const toCancel = all.filter((n) => n.identifier.startsWith(prefix));
  await Promise.all(toCancel.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

/**
 * Schedules a snooze notification for an alarm.
 * Requirements: 6.6
 */
export async function snoozeAlarm(alarm: Alarm, snoozeMinutes: 5 | 10 | 15): Promise<void> {
  const triggerDate = new Date(Date.now() + snoozeMinutes * 60 * 1000);

  await Notifications.scheduleNotificationAsync({
    identifier: `${notificationIdForAlarm(alarm.id)}-snooze`,
    content: {
      title: alarm.label || 'Будильник',
      body: `Отложен на ${snoozeMinutes} мин`,
      data: { alarmId: alarm.id, snooze: true },
      sound: alarm.soundUri ?? true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });
}
