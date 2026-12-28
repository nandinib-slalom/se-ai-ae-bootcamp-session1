import { useEffect, useState } from 'react';
import './App.css';
import {
  createTask,
  deleteTask,
  getTasks,
  updateTask,
} from './api/tasks';
import TaskFilters from './components/TaskFilters';
import TaskForm from './components/TaskForm';
import TaskItem from './components/TaskItem';
import type { Task, TaskFilters as TaskFiltersState, TaskInput } from './types';

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskFiltersState>({
    status: 'all',
    priority: 'all',
    sort: 'dueDate',
  });

  useEffect(() => {
    let active = true;
    const loadTasks = async (): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const result = await getTasks(filters);
        if (active) {
          setTasks(result);
        }
      } catch (loadError: unknown) {
        const message =
          loadError instanceof Error ? loadError.message : String(loadError);
        if (active) {
          setError(`Failed to load tasks: ${message}`);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadTasks();
    return () => {
      active = false;
    };
  }, [filters]);

  const refreshTasks = async (): Promise<void> => {
    setTasks(await getTasks(filters));
  };

  const handleCreate = async (input: TaskInput): Promise<boolean> => {
    setError(null);
    setNotice(null);
    try {
      await createTask(input);
      await refreshTasks();
      setNotice('Task added.');
      return true;
    } catch (createError: unknown) {
      const message =
        createError instanceof Error ? createError.message : String(createError);
      setError(`Could not add task: ${message}`);
      return false;
    }
  };

  const handleUpdate = async (
    taskId: number,
    updates: Partial<Pick<Task, 'title' | 'completed' | 'dueDate' | 'priority'>>
  ): Promise<boolean> => {
    setError(null);
    setNotice(null);
    try {
      await updateTask(taskId, updates);
      await refreshTasks();
      setNotice('Task updated.');
      return true;
    } catch (updateError: unknown) {
      const message =
        updateError instanceof Error ? updateError.message : String(updateError);
      setError(`Could not update task: ${message}`);
      return false;
    }
  };

  const handleDelete = async (taskId: number): Promise<void> => {
    setError(null);
    setNotice(null);
    try {
      await deleteTask(taskId);
      await refreshTasks();
      setNotice('Task deleted.');
    } catch (deleteError: unknown) {
      const message =
        deleteError instanceof Error ? deleteError.message : String(deleteError);
      setError(`Could not delete task: ${message}`);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>To Do App</h1>
        <p>Keep track of your tasks</p>
      </header>

      <main>
        <section aria-labelledby="add-task-heading" className="add-task-section">
          <h2 id="add-task-heading">Add a task</h2>
          <TaskForm
            formId="new-task"
            onSubmit={handleCreate}
            submitLabel="Add task"
          />
        </section>

        <section aria-labelledby="tasks-heading" className="tasks-section">
          <div className="tasks-heading">
            <div>
              <h2 id="tasks-heading">Your tasks</h2>
              <p>Plan, prioritize, and keep moving.</p>
            </div>
            <TaskFilters filters={filters} onChange={setFilters} />
          </div>
          {notice && (
            <p className="status-message" role="status">
              {notice}
            </p>
          )}
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          {loading ? (
            <p aria-live="polite" className="loading-message">
              Loading tasks...
            </p>
          ) : tasks.length > 0 ? (
            <ul aria-label="Task list" className="task-list">
              {tasks.map((task) => (
                <TaskItem
                  key={task.id}
                  onDelete={handleDelete}
                  onUpdate={handleUpdate}
                  task={task}
                />
              ))}
            </ul>
          ) : (
            <p className="empty-message">
              No tasks match these filters. Add a task or change your filters.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;