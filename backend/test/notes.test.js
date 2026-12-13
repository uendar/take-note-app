import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { call, stop } from '../test-utils/api.js';
import { pool } from '../src/db.js';

after(() => {
  stop();
  pool.end();
});

// Seed: note 3 belongs to Arta (1) and is shared with Drita (3).
// Note 1 belongs to Arta and is not shared. Note 9 belongs to Erion (4),
// is shared with Drita (3) and is already in the trash.

const sharedIds = async (user) => {
  const { body } = await call('/api/notes/shared', { user });
  return body.notes.map((n) => n.id);
};

test('editing a note that is shared with you returns 403', async () => {
  const res = await call('/api/notes/3', { user: 3, method: 'PATCH', body: { title: 'Ndryshim' } });

  assert.equal(res.status, 403);
  assert.equal(res.body.success, false);
  assert.ok(res.body.message);
});

test('trashing a note that is shared with you returns 403', async () => {
  const res = await call('/api/notes/3', { user: 3, method: 'DELETE' });
  assert.equal(res.status, 403);
});

test('reading someone else\'s note that is not shared with you returns 404', async () => {
  const res = await call('/api/notes/1', { user: 4 });

  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
});

test('a shared note is readable and marked as not owned', async () => {
  const res = await call('/api/notes/3', { user: 3 });

  assert.equal(res.status, 200);
  assert.equal(res.body.note.is_owner, false);
  assert.equal(res.body.note.owner_name, 'Arta Krasniqi');
});

test('the owner sees is_owner and the share count', async () => {
  const res = await call('/api/notes/3', { user: 1 });

  assert.equal(res.body.note.is_owner, true);
  assert.equal(res.body.note.shared_with_count, 1);
});

test('a note in its owner\'s trash is hidden from the person it was shared with', async () => {
  assert.equal((await call('/api/notes/9', { user: 3 })).status, 404);
  assert.ok(!(await sharedIds(3)).includes(9));
});

test('a trashed note leaves the shared list and comes back after restore', async () => {
  assert.ok((await sharedIds(3)).includes(3));

  try {
    const trashed = await call('/api/notes/3', { user: 1, method: 'DELETE' });
    assert.equal(trashed.status, 200);

    assert.ok(!(await sharedIds(3)).includes(3));
    assert.equal((await call('/api/notes/3', { user: 3 })).status, 404);
    assert.equal((await call('/api/notes/3', { user: 1 })).status, 404);

    const inTrash = await call('/api/trash', { user: 1 });
    assert.ok(inTrash.body.notes.some((n) => n.id === 3));
  } finally {
    // leave the seed data the way we found it
    await call('/api/trash/3/restore', { user: 1, method: 'POST' });
  }

  assert.ok((await sharedIds(3)).includes(3));
});

test('restoring or deleting a note that is not in the trash returns 404', async () => {
  const restore = await call('/api/trash/1/restore', { user: 1, method: 'POST' });
  const remove = await call('/api/trash/1', { user: 1, method: 'DELETE' });

  assert.equal(restore.status, 404);
  assert.equal(remove.status, 404);

  // and the note is still there
  assert.equal((await call('/api/notes/1', { user: 1 })).status, 200);
});

test('nobody can restore or delete a note from someone else\'s trash', async () => {
  // note 9 is in Erion's trash
  const restore = await call('/api/trash/9/restore', { user: 3, method: 'POST' });
  const remove = await call('/api/trash/9', { user: 3, method: 'DELETE' });

  assert.equal(restore.status, 404);
  assert.equal(remove.status, 404);
});

test('the owner can edit title and body and updated_at changes', async () => {
  const before = (await call('/api/notes/1', { user: 1 })).body.note;

  try {
    const res = await call('/api/notes/1', {
      user: 1,
      method: 'PATCH',
      body: { title: '  Titull i ri  ' },
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.note.title, 'Titull i ri');
    assert.equal(res.body.note.body, before.body);
    assert.notEqual(res.body.note.updated_at, before.updated_at);
  } finally {
    await pool.query('UPDATE notes SET title = $1, updated_at = $2 WHERE id = 1', [
      before.title,
      before.updated_at,
    ]);
  }
});

test('lists do not include the full body', async () => {
  const { body } = await call('/api/notes', { user: 1 });

  assert.ok(body.notes.length > 0);
  for (const note of body.notes) {
    assert.equal('body' in note, false);
    assert.equal(typeof note.excerpt, 'string');
  }
});

test('the counts match the lists', async () => {
  const counts = (await call('/api/counts', { user: 1 })).body.counts;
  const own = (await call('/api/notes', { user: 1 })).body.notes;
  const shared = (await call('/api/notes/shared', { user: 1 })).body.notes;
  const trash = (await call('/api/trash', { user: 1 })).body.notes;

  assert.deepEqual(counts, { own: own.length, shared: shared.length, trash: trash.length });
});
