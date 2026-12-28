import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import cors from 'cors';
import morgan from 'morgan';
import Database from 'better-sqlite3';
import type {
  ApiError,
  Task,
  TaskPriority,
  TaskRow,
  TaskSort,
} from './taskTypes';

interface DeleteTaskResult {
  message: string;
  id: number;
}

const orderBySql: Record<TaskSort, string> = {
  dueDate: '(due_date IS NULL) ASC, due_date ASC, id ASC',
  priority:
    "CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END ASC, id ASC",
  title: 'title COLLATE NOCASE ASC, id ASC',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTaskPriority(value: unknown): value is TaskPriority {
  return value === 'low' || value === 'medium' || value === 'high';
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    completed: row.completed === 1,
    dueDate: row.due_date,
    priority: row.priority,
    createdAt: row.created_at,
  };
}

function readTask(
  database: InstanceType<typeof Database>,
  id: number
): Task | undefined {
  const row = database
    .prepare('SELECT * FROM tasks WHERE id = ?')
    .get(id) as TaskRow | undefined;
  return row ? toTask(row) : undefined;
}

function parseTaskId(value: string): number | undefined {
  if (!/^[1-9]\d*$/.test(value)) {
    return undefined;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) ? id : undefined;
}

function isTaskSort(value: string): value is TaskSort {
  return value === 'dueDate' || value === 'priority' || value === 'title';
}

export function createApp(database: InstanceType<typeof Database>): Express {
  const app = express();

  app.use(cors());
  app.use(express.json({ strict: false }));
  app.use(morgan('dev'));

  app.get('/', (_request, response) => {
    response
      .status(200)
      .json({ status: 'ok', message: 'Backend server is running' });
  });

  app.get(
    '/api/tasks',
    (
      request: Request,
      response: Response<Task[] | ApiError>
    ): void => {
      const conditions: string[] = [];
      const values: Array<string | number> = [];
      const completed = request.query.completed;
      const priority = request.query.priority;
      const sort = request.query.sort;

      if (completed !== undefined) {
        if (
          typeof completed !== 'string' ||
          (completed !== 'true' && completed !== 'false')
        ) {
          response.status(400).json({ error: 'Invalid completed filter' });
          return;
        }
        conditions.push('completed = ?');
        values.push(completed === 'true' ? 1 : 0);
      }

      if (priority !== undefined) {
        if (typeof priority !== 'string' || !isTaskPriority(priority)) {
          response.status(400).json({ error: 'Invalid priority filter' });
          return;
        }
        conditions.push('priority = ?');
        values.push(priority);
      }

      if (sort !== undefined && (typeof sort !== 'string' || !isTaskSort(sort))) {
        response.status(400).json({ error: 'Invalid sort option' });
        return;
      }

      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const sortOption: TaskSort =
        typeof sort === 'string' && isTaskSort(sort) ? sort : 'dueDate';
      const rows = database
        .prepare(
          `SELECT * FROM tasks ${whereClause} ORDER BY ${orderBySql[sortOption]}`
        )
        .all(...values) as TaskRow[];

      response.json(rows.map(toTask));
    }
  );

  app.post(
    '/api/tasks',
    (
      request: Request<Record<string, string>, Task | ApiError, unknown>,
      response: Response<Task | ApiError>
    ): void => {
      if (!isRecord(request.body)) {
        response.status(400).json({ error: 'Task details are required' });
        return;
      }

      const body = request.body;
      const title = body.title;
      const dueDate = body.dueDate;
      const priority = body.priority;
      if (typeof title !== 'string' || title.trim().length === 0) {
        response.status(400).json({ error: 'Task title is required' });
        return;
      }
      if (
        dueDate !== undefined &&
        dueDate !== null &&
        !isValidDate(dueDate)
      ) {
        response.status(400).json({ error: 'Due date must be a valid date' });
        return;
      }
      if (priority !== undefined && !isTaskPriority(priority)) {
        response.status(400).json({ error: 'Priority is invalid' });
        return;
      }

      const result = database
        .prepare(
          'INSERT INTO tasks (title, due_date, priority) VALUES (?, ?, ?)'
        )
        .run(
          title.trim(),
          dueDate ?? null,
          priority ?? 'medium'
        );
      const task = readTask(database, Number(result.lastInsertRowid));
      if (!task) {
        response.status(500).json({ error: 'Failed to create task' });
        return;
      }
      response.status(201).json(task);
    }
  );

  app.patch(
    '/api/tasks/:id',
    (
      request: Request<{ id: string }, Task | ApiError, unknown>,
      response: Response<Task | ApiError>
    ): void => {
      const id = parseTaskId(request.params.id);
      if (id === undefined) {
        response.status(400).json({ error: 'Valid task ID is required' });
        return;
      }

      if (!isRecord(request.body)) {
        response.status(400).json({ error: 'Task updates are required' });
        return;
      }

      const body = request.body;
      const updates: string[] = [];
      const values: Array<string | number | null> = [];

      const title = body.title;
      if (title !== undefined) {
        if (typeof title !== 'string' || title.trim().length === 0) {
          response.status(400).json({ error: 'Task title is required' });
          return;
        }
        updates.push('title = ?');
        values.push(title.trim());
      }

      const completed = body.completed;
      if (completed !== undefined) {
        if (typeof completed !== 'boolean') {
          response.status(400).json({ error: 'Completed must be a boolean' });
          return;
        }
        updates.push('completed = ?');
        values.push(completed ? 1 : 0);
      }

      const dueDate = body.dueDate;
      if (dueDate !== undefined) {
        if (dueDate !== null && !isValidDate(dueDate)) {
          response.status(400).json({ error: 'Due date must be a valid date' });
          return;
        }
        updates.push('due_date = ?');
        values.push(dueDate);
      }

      const priority = body.priority;
      if (priority !== undefined) {
        if (!isTaskPriority(priority)) {
          response.status(400).json({ error: 'Priority is invalid' });
          return;
        }
        updates.push('priority = ?');
        values.push(priority);
      }

      if (updates.length === 0) {
        response.status(400).json({ error: 'No task updates provided' });
        return;
      }

      values.push(id);
      const result = database
        .prepare(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`)
        .run(...values);
      if (result.changes === 0) {
        response.status(404).json({ error: 'Task not found' });
        return;
      }

      const task = readTask(database, id);
      if (!task) {
        response.status(404).json({ error: 'Task not found' });
        return;
      }
      response.json(task);
    }
  );

  app.delete(
    '/api/tasks/:id',
    (
      request: Request<{ id: string }, DeleteTaskResult | ApiError>,
      response: Response<DeleteTaskResult | ApiError>
    ): void => {
      const id = parseTaskId(request.params.id);
      if (id === undefined) {
        response.status(400).json({ error: 'Valid task ID is required' });
        return;
      }

      const result = database
        .prepare('DELETE FROM tasks WHERE id = ?')
        .run(id);
      if (result.changes === 0) {
        response.status(404).json({ error: 'Task not found' });
        return;
      }
      response
        .status(200)
        .json({ message: 'Task deleted successfully', id });
    }
  );

  app.use(
    (
      error: unknown,
      _request: Request,
      response: Response<ApiError>,
      _next: NextFunction
    ): void => {
      if (isRecord(error) && error.type === 'entity.parse.failed') {
        response.status(400).json({ error: 'Request body must be valid JSON' });
        return;
      }

      console.error('Unhandled request error:', error);
      response.status(500).json({ error: 'Internal server error' });
    }
  );

  return app;
}
