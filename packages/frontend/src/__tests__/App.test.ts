import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';
import type { Task, TaskInput, TaskPriority } from '../types';

const initialTasks: Task[] = [
  {
    id: 1,
    title: 'Review roadmap',
    completed: false,
    dueDate: '2027-01-10',
    priority: 'high',
    createdAt: '2026-12-28T00:00:00.000Z',
  },
  {
    id: 2,
    title: 'Archived task',
    completed: true,
    dueDate: null,
    priority: 'low',
    createdAt: '2026-12-27T00:00:00.000Z',
  },
];

let tasks: Task[] = [];

const server = setupServer(
  rest.get('/api/tasks', (request, response, context) => {
    let result = [...tasks];
    const completed = request.url.searchParams.get('completed');
    const priority = request.url.searchParams.get('priority') as
      | TaskPriority
      | null;
    const sort = request.url.searchParams.get('sort');

    if (completed !== null) {
      result = result.filter(
        (task) => task.completed === (completed === 'true')
      );
    }
    if (priority !== null) {
      result = result.filter((task) => task.priority === priority);
    }
    if (sort === 'title') {
      result.sort((left, right) => left.title.localeCompare(right.title));
    } else if (sort === 'priority') {
      const priorityOrder: Record<TaskPriority, number> = {
        high: 0,
        medium: 1,
        low: 2,
      };
      result.sort(
        (left, right) =>
          priorityOrder[left.priority] - priorityOrder[right.priority]
      );
    } else {
      result.sort((left, right) => {
        if (!left.dueDate) return 1;
        if (!right.dueDate) return -1;
        return left.dueDate.localeCompare(right.dueDate);
      });
    }

    return response(context.json(result));
  }),
  rest.post('/api/tasks', (request, response, context) => {
    const input = request.body as TaskInput;
    const task: Task = {
      id: Math.max(0, ...tasks.map((item) => item.id)) + 1,
      ...input,
      completed: false,
      createdAt: '2026-12-28T00:00:00.000Z',
    };
    tasks.push(task);
    return response(context.status(201), context.json(task));
  }),
  rest.patch('/api/tasks/:id', (request, response, context) => {
    const taskId = Number(request.params.id);
    const updates = request.body as Partial<Task>;
    const task = tasks.find((item) => item.id === taskId);
    if (!task) {
      return response(
        context.status(404),
        context.json({ error: 'Task not found' })
      );
    }
    Object.assign(task, updates);
    return response(context.json(task));
  }),
  rest.delete('/api/tasks/:id', (request, response, context) => {
    const taskId = Number(request.params.id);
    tasks = tasks.filter((task) => task.id !== taskId);
    return response(
      context.status(200),
      context.json({ message: 'Task deleted successfully', id: taskId })
    );
  })
);

beforeAll(() => server.listen());
beforeEach(() => {
  tasks = initialTasks.map((task) => ({ ...task }));
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderApp() {
  return render(React.createElement(App));
}

describe('TODO app', () => {
  it('shows an accessible form and task details', async () => {
    renderApp();

    expect(
      screen.getByRole('heading', { name: 'To Do App' })
    ).toBeInTheDocument();
    expect(await screen.findByText('Review roadmap')).toBeInTheDocument();
    expect(screen.getByText('high priority')).toBeInTheDocument();
    expect(screen.getByText('Complete', { exact: true })).toBeVisible();
    expect(screen.getByText('Reopen', { exact: true })).toBeVisible();
    expect(screen.getByLabelText('Task title')).toBeInTheDocument();
    expect(screen.getByLabelText('Due date (optional)')).toBeInTheDocument();
  });

  it('creates a task with a due date and priority', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.type(screen.getByLabelText('Task title'), 'Prepare demo');
    await user.type(
      screen.getByLabelText('Due date (optional)'),
      '2027-02-20'
    );
    await user.selectOptions(screen.getByLabelText('Priority'), 'medium');
    await user.click(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByText('Prepare demo')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Task added.');
  });

  it('edits a task title, due date, and priority', async () => {
    const user = userEvent.setup();
    renderApp();

    const taskItem = (await screen.findByText('Review roadmap')).closest('li');
    expect(taskItem).not.toBeNull();
    const task = within(taskItem as HTMLElement);
    await user.click(task.getByRole('button', { name: 'Edit Review roadmap' }));
    const editForm = screen.getByRole('form', { name: 'Edit task' });
    const titleInput = within(editForm).getByLabelText('Task title');
    await user.clear(titleInput);
    await user.type(titleInput, 'Review launch plan');
    await user.clear(within(editForm).getByLabelText('Due date (optional)'));
    await user.type(
      within(editForm).getByLabelText('Due date (optional)'),
      '2027-02-01'
    );
    await user.selectOptions(within(editForm).getByLabelText('Priority'), 'low');
    await user.click(within(editForm).getByRole('button', { name: 'Save task' }));

    const updatedTask = (await screen.findByText('Review launch plan')).closest(
      'li'
    );
    expect(updatedTask).not.toBeNull();
    expect(within(updatedTask as HTMLElement).getByTestId('task-priority'))
      .toHaveTextContent('low priority');
    expect(screen.getByRole('status')).toHaveTextContent('Task updated.');
  });

  it('completes and reopens a task', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByText('Review roadmap');

    await user.click(
      screen.getByRole('button', { name: 'Complete Review roadmap' })
    );
    expect(
      await screen.findByRole('button', { name: 'Reopen Review roadmap' })
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Reopen Review roadmap' })
    );
    expect(
      await screen.findByRole('button', { name: 'Complete Review roadmap' })
    ).toBeInTheDocument();
  });

  it('filters tasks by completion status', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByText('Review roadmap');

    await user.selectOptions(
      screen.getByLabelText('Filter by status'),
      'completed'
    );
    expect(await screen.findByText('Archived task')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('Review roadmap')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Archived task')).toBeInTheDocument();
  });

  it('deletes a task and confirms the action', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByText('Review roadmap');

    await user.click(
      screen.getByRole('button', { name: 'Delete Review roadmap' })
    );
    expect(await screen.findByRole('status')).toHaveTextContent('Task deleted.');
    await waitFor(() => {
      expect(screen.queryByText('Review roadmap')).not.toBeInTheDocument();
    });
  });

  it('shows a useful message when loading tasks fails', async () => {
    server.use(
      rest.get('/api/tasks', (_request, response, context) =>
        response(
          context.status(500),
          context.json({ error: 'Service unavailable' })
        )
      )
    );
    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Failed to load tasks: Service unavailable'
    );
  });
});
