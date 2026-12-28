import express, { type Request, type Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import cors from 'cors';
import morgan from 'morgan';
import Database from 'better-sqlite3';

interface Item {
  id: number;
  name: string;
  created_at: string;
}

interface ApiError {
  error: string;
}

interface CreateItemBody {
  name?: unknown;
}

// Initialize express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Initialize in-memory SQLite database
const db = new Database(':memory:');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`);

// Insert some initial data
const initialItems = ['Item 1', 'Item 2', 'Item 3'];
const insertStmt = db.prepare('INSERT INTO items (name) VALUES (?)');

initialItems.forEach(item => {
  insertStmt.run(item);
});

console.log('In-memory database initialized with sample data');

// Health check endpoint
app.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Backend server is running' });
});

// API Routes
app.get('/api/items', (_req: Request, res: Response<Item[] | ApiError>) => {
  try {
    const items = db
      .prepare('SELECT * FROM items ORDER BY created_at DESC')
      .all() as Item[];
    res.json(items);
  } catch (error: unknown) {
    console.error('Error fetching items:', error);
    res.status(500).json({ error: 'Failed to fetch items' });
  }
});

app.post(
  '/api/items',
  (
    req: Request<ParamsDictionary, Item | ApiError, CreateItemBody>,
    res: Response<Item | ApiError>
  ) => {
    try {
      const { name } = req.body;

      if (!name || typeof name !== 'string' || name.trim() === '') {
        return res.status(400).json({ error: 'Item name is required' });
      }

      const result = insertStmt.run(name);
      const id = Number(result.lastInsertRowid);

      const newItem = db
        .prepare('SELECT * FROM items WHERE id = ?')
        .get(id) as Item | undefined;
      if (!newItem) {
        throw new Error('Created item could not be retrieved');
      }
      res.status(201).json(newItem);
    } catch (error: unknown) {
      console.error('Error creating item:', error);
      res.status(500).json({ error: 'Failed to create item' });
    }
  }
);

interface DeleteSuccess {
  message: string;
  id: number;
}

app.delete(
  '/api/items/:id',
  (
    req: Request<{ id: string }, DeleteSuccess | ApiError>,
    res: Response<DeleteSuccess | ApiError>
  ) => {
    try {
      const { id } = req.params;

      if (!id || isNaN(parseInt(id))) {
        return res.status(400).json({ error: 'Valid item ID is required' });
      }

      const existingItem = db
        .prepare('SELECT * FROM items WHERE id = ?')
        .get(id) as Item | undefined;
      if (!existingItem) {
        return res.status(404).json({ error: 'Item not found' });
      }

      const deleteStmt = db.prepare('DELETE FROM items WHERE id = ?');
      const itemId = Number.parseInt(id, 10);
      const result = deleteStmt.run(itemId);

      if (result.changes > 0) {
        res.json({ message: 'Item deleted successfully', id: itemId });
      } else {
        res.status(404).json({ error: 'Item not found' });
      }
    } catch (error: unknown) {
      console.error('Error deleting item:', error);
      res.status(500).json({ error: 'Failed to delete item' });
    }
  }
);

export { app, db, insertStmt };