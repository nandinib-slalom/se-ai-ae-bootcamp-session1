import { expect, type Locator, type Page } from '@playwright/test';
import type {
  TaskPriority,
  TaskSort,
  TaskStatusFilter,
} from '../../../packages/frontend/src/types';

export class TodoPage {
  readonly taskList: Locator;
  private readonly addTaskForm: Locator;

  constructor(private readonly page: Page) {
    this.taskList = page.getByRole('list', { name: 'Task list' });
    this.addTaskForm = page.getByRole('form', { name: 'Add task' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
    await expect(
      this.page.getByRole('heading', { name: 'Your tasks' })
    ).toBeVisible();
  }

  async addTask(
    title: string,
    options: { dueDate?: string; priority?: TaskPriority } = {}
  ): Promise<void> {
    await this.addTaskForm.getByLabel('Task title').fill(title);
    if (options.dueDate) {
      await this.addTaskForm
        .getByLabel('Due date (optional)')
        .fill(options.dueDate);
    }
    if (options.priority) {
      await this.addTaskForm
        .getByLabel('Priority')
        .selectOption(options.priority);
    }
    await this.addTaskForm.getByRole('button', { name: 'Add task' }).click();
    await expect(this.page.getByRole('status')).toHaveText('Task added.');
  }

  taskRow(title: string): Locator {
    return this.taskList
      .getByRole('listitem')
      .filter({
        has: this.page.getByRole('heading', { name: title, exact: true }),
      });
  }

  async editTask(
    title: string,
    updates: {
      title: string;
      dueDate: string;
      priority: TaskPriority;
    }
  ): Promise<void> {
    const row = this.taskRow(title);
    await row.getByRole('button', { name: `Edit ${title}` }).click();
    const form = this.page.getByRole('form', { name: 'Edit task' });
    await form.getByLabel('Task title').fill(updates.title);
    await form.getByLabel('Due date (optional)').fill(updates.dueDate);
    await form.getByLabel('Priority').selectOption(updates.priority);
    await form.getByRole('button', { name: 'Save task' }).click();
    await expect(this.page.getByRole('status')).toHaveText('Task updated.');
  }

  async setCompleted(title: string, completed: boolean): Promise<void> {
    const row = this.taskRow(title);
    const action = completed ? 'Complete' : 'Reopen';
    const nextAction = completed ? 'Reopen' : 'Complete';
    await row.getByRole('button', { name: `${action} ${title}` }).click();
    await expect(
      row.getByRole('button', { name: `${nextAction} ${title}` })
    ).toBeVisible();
  }

  async deleteTask(title: string): Promise<void> {
    await this.taskRow(title)
      .getByRole('button', { name: `Delete ${title}` })
      .click();
    await expect(this.page.getByRole('status')).toHaveText('Task deleted.');
    await expect(this.taskRow(title)).toHaveCount(0);
  }

  async filterByStatus(status: TaskStatusFilter): Promise<void> {
    await this.page.getByLabel('Filter by status').selectOption(status);
  }

  async filterByPriority(priority: TaskPriority | 'all'): Promise<void> {
    await this.page.getByLabel('Filter by priority').selectOption(priority);
  }

  async sortBy(sort: TaskSort): Promise<void> {
    await this.page.getByLabel('Sort tasks by').selectOption(sort);
  }

  async taskTitles(): Promise<string[]> {
    return this.taskList.getByTestId('task-title').allTextContents();
  }
}
