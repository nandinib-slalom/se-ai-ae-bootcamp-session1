import { useState } from 'react';
import TaskForm from './TaskForm';
import type { Task, TaskInput } from '../types';

interface TaskItemProps {
  task: Task;
  onUpdate: (
    taskId: number,
    updates: Partial<Pick<Task, 'title' | 'completed' | 'dueDate' | 'priority'>>
  ) => Promise<boolean>;
  onDelete: (taskId: number) => Promise<void>;
}

function TaskItem({ task, onUpdate, onDelete }: TaskItemProps) {
  const [editing, setEditing] = useState(false);

  const handleSave = async (input: TaskInput): Promise<boolean> => {
    const updated = await onUpdate(task.id, input);
    if (updated) {
      setEditing(false);
    }
    return updated;
  };

  const formattedDueDate = task.dueDate
    ? new Date(`${task.dueDate}T00:00:00`).toLocaleDateString()
    : 'No due date';

  return (
    <li
      className={`task-item${task.completed ? ' task-item-completed' : ''}`}
      data-testid="task-item"
    >
      {editing ? (
        <TaskForm
          formId={`edit-task-${task.id}`}
          initialTask={task}
          onCancel={() => setEditing(false)}
          onSubmit={handleSave}
          submitLabel="Save task"
        />
      ) : (
        <>
          <div className="task-main">
            <button
              aria-label={
                task.completed
                  ? `Reopen ${task.title}`
                  : `Complete ${task.title}`
              }
              className="completion-button"
              onClick={() => {
                void onUpdate(task.id, { completed: !task.completed });
              }}
              type="button"
            >
              {task.completed ? 'Reopen' : 'Complete'}
            </button>
            <div className="task-details">
              <h3
                className="task-title"
                data-testid="task-title"
                tabIndex={-1}
              >
                {task.title}
              </h3>
              <div className="task-metadata">
                <span
                  className={`priority-badge priority-${task.priority}`}
                  data-testid="task-priority"
                >
                  {task.priority} priority
                </span>
                <span data-testid="task-due-date">
                  {formattedDueDate}
                </span>
              </div>
            </div>
          </div>
          <div className="task-actions">
            <button
              aria-label={`Edit ${task.title}`}
              className="button-secondary"
              onClick={() => setEditing(true)}
              type="button"
            >
              Edit
            </button>
            <button
              aria-label={`Delete ${task.title}`}
              className="button-danger"
              onClick={() => void onDelete(task.id)}
              type="button"
            >
              Delete
            </button>
          </div>
        </>
      )}
    </li>
  );
}

export default TaskItem;
