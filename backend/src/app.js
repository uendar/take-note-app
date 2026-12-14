import express from 'express';
import cors from 'cors';
import { query } from './db.js';
import { loadUser, requireUser } from './middleware/auth.js';
import { notesRouter } from './routes/notes.js';
import { trashRouter } from './routes/trash.js';
import { countsRouter } from './routes/counts.js';
import { unknownRoute, errorHandler } from './middleware/errors.js';

export const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Fake auth: the frontend sends the "logged in" user's id in this header.
// Routes that need a user add requireUser.
app.use(loadUser);

app.get('/api/health', async (_req, res) => {
  const { rows } = await query('SELECT count(*)::int AS notes FROM notes');
  res.json({ success: true, ok: true, ...rows[0] });
});

// Unauthenticated helper so the frontend can render a user switcher.
app.get('/api/users', async (_req, res) => {
  const { rows } = await query('SELECT id, name, email FROM users ORDER BY id');
  res.json({ success: true, users: rows });
});

app.use('/api/notes', requireUser, notesRouter);
app.use('/api/trash', requireUser, trashRouter);
app.use('/api/counts', requireUser, countsRouter);

app.use(unknownRoute);
app.use(errorHandler);
