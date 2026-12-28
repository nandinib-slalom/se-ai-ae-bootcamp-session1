import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createDatabase } from '../../src/database';
import type { Task, TaskPriority } from '../../src/taskTypes';

let database: ReturnType<typeof createDatabase>;
let app: Express;

beforeEach(() => {
  database = createDatabase(':memory:', false);
  app = createApp(database);
});

afterEach(() => {
  database.close();
});

async function createTask(input: {
  title: string;
  dueDate?: string | null;
  priority?: TaskPriority;
}): Promise<Task> {
  const response = await request(app).post('/api/tasks').send(input);
  expect(response.status).toBe(201);
  return response.body as Task;
}

describe('Task API', () => {
  it('returns an empty task list for a fresh database', async () => {
    const response = await request(app).get('/api/tasks');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('creates a task with defaults and returns its task data', async () => {
    const response = await request(app)
      .post('/api/tasks')
      .send({ title: 'Review requirements' });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      title: 'Review requirements',
      completed: false,
      dueDate: null,
      priority: 'medium',
    });
    expect(response.body).toHaveProperty('id');
    expect(response.body).toHaveProperty('createdAt');
  });

  it('rejects invalid task input', async () => {
    const invalidInputs: Array<{ body: object; error: string }> = [
      { body: {}, error: 'Task title is required' },
      { body: { title: '   ' }, error: 'Task title is required' },
      {
        body: { title: 'Task', dueDate: '2026-02-30' },
        error: 'Due date must be a valid date',
      },
      {
        body: { title: 'Task', priority: 'urgent' },
        error: 'Priority is invalid',
      },
    ];

    for (const { body, error } of invalidInputs) {
      const response = await request(app).post('/api/tasks').send(body);
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error });
    }

    const nullBodyResponse = await request(app)
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send('null');
    expect(nullBodyResponse.status).toBe(400);
    expect(nullBodyResponse.body).toEqual({
      error: 'Task details are required',
    });
  });

  it('edits task details and supports completing and reopening a task', async () => {
    const task = await createTask({ title: 'Initial title' });

    const editResponse = await request(app)
      .patch(`/api/tasks/${task.id}`)
      .send({
        title: 'Updated title',
        dueDate: '2027-05-10',
        priority: 'high',
      });
    expect(editResponse.status).toBe(200);
    expect(editResponse.body).toMatchObject({
      title: 'Updated title',
      dueDate: '2027-05-10',
      priority: 'high',
    });

    const completeResponse = await request(app)
      .patch(`/api/tasks/${task.id}`)
      .send({ completed: true });
    expect(completeResponse.body.completed).toBe(true);

    const reopenResponse = await request(app)
      .patch(`/api/tasks/${task.id}`)
      .send({ completed: false });
    expect(reopenResponse.body.completed).toBe(false);
  });

  it('rejects invalid or empty updates', async () => {
    const task = await createTask({ title: 'Keep this title' });

    const emptyResponse = await request(app)
      .patch(`/api/tasks/${task.id}`)
      .send({});
    expect(emptyResponse.status).toBe(400);

    const invalidResponse = await request(app)
      .patch(`/api/tasks/${task.id}`)
      .send({ completed: 'true' });
    expect(invalidResponse.status).toBe(400);
    expect(invalidResponse.body).toEqual({
      error: 'Completed must be a boolean',
    });
  });

  it('filters tasks by completion and priority', async () => {
    const completedHigh = await createTask({
      title: 'Completed high priority',
      priority: 'high',
    });
    await request(app)
      .patch(`/api/tasks/${completedHigh.id}`)
      .send({ completed: true });
    await createTask({ title: 'Active high priority', priority: 'high' });
    const completedLow = await createTask({
      title: 'Completed low priority',
      priority: 'low',
    });
    await request(app)
      .patch(`/api/tasks/${completedLow.id}`)
      .send({ completed: true });

    const response = await request(app).get(
      '/api/tasks?completed=true&priority=high'
    );

    expect(response.status).toBe(200);
    expect(response.body.map((task: Task) => task.title)).toEqual([
      'Completed high priority',
    ]);
  });

  it('sorts by due date, priority, and title while leaving undated tasks visible', async () => {
    await createTask({
      title: 'Later',
      dueDate: '2027-01-10',
      priority: 'low',
    });
    await createTask({
      title: 'Soon',
      dueDate: '2027-01-02',
      priority: 'high',
    });
    await createTask({ title: 'No due date', priority: 'medium' });

    const dueDateResponse = await request(app).get(
      '/api/tasks?sort=dueDate'
    );
    expect(dueDateResponse.body.map((task: Task) => task.title)).toEqual([
      'Soon',
      'Later',
      'No due date',
    ]);

    const priorityResponse = await request(app).get(
      '/api/tasks?sort=priority'
    );
    expect(priorityResponse.body.map((task: Task) => task.title)).toEqual([
      'Soon',
      'No due date',
      'Later',
    ]);

    const titleResponse = await request(app).get('/api/tasks?sort=title');
    expect(titleResponse.body.map((task: Task) => task.title)).toEqual([
      'Later',
      'No due date',
      'Soon',
    ]);
  });

  it('rejects unsupported filters and sort options', async () => {
    expect((await request(app).get('/api/tasks?completed=yes')).status).toBe(400);
    expect((await request(app).get('/api/tasks?priority=urgent')).status).toBe(400);
    expect((await request(app).get('/api/tasks?sort=createdAt')).status).toBe(400);
  });

  it('deletes a task and returns not found for subsequent deletion', async () => {
    const task = await createTask({ title: 'Remove this task' });

    const response = await request(app).delete(`/api/tasks/${task.id}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: 'Task deleted successfully',
      id: task.id,
    });

    const repeatedResponse = await request(app).delete(
      `/api/tasks/${task.id}`
    );
    expect(repeatedResponse.status).toBe(404);
    expect(repeatedResponse.body).toEqual({ error: 'Task not found' });
  });

  it('rejects invalid IDs and reports missing tasks', async () => {
    expect((await request(app).patch('/api/tasks/abc').send({ title: 'x' })).status)
      .toBe(400);
    expect((await request(app).delete('/api/tasks/0')).status).toBe(400);
    expect((await request(app).patch('/api/tasks/999').send({ title: 'x' })).status)
      .toBe(404);
  });

  it('retains tasks when the database is reopened', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'todo-persistence-'));
    const filename = join(directory, 'tasks.sqlite');
    const firstDatabase = createDatabase(filename, false);

    try {
      const firstResponse = await request(createApp(firstDatabase))
        .post('/api/tasks')
        .send({ title: 'Survives restart', priority: 'high' });
      expect(firstResponse.status).toBe(201);
      firstDatabase.close();

      const reopenedDatabase = createDatabase(filename, false);
      try {
        const response = await request(createApp(reopenedDatabase)).get(
          '/api/tasks'
        );
        expect(response.body).toHaveLength(1);
        expect(response.body[0]).toMatchObject({
          title: 'Survives restart',
          priority: 'high',
        });
      } finally {
        reopenedDatabase.close();
      }
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('does not reseed deleted sample tasks after reopening the database', () => {
    const directory = mkdtempSync(join(tmpdir(), 'todo-seed-'));
    const filename = join(directory, 'tasks.sqlite');
    const firstDatabase = createDatabase(filename);

    try {
      firstDatabase.prepare('DELETE FROM tasks').run();
      firstDatabase.close();

      const reopenedDatabase = createDatabase(filename);
      try {
        const { count } = reopenedDatabase
          .prepare('SELECT COUNT(*) AS count FROM tasks')
          .get() as { count: number };
        expect(count).toBe(0);
      } finally {
        reopenedDatabase.close();
      }
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
