import { mkdirSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import Database from 'better-sqlite3';
import type { TaskPriority } from './taskTypes';

const defaultDatabasePath = resolve(__dirname, '../data/todos.sqlite');
const initialTasks: Array<{ title: string; priority: TaskPriority }> = [
  { title: 'Plan the week', priority: 'medium' },
  { title: 'Review priorities', priority: 'high' },
  { title: 'Take a break', priority: 'low' },
];

export function createDatabase(
  filename = process.env.TODO_DB_PATH || defaultDatabasePath,
  seed = true
): InstanceType<typeof Database> {
  const databasePath =
    filename === ':memory:'
      ? filename
      : isAbsolute(filename)
        ? filename
        : resolve(filename);

  if (databasePath !== ':memory:') {
    mkdirSync(dirname(databasePath), { recursive: true });
  }

  const database = new Database(databasePath);
  database.exec(`
    CREATE TABLE IF NOT EXISTS app_metadata (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL CHECK (length(trim(title)) > 0),
      completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
      due_date TEXT,
      priority TEXT NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const { count } = database
    .prepare('SELECT COUNT(*) AS count FROM tasks')
    .get() as { count: number };
  const seedMarker = database
    .prepare("SELECT value FROM app_metadata WHERE key = 'initial_seeded'")
    .get() as { value: string } | undefined;

  if (seed && !seedMarker) {
    const insertTask = database.prepare(
      'INSERT INTO tasks (title, priority) VALUES (?, ?)'
    );
    const seedTasks = database.transaction(() => {
      if (count === 0) {
        initialTasks.forEach(({ title, priority }) => {
          insertTask.run(title, priority);
        });
      }
      database
        .prepare(
          "INSERT INTO app_metadata (key, value) VALUES ('initial_seeded', 'true')"
        )
        .run();
    });
    seedTasks();
  }

  return database;
}
