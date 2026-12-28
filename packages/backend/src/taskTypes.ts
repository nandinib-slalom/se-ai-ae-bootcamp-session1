export const taskPriorities = ['low', 'medium', 'high'] as const;

export type TaskPriority = (typeof taskPriorities)[number];
export type TaskSort = 'dueDate' | 'priority' | 'title';

export interface Task {
  id: number;
  title: string;
  completed: boolean;
  dueDate: string | null;
  priority: TaskPriority;
  createdAt: string;
}

export interface TaskRow {
  id: number;
  title: string;
  completed: number;
  due_date: string | null;
  priority: TaskPriority;
  created_at: string;
}

export interface ApiError {
  error: string;
}
