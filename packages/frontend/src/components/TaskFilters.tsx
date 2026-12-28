import type { TaskFilters as TaskFiltersState } from '../types';
import {
  isTaskPriority,
  isTaskSort,
  isTaskStatusFilter,
} from '../types';

interface TaskFiltersProps {
  filters: TaskFiltersState;
  onChange: (filters: TaskFiltersState) => void;
}

function TaskFilters({ filters, onChange }: TaskFiltersProps) {
  return (
    <div aria-label="Task filters and sorting" className="task-controls">
      <div className="field-group">
        <label htmlFor="status-filter">Filter by status</label>
        <select
          id="status-filter"
          onChange={(event) => {
            if (isTaskStatusFilter(event.target.value)) {
              onChange({ ...filters, status: event.target.value });
            }
          }}
          value={filters.status}
        >
          <option value="all">All tasks</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
        </select>
      </div>
      <div className="field-group">
        <label htmlFor="priority-filter">Filter by priority</label>
        <select
          id="priority-filter"
          onChange={(event) => {
            const priority = event.target.value;
            if (priority === 'all') {
              onChange({ ...filters, priority: 'all' });
            } else if (isTaskPriority(priority)) {
              onChange({
                ...filters,
                priority,
              });
            }
          }}
          value={filters.priority}
        >
          <option value="all">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>
      <div className="field-group">
        <label htmlFor="sort-tasks">Sort tasks by</label>
        <select
          id="sort-tasks"
          onChange={(event) => {
            if (isTaskSort(event.target.value)) {
              onChange({ ...filters, sort: event.target.value });
            }
          }}
          value={filters.sort}
        >
          <option value="dueDate">Due date</option>
          <option value="priority">Priority</option>
          <option value="title">Title</option>
        </select>
      </div>
    </div>
  );
}

export default TaskFilters;
