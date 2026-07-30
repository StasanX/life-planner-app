// DatabaseService — SQLite persistence layer
// Requirements: 7.1, 7.2, 7.3

import * as SQLite from 'expo-sqlite';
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

const DB_NAME = 'taskplanner.db';

let db: SQLite.SQLiteDatabase | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync(DB_NAME);
  }
  return db;
}

/** Создаёт все таблицы при первом запуске */
export async function initDatabase(): Promise<void> {
  const database = await getDb();
  await database.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      date TEXT NOT NULL,
      startTime TEXT,
      endTime TEXT,
      type TEXT NOT NULL DEFAULT 'required',
      reward REAL NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      repeat TEXT,
      notifyBefore INTEGER,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS free_time_slots (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      startTime TEXT NOT NULL,
      endTime TEXT NOT NULL,
      label TEXT
    );

    CREATE TABLE IF NOT EXISTS budget_entries (
      id TEXT PRIMARY KEY,
      amount REAL NOT NULL,
      description TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS needs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      allocated REAL NOT NULL DEFAULT 0,
      spent REAL NOT NULL DEFAULT 0,
      color TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reward_transactions (
      id TEXT PRIMARY KEY,
      taskId TEXT NOT NULL,
      taskTitle TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      frequency TEXT NOT NULL,
      targetDays INTEGER NOT NULL DEFAULT 30,
      completedDates TEXT NOT NULL DEFAULT '[]',
      streak INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS alarms (
      id TEXT PRIMARY KEY,
      time TEXT NOT NULL,
      label TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      days TEXT NOT NULL DEFAULT '[]',
      soundUri TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

// ─── Tasks ────────────────────────────────────────────────────────────────────

export async function saveTasks(tasks: Task[]): Promise<void> {
  const database = await getDb();
  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM tasks');
    for (const t of tasks) {
      await database.runAsync(
        `INSERT INTO tasks
          (id, title, description, date, startTime, endTime, type, reward, completed, repeat, notifyBefore, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        t.id, t.title, t.description ?? null, t.date,
        t.startTime ?? null, t.endTime ?? null,
        t.type, t.reward, t.completed ? 1 : 0,
        t.repeat ?? null, t.notifyBefore ?? null, t.createdAt,
      );
    }
  });
}

export async function loadTasks(): Promise<Task[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<Record<string, unknown>>('SELECT * FROM tasks');
  return rows.map(rowToTask);
}

export async function upsertTask(task: Task): Promise<void> {
  const database = await getDb();
  await database.runAsync(
    `INSERT OR REPLACE INTO tasks
      (id, title, description, date, startTime, endTime, type, reward, completed, repeat, notifyBefore, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    task.id, task.title, task.description ?? null, task.date,
    task.startTime ?? null, task.endTime ?? null,
    task.type, task.reward, task.completed ? 1 : 0,
    task.repeat ?? null, task.notifyBefore ?? null, task.createdAt,
  );
}

export async function deleteTask(id: string): Promise<void> {
  const database = await getDb();
  await database.runAsync('DELETE FROM tasks WHERE id = ?', id);
}

function rowToTask(row: Record<string, unknown>): Task {
  return {
    id: row.id as string,
    title: row.title as string,
    description: (row.description as string | null) ?? undefined,
    date: row.date as string,
    startTime: (row.startTime as string | null) ?? undefined,
    endTime: (row.endTime as string | null) ?? undefined,
    type: row.type as Task['type'],
    reward: row.reward as number,
    completed: (row.completed as number) === 1,
    repeat: (row.repeat as Task['repeat']) ?? null,
    notifyBefore: (row.notifyBefore as number | null) ?? undefined,
    createdAt: row.createdAt as string,
  };
}

// ─── FreeTimeSlots ────────────────────────────────────────────────────────────

export async function saveFreeTimeSlots(slots: FreeTimeSlot[]): Promise<void> {
  const database = await getDb();
  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM free_time_slots');
    for (const s of slots) {
      await database.runAsync(
        'INSERT INTO free_time_slots (id, date, startTime, endTime, label) VALUES (?, ?, ?, ?, ?)',
        s.id, s.date, s.startTime, s.endTime, s.label ?? null,
      );
    }
  });
}

export async function loadFreeTimeSlots(): Promise<FreeTimeSlot[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<Record<string, unknown>>('SELECT * FROM free_time_slots');
  return rows.map((r) => ({
    id: r.id as string,
    date: r.date as string,
    startTime: r.startTime as string,
    endTime: r.endTime as string,
    label: (r.label as string | null) ?? undefined,
  }));
}

// ─── BudgetEntries ────────────────────────────────────────────────────────────

export async function saveBudgetEntries(entries: BudgetEntry[]): Promise<void> {
  const database = await getDb();
  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM budget_entries');
    for (const e of entries) {
      await database.runAsync(
        'INSERT INTO budget_entries (id, amount, description, createdAt) VALUES (?, ?, ?, ?)',
        e.id, e.amount, e.description, e.createdAt,
      );
    }
  });
}

export async function loadBudgetEntries(): Promise<BudgetEntry[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<Record<string, unknown>>('SELECT * FROM budget_entries');
  return rows.map((r) => ({
    id: r.id as string,
    amount: r.amount as number,
    description: r.description as string,
    createdAt: r.createdAt as string,
  }));
}

// ─── Needs ────────────────────────────────────────────────────────────────────

export async function saveNeeds(needs: Need[]): Promise<void> {
  const database = await getDb();
  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM needs');
    for (const n of needs) {
      await database.runAsync(
        'INSERT INTO needs (id, name, allocated, spent, color) VALUES (?, ?, ?, ?, ?)',
        n.id, n.name, n.allocated, n.spent, n.color,
      );
    }
  });
}

export async function loadNeeds(): Promise<Need[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<Record<string, unknown>>('SELECT * FROM needs');
  return rows.map((r) => ({
    id: r.id as string,
    name: r.name as string,
    allocated: r.allocated as number,
    spent: r.spent as number,
    color: r.color as string,
  }));
}

// ─── RewardTransactions ───────────────────────────────────────────────────────

export async function saveRewardTransactions(txs: RewardTransaction[]): Promise<void> {
  const database = await getDb();
  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM reward_transactions');
    for (const tx of txs) {
      await database.runAsync(
        'INSERT INTO reward_transactions (id, taskId, taskTitle, amount, type, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
        tx.id, tx.taskId, tx.taskTitle, tx.amount, tx.type, tx.createdAt,
      );
    }
  });
}

export async function loadRewardTransactions(): Promise<RewardTransaction[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<Record<string, unknown>>('SELECT * FROM reward_transactions');
  return rows.map((r) => ({
    id: r.id as string,
    taskId: r.taskId as string,
    taskTitle: r.taskTitle as string,
    amount: r.amount as number,
    type: r.type as RewardTransaction['type'],
    createdAt: r.createdAt as string,
  }));
}

// ─── Habits ───────────────────────────────────────────────────────────────────

export async function saveHabits(habits: Habit[]): Promise<void> {
  const database = await getDb();
  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM habits');
    for (const h of habits) {
      await database.runAsync(
        'INSERT INTO habits (id, name, frequency, targetDays, completedDates, streak, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
        h.id, h.name, h.frequency, h.targetDays,
        JSON.stringify(h.completedDates), h.streak, h.createdAt,
      );
    }
  });
}

export async function loadHabits(): Promise<Habit[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<Record<string, unknown>>('SELECT * FROM habits');
  return rows.map((r) => ({
    id: r.id as string,
    name: r.name as string,
    frequency: r.frequency as Habit['frequency'],
    targetDays: r.targetDays as number,
    completedDates: JSON.parse(r.completedDates as string) as string[],
    streak: r.streak as number,
    createdAt: r.createdAt as string,
  }));
}

// ─── Alarms ───────────────────────────────────────────────────────────────────

export async function saveAlarms(alarms: Alarm[]): Promise<void> {
  const database = await getDb();
  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM alarms');
    for (const a of alarms) {
      await database.runAsync(
        'INSERT INTO alarms (id, time, label, enabled, days, soundUri) VALUES (?, ?, ?, ?, ?, ?)',
        a.id, a.time, a.label, a.enabled ? 1 : 0,
        JSON.stringify(a.days), a.soundUri ?? null,
      );
    }
  });
}

export async function loadAlarms(): Promise<Alarm[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<Record<string, unknown>>('SELECT * FROM alarms');
  return rows.map((r) => ({
    id: r.id as string,
    time: r.time as string,
    label: r.label as string,
    enabled: (r.enabled as number) === 1,
    days: JSON.parse(r.days as string) as number[],
    soundUri: (r.soundUri as string | null) ?? undefined,
  }));
}

// ─── Settings ─────────────────────────────────────────────────────────────────

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  accentColor: '#6200EE',
  language: 'ru',
  defaultRequiredReward: 100,
  defaultOptionalReward: 50,
  notificationsEnabled: true,
  vibrationEnabled: true,
};

export async function saveSettings(settings: AppSettings): Promise<void> {
  const database = await getDb();
  await database.runAsync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    'app_settings', JSON.stringify(settings),
  );
}

export async function loadSettings(): Promise<AppSettings> {
  const database = await getDb();
  const row = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?', 'app_settings',
  );
  if (!row) return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.value) as Partial<AppSettings>) };
}
