import express from 'express';
import cors from 'cors';
import { query } from './db.js';
import { loadUser } from './middleware/auth.js';
import { unknownRoute, errorHandler } from './middleware/errors.js';

export const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Fake auth: the frontend sends the "logged in" user's id in this header.
// Routes that need a user add requireUser.
app.use(loadUser);

app.get('/api/health', async (_req, res) => {
  const { rows } = await query('SELECT count(*)::int AS notes FROM notes');
  res.json({ ok: true, ...rows[0] });
});

// Unauthenticated helper so the frontend can render a user switcher.
app.get('/api/users', async (_req, res) => {
  const { rows } = await query('SELECT id, name, email FROM users ORDER BY id');
  res.json(rows);
});

// TODO: notes and trash routes go here.

app.use(unknownRoute);
app.use(errorHandler);
