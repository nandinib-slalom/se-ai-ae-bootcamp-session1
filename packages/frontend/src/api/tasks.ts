import type { Task, TaskFilters, TaskInput } from '../types';

interface ApiError {
  error: string;
}

const API_ORIGIN = process.env.REACT_APP_API_URL ?? '';

function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof value.error === 'string'
  );
}

async function request<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(url, options);
  const result: unknown = await response.json();

  if (!response.ok) {
    throw new Error(
      isApiError(result) ? result.error : `Request failed (${response.status})`
    );
  }

  return result as T;
}

export function getTasks(filters: TaskFilters): Promise<Task[]> {
  const query = new URLSearchParams();
  if (filters.status !== 'all') {
    query.set('completed', String(filters.status === 'completed'));
  }
  if (filters.priority !== 'all') {
    query.set('priority', filters.priority);
  }
  query.set('sort', filters.sort);

  return request<Task[]>(`${API_ORIGIN}/api/tasks?${query.toString()}`);
}

export function createTask(input: TaskInput): Promise<Task> {
  return request<Task>(`${API_ORIGIN}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

export function updateTask(
  id: number,
  updates: Partial<Pick<Task, 'title' | 'completed' | 'dueDate' | 'priority'>>
): Promise<Task> {
  return request<Task>(`${API_ORIGIN}/api/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
}

export function deleteTask(id: number): Promise<void> {
  return request<void>(`${API_ORIGIN}/api/tasks/${id}`, { method: 'DELETE' });
}
