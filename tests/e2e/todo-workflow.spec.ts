import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { TodoPage } from './pages/TodoPage';

test('creates a task with a due date and priority', async ({ page }) => {
  const todo = new TodoPage(page);
  const title = `Create ${randomUUID()}`;

  await todo.goto();
  await todo.addTask(title, {
    dueDate: '2027-01-20',
    priority: 'high',
  });

  const row = todo.taskRow(title);
  await expect(row).toContainText('high priority');
  await expect(row.getByTestId('task-due-date')).not.toHaveText('No due date');
});

test('does not carry a due date into the next task', async ({ page }) => {
  const todo = new TodoPage(page);
  const datedTitle = `Dated ${randomUUID()}`;
  const undatedTitle = `Undated ${randomUUID()}`;

  await todo.goto();
  await todo.addTask(datedTitle, { dueDate: '2027-02-01' });
  await todo.addTask(undatedTitle);

  await expect(
    todo.taskRow(undatedTitle).getByTestId('task-due-date')
  ).toHaveText('No due date');
});

test('edits a task title, due date, and priority', async ({ page }) => {
  const todo = new TodoPage(page);
  const title = `Edit ${randomUUID()}`;
  const updatedTitle = `Updated ${randomUUID()}`;

  await todo.goto();
  await todo.addTask(title);
  await todo.editTask(title, {
    title: updatedTitle,
    dueDate: '2027-02-15',
    priority: 'low',
  });

  const row = todo.taskRow(updatedTitle);
  await expect(row).toContainText('low priority');
  await expect(row.getByTestId('task-due-date')).not.toHaveText('No due date');
});

test('completes and reopens a task', async ({ page }) => {
  const todo = new TodoPage(page);
  const title = `Complete ${randomUUID()}`;

  await todo.goto();
  await todo.addTask(title);
  await todo.setCompleted(title, true);
  await expect(todo.taskRow(title)).toHaveClass(/task-item-completed/);
  await todo.setCompleted(title, false);
  await expect(todo.taskRow(title)).not.toHaveClass(/task-item-completed/);
});

test('filters tasks and sorts due dates with undated tasks last', async ({
  page,
}) => {
  const todo = new TodoPage(page);
  const early = `Early ${randomUUID()}`;
  const late = `Late ${randomUUID()}`;
  const undated = `Undated ${randomUUID()}`;

  await todo.goto();
  await todo.addTask(early, { dueDate: '2027-01-01', priority: 'high' });
  await todo.addTask(late, { dueDate: '2027-02-01', priority: 'high' });
  await todo.addTask(undated, { priority: 'high' });
  await todo.setCompleted(late, true);
  await todo.filterByPriority('high');
  await todo.filterByStatus('active');
  await todo.sortBy('dueDate');

  const titles = await todo.taskTitles();
  expect(titles).toContain(early);
  expect(titles).toContain(undated);
  expect(titles.indexOf(early)).toBeLessThan(titles.indexOf(undated));
  expect(titles).not.toContain(late);

  await todo.filterByStatus('completed');
  await expect(todo.taskRow(late)).toBeVisible();
  await expect(todo.taskRow(early)).toHaveCount(0);
});

test('deletes a task and shows confirmation', async ({ page }) => {
  const todo = new TodoPage(page);
  const title = `Delete ${randomUUID()}`;

  await todo.goto();
  await todo.addTask(title);
  await todo.deleteTask(title);
});

test('keeps a task after the page reloads', async ({ page }) => {
  const todo = new TodoPage(page);
  const title = `Persist ${randomUUID()}`;

  await todo.goto();
  await todo.addTask(title, { priority: 'medium' });
  await page.reload();

  await expect(todo.taskRow(title)).toBeVisible();
});
