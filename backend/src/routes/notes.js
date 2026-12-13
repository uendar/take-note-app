import { Router } from 'express';
import { query } from '../db.js';
import { forbidden, notFound } from '../errors.js';
import { parseId, parsePatchNote } from '../schemas.js';

export const notesRouter = Router();

const NOT_TRASHED = `NOT EXISTS (SELECT 1 FROM trash t WHERE t.note_id = n.id)`;
const SHARE_COUNT = `(SELECT count(*)::int FROM note_shares s WHERE s.note_id = n.id)`;

// Plain-text preview for the cards, so we never send the whole body in lists
function makeExcerpt(text) {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_`>|~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

function listItem({ preview, ...note }) {
  return { ...note, excerpt: makeExcerpt(preview) };
}

// A note the user can see: their own or shared with them, and not in the trash.
async function findVisibleNote(noteId, userId) {
  const { rows } = await query(
    `SELECT n.id, n.user_id, n.title, n.body, n.meeting_at, n.duration_sec,
            n.created_at, n.updated_at,
            u.name AS owner_name,
            n.user_id = $2 AS is_owner,
            ${SHARE_COUNT} AS shared_with_count
       FROM notes n
       JOIN users u ON u.id = n.user_id
      WHERE n.id = $1
        AND ${NOT_TRASHED}
        AND (n.user_id = $2
             OR EXISTS (SELECT 1 FROM note_shares s WHERE s.note_id = n.id AND s.user_id = $2))`,
    [noteId, userId]
  );
  if (!rows[0]) throw notFound('Shënimi nuk u gjet.');
  return rows[0];
}

// What the client gets for a single note
function noteResponse(note) {
  const { user_id, ...rest } = note;
  return rest;
}

notesRouter.get('/', async (req, res) => {
  const { rows } = await query(
    `SELECT n.id, n.title, n.meeting_at, n.duration_sec, n.updated_at,
            left(n.body, 600) AS preview,
            ${SHARE_COUNT} AS shared_with_count
       FROM notes n
      WHERE n.user_id = $1 AND ${NOT_TRASHED}
      ORDER BY n.meeting_at DESC, n.id DESC`,
    [req.user.id]
  );
  res.json({ success: true, notes: rows.map(listItem) });
});

// must stay above /:id, otherwise "shared" would be read as an id
notesRouter.get('/shared', async (req, res) => {
  const { rows } = await query(
    `SELECT n.id, n.title, n.meeting_at, n.duration_sec, n.updated_at,
            left(n.body, 600) AS preview,
            u.name AS owner_name, s.shared_at
       FROM note_shares s
       JOIN notes n ON n.id = s.note_id
       JOIN users u ON u.id = n.user_id
      WHERE s.user_id = $1 AND ${NOT_TRASHED}
      ORDER BY n.meeting_at DESC, n.id DESC`,
    [req.user.id]
  );
  res.json({ success: true, notes: rows.map(listItem) });
});

notesRouter.get('/:id', async (req, res) => {
  const note = await findVisibleNote(parseId(req.params.id), req.user.id);
  res.json({ success: true, note: noteResponse(note) });
});

notesRouter.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const changes = parsePatchNote(req.body);

  const note = await findVisibleNote(id, req.user.id);
  if (!note.is_owner) {
    throw forbidden('Ky shënim është ndarë me ju vetëm për lexim. Vetëm zotëruesi mund ta ndryshojë.');
  }

  await query(
    `UPDATE notes
        SET title = COALESCE($1, title),
            body = COALESCE($2, body),
            updated_at = now()
      WHERE id = $3`,
    [changes.title ?? null, changes.body ?? null, id]
  );

  const updated = await findVisibleNote(id, req.user.id);
  res.json({ success: true, note: noteResponse(updated) });
});

notesRouter.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id);

  const note = await findVisibleNote(id, req.user.id);
  if (!note.is_owner) {
    throw forbidden('Vetëm zotëruesi i shënimit mund ta hedhë në kosh.');
  }

  await query(
    'INSERT INTO trash (user_id, note_id) VALUES ($1, $2) ON CONFLICT (note_id) DO NOTHING',
    [req.user.id, id]
  );
  res.json({ success: true, message: 'Shënimi u hodh në kosh.' });
});
