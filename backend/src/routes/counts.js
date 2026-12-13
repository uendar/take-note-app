import { Router } from 'express';
import { query } from '../db.js';

export const countsRouter = Router();

// numbers for the sidebar
countsRouter.get('/', async (req, res) => {
  const { rows } = await query(
    `SELECT
       (SELECT count(*)::int FROM notes n
         WHERE n.user_id = $1
           AND NOT EXISTS (SELECT 1 FROM trash t WHERE t.note_id = n.id)) AS own,
       (SELECT count(*)::int FROM note_shares s
          JOIN notes n ON n.id = s.note_id
         WHERE s.user_id = $1
           AND NOT EXISTS (SELECT 1 FROM trash t WHERE t.note_id = n.id)) AS shared,
       (SELECT count(*)::int FROM trash t
          JOIN notes n ON n.id = t.note_id
         WHERE n.user_id = $1) AS trash`,
    [req.user.id]
  );
  res.json({ success: true, counts: rows[0] });
});
