import { useState, type FormEvent } from 'react';
import {
  isTaskPriority,
  type Task,
  type TaskInput,
  type TaskPriority,
} from '../types';

interface TaskFormProps {
  formId: string;
  initialTask?: Pick<Task, 'title' | 'dueDate' | 'priority'>;
  submitLabel: string;
  onSubmit: (input: TaskInput) => Promise<boolean>;
  onCancel?: () => void;
}

function TaskForm({
  formId,
  initialTask,
  submitLabel,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [dueDate, setDueDate] = useState(initialTask?.dueDate ?? '');
  const [priority, setPriority] = useState<TaskPriority>(
    initialTask?.priority ?? 'medium'
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) {
      setValidationError('Task title is required.');
      return;
    }

    setValidationError(null);
    const submitted = await onSubmit({
      title: title.trim(),
      dueDate: dueDate || null,
      priority,
    });
    if (submitted && !initialTask) {
      setTitle('');
      setDueDate('');
      setPriority('medium');
    }
  };

  return (
    <form
      aria-label={initialTask ? 'Edit task' : 'Add task'}
      className="task-form"
      onSubmit={handleSubmit}
    >
      <div className="task-form-fields">
        <div className="field-group">
          <label htmlFor={`${formId}-title`}>Task title</label>
          <input
            autoFocus={Boolean(initialTask)}
            id={`${formId}-title`}
            name="title"
            onChange={(event) => setTitle(event.target.value)}
            required
            type="text"
            value={title}
          />
        </div>
        <div className="field-group">
          <label htmlFor={`${formId}-due-date`}>Due date (optional)</label>
          <input
            id={`${formId}-due-date`}
            name="dueDate"
            onChange={(event) => setDueDate(event.target.value)}
            type="date"
            value={dueDate}
          />
        </div>
        <div className="field-group">
          <label htmlFor={`${formId}-priority`}>Priority</label>
          <select
            id={`${formId}-priority`}
            name="priority"
            onChange={(event) => {
              if (isTaskPriority(event.target.value)) {
                setPriority(event.target.value);
              }
            }}
            value={priority}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>
      {validationError && (
        <p className="field-error" role="alert">
          {validationError}
        </p>
      )}
      <div className="form-actions">
        <button type="submit">{submitLabel}</button>
        {onCancel && (
          <button className="button-secondary" onClick={onCancel} type="button">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default TaskForm;
