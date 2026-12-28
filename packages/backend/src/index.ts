import { createApp } from './app';
import { createDatabase } from './database';

const PORT = process.env.PORT || 3030;
const database = createDatabase();
const app = createApp(database);

// Start server
const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api/tasks`);
});

const shutdown = (): void => {
  server.close(() => database.close());
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);