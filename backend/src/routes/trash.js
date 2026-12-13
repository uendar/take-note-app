import { Router } from 'express';
import { query } from '../db.js';
import { notFound } from '../errors.js';
import { parseId } from '../schemas.js';

export const trashRouter = Router();

// In these routes :id is the id of the note, not of the trash row.

trashRouter.get('/', async (req, res) => {
  const { rows } = await query(
    `SELECT n.id, n.title, n.meeting_at, n.duration_sec, t.created_at AS trashed_at
       FROM trash t
       JOIN notes n ON n.id = t.note_id
      WHERE n.user_id = $1
      ORDER BY t.created_at DESC, n.id DESC`,
    [req.user.id]
  );
  res.json({ success: true, notes: rows });
});

trashRouter.post('/:id/restore', async (req, res) => {
  const id = parseId(req.params.id);

  const { rowCount } = await query(
    `DELETE FROM trash t
      USING notes n
      WHERE t.note_id = n.id AND n.id = $1 AND n.user_id = $2`,
    [id, req.user.id]
  );
  if (rowCount === 0) throw notFound('Shënimi nuk u gjet në koshin tuaj.');

  res.json({ success: true, message: 'Shënimi u rikthye.' });
});

trashRouter.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id);

  // only notes that are already in the trash can be deleted for good,
  // the trash row and the shares go away with the note (ON DELETE CASCADE)
  const { rowCount } = await query(
    `DELETE FROM notes n
      WHERE n.id = $1 AND n.user_id = $2
        AND EXISTS (SELECT 1 FROM trash t WHERE t.note_id = n.id)`,
    [id, req.user.id]
  );
  if (rowCount === 0) throw notFound('Shënimi nuk u gjet në koshin tuaj.');

  res.json({ success: true, message: 'Shënimi u fshi përgjithmonë.' });
});
