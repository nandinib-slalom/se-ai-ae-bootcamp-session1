export const taskPriorities = ['low', 'medium', 'high'] as const;

export type TaskPriority = (typeof taskPriorities)[number];
export type TaskSort = 'dueDate' | 'priority' | 'title';
export type TaskStatusFilter = 'all' | 'active' | 'completed';

export interface Task {
  id: number;
  title: string;
  completed: boolean;
  dueDate: string | null;
  priority: TaskPriority;
  createdAt: string;
}

export interface TaskInput {
  title: string;
  dueDate: string | null;
  priority: TaskPriority;
}

export interface TaskFilters {
  status: TaskStatusFilter;
  priority: TaskPriority | 'all';
  sort: TaskSort;
}

export function isTaskPriority(value: string): value is TaskPriority {
  return value === 'low' || value === 'medium' || value === 'high';
}

export function isTaskSort(value: string): value is TaskSort {
  return value === 'dueDate' || value === 'priority' || value === 'title';
}

export function isTaskStatusFilter(value: string): value is TaskStatusFilter {
  return value === 'all' || value === 'active' || value === 'completed';
}
