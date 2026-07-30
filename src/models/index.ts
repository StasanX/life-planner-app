// Task Planner App — Data Models
// Requirements: 1.1, 4.1, 5.1, 8.1

/** Задача */
export interface Task {
  id: string;
  title: string;
  description?: string;
  date: string;           // ISO date "YYYY-MM-DD"
  startTime?: string;     // "HH:MM"
  endTime?: string;       // "HH:MM"
  type: 'required' | 'optional';
  reward: number;         // сумма награды в руб
  completed: boolean;
  repeat?: 'daily' | 'weekly' | 'monthly' | null;
  notifyBefore?: number;  // минут до начала
  createdAt: string;
}

/** Свободное время */
export interface FreeTimeSlot {
  id: string;
  date: string;           // "YYYY-MM-DD"
  startTime: string;      // "HH:MM"
  endTime: string;        // "HH:MM"
  label?: string;
}

/** Запись о пополнении бюджета */
export interface BudgetEntry {
  id: string;
  amount: number;
  description: string;
  createdAt: string;
}

/** Нужда (категория расходов) */
export interface Need {
  id: string;
  name: string;
  allocated: number;
  spent: number;
  color: string;
}

/** Транзакция наград */
export interface RewardTransaction {
  id: string;
  taskId: string;
  taskTitle: string;
  amount: number;
  type: 'task' | 'daily_bonus' | 'streak_bonus';
  createdAt: string;
}

/** Привычка */
export interface Habit {
  id: string;
  name: string;
  frequency: 'daily' | 'weekly';
  targetDays: number;
  completedDates: string[];  // "YYYY-MM-DD"
  streak: number;
  createdAt: string;
}

/** Будильник */
export interface Alarm {
  id: string;
  time: string;           // "HH:MM"
  label: string;
  enabled: boolean;
  days: number[];         // 0-6, пустой массив = однократный
  soundUri?: string;
}

/** Настройки приложения */
export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  accentColor: string;
  language: 'ru' | 'en';
  defaultRequiredReward: number;
  defaultOptionalReward: number;
  notificationsEnabled: boolean;
  vibrationEnabled: boolean;
}
