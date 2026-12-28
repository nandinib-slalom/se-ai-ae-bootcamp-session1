import {
  isRecord,
  isTaskPriority,
  isTaskSort,
  isValidDate,
  parseTaskId,
  toTask,
} from '../src/taskUtils';
import type { TaskRow } from '../src/taskTypes';

describe('task utility functions', () => {
  describe('isRecord', () => {
    it('accepts objects and rejects null, arrays, and primitives', () => {
      expect(isRecord({ title: 'Task' })).toBe(true);
      expect(isRecord(null)).toBe(false);
      expect(isRecord([])).toBe(false);
      expect(isRecord('task')).toBe(false);
      expect(isRecord(1)).toBe(false);
    });
  });

  describe('isTaskPriority', () => {
    it.each(['low', 'medium', 'high'])('accepts %s', (priority) => {
      expect(isTaskPriority(priority)).toBe(true);
    });

    it.each(['urgent', '', null, 1])('rejects %s', (priority) => {
      expect(isTaskPriority(priority)).toBe(false);
    });
  });

  describe('isValidDate', () => {
    it.each(['2024-02-29', '2026-12-28'])('accepts valid date %s', (date) => {
      expect(isValidDate(date)).toBe(true);
    });

    it.each([
      '2025-02-29',
      '2026-13-01',
      '2026-04-31',
      '2026-01-01T00:00:00Z',
      20261228,
      null,
    ])('rejects invalid date %s', (date) => {
      expect(isValidDate(date)).toBe(false);
    });
  });

  describe('toTask', () => {
    const row: TaskRow = {
      id: 12,
      title: 'Review requirements',
      completed: 1,
      due_date: '2027-01-10',
      priority: 'high',
      created_at: '2026-12-28 04:57:02',
    };

    it('maps a completed database row to the API task shape', () => {
      expect(toTask(row)).toEqual({
        id: 12,
        title: 'Review requirements',
        completed: true,
        dueDate: '2027-01-10',
        priority: 'high',
        createdAt: '2026-12-28 04:57:02',
      });
    });

    it('maps an incomplete row and preserves a null due date', () => {
      expect(toTask({ ...row, completed: 0, due_date: null })).toMatchObject({
        completed: false,
        dueDate: null,
      });
    });
  });

  describe('parseTaskId', () => {
    it('parses positive safe integer IDs', () => {
      expect(parseTaskId('1')).toBe(1);
      expect(parseTaskId('42')).toBe(42);
    });

    it.each(['0', '-1', '1.5', '01', 'abc', '9007199254740992'])(
      'rejects invalid ID %s',
      (value) => {
        expect(parseTaskId(value)).toBeUndefined();
      }
    );
  });

  describe('isTaskSort', () => {
    it.each(['dueDate', 'priority', 'title'])(
      'accepts %s as a sort option',
      (sort) => {
        expect(isTaskSort(sort)).toBe(true);
      }
    );

    it.each(['createdAt', '', 'priority DESC'])(
      'rejects unsupported sort option %s',
      (sort) => {
        expect(isTaskSort(sort)).toBe(false);
      }
    );
  });
});
