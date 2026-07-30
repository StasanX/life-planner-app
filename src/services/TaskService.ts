// TaskService — business logic for task management
// Requirements: 1.1, 1.2, 1.3, 1.5

import { upsertTask, deleteTask as dbDeleteTask, loadTasks } from './DatabaseService';
import type { Task } from '../models';
export { validateTask, ValidationError } from './TaskValidation';

import { validateTask } from './TaskValidation';

/** Creates and persists a new task. Returns the saved task. */
export async function createTask(task: Task): Promise<Task> {
  validateTask(task);
  await upsertTask(task);
  return task;
}

/** Updates an existing task. Returns the updated task. */
export async function updateTask(task: Task): Promise<Task> {
  validateTask(task);
  await upsertTask(task);
  return task;
}

/** Deletes a task by id. */
export async function deleteTask(id: string): Promise<void> {
  await dbDeleteTask(id);
}

/** Marks a task as completed and returns the updated task. */
export async function completeTask(task: Task): Promise<Task> {
  const completed = { ...task, completed: true };
  await upsertTask(completed);
  return completed;
}

/** Returns all tasks for a given date (YYYY-MM-DD). */
export async function getTasksByDate(date: string): Promise<Task[]> {
  const all = await loadTasks();
  return all.filter((t) => t.date === date);
}
