# TODO App Implementation Plan

This plan expands the original app's list, add, and delete behavior and in-memory storage into persistent task management. It follows the [functional requirements](./functional-requirements.md) and the [coding](./coding-guidelines.md), [UI](./ui-guidelines.md), and [testing](./testing-guidelines.md) guidelines.

## 1. Define the Task Model and Persistence

- Replace `Item` with a typed `Task` containing a title, completion status, optional due date, and priority.
- Move from in-memory to file-backed SQLite, using a configurable database path and seeding sample data only when the database is empty.
- Isolate database setup so tests can use their own temporary database.

## 2. Implement the Task API

- Add create, list, edit, complete/reopen, and delete operations.
- Support filtering by completion and priority, and sorting by due date, priority, or title. Use an allowlist for sort options.
- Validate inputs and return consistent responses and status codes, including clear `400` and `404` errors.
- Since the frontend is the only current client, migrate it alongside the API to task-oriented routes; preserve old routes only if compatibility is needed.

## 3. Build the Task UI

- Use focused React components for the task form, list, task row, and filter/sort controls.
- Provide title, due-date, and priority inputs; show completion state and priority with clear text labels.
- Apply the blue-green palette, responsive layout, keyboard-accessible controls, and sufficient contrast.
- Show accessible success and error feedback after task operations.

## 4. Test and Verify

- Add isolated backend API tests and frontend component tests, all using the required TypeScript naming conventions.
- Add **5–8** independent Playwright journeys using the Page Object Model and one browser, covering task creation, editing, completion, filtering/sorting, deletion, and persistence after restart.
- Run the build and unit/integration suites; verify persistence against a restarted server and run E2E tests.

## Proposed Defaults

- Priorities are Low, Medium, and High.
- Higher priorities sort first.
- Tasks without due dates remain visible and sort last.
