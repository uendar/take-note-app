import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { call, stop } from '../test-utils/api.js';
import { pool } from '../src/db.js';

after(() => {
  stop();
  pool.end();
});

// every error must be our JSON shape with a message
function assertOurError(res, status) {
  assert.equal(res.status, status);
  assert.equal(res.body.success, false);
  assert.equal(typeof res.body.message, 'string');
  assert.ok(res.body.message.length > 0);
}

test('invalid JSON returns our own 400', async () => {
  const res = await call('/api/notes/1', { user: 1, method: 'PATCH', raw: '{"title": ' });

  assertOurError(res, 400);
  assert.doesNotMatch(res.body.message, /JSON at position|Unexpected token/);
});

test('an invalid id returns our own 400', async () => {
  for (const id of ['abc', '0', '-1', '1.5', '99999999999999']) {
    const res = await call(`/api/notes/${id}`, { user: 1 });
    assertOurError(res, 400);
  }
  assertOurError(await call('/api/trash/abc/restore', { user: 1, method: 'POST' }), 400);
  assertOurError(await call('/api/trash/0', { user: 1, method: 'DELETE' }), 400);
});

test('an invalid body returns 400 with the field that is wrong', async () => {
  const bad = [
    {},
    { title: '   ' },
    { title: 'a'.repeat(201) },
    { body: 'a'.repeat(50001) },
    { title: 'ok', extra: true },
    { title: 123 },
    { body: 'a\u0000b' },
  ];
  for (const body of bad) {
    const res = await call('/api/notes/1', { user: 1, method: 'PATCH', body });
    assertOurError(res, 400);
  }

  const blank = await call('/api/notes/1', { user: 1, method: 'PATCH', body: { title: ' ' } });
  assert.ok(blank.body.errors.title);
});

test('PATCH without any body returns 400', async () => {
  const res = await call('/api/notes/1', { user: 1, method: 'PATCH' });
  assertOurError(res, 400);
});

test('a missing X-User-Id returns 401', async () => {
  assertOurError(await call('/api/notes'), 401);
  assertOurError(await call('/api/notes/shared'), 401);
  assertOurError(await call('/api/trash'), 401);
});

test('an unknown or badly formed user returns 401', async () => {
  assertOurError(await call('/api/notes', { user: 999 }), 401);
  assertOurError(await call('/api/notes', { user: 'abc' }), 401);
  assertOurError(await call('/api/notes', { user: '1e0' }), 401);
  assertOurError(await call('/api/notes', { user: 99999999999 }), 401);
});

test('an unknown route returns our own 404', async () => {
  assertOurError(await call('/api/nothing-here', { user: 1 }), 404);
  assertOurError(await call('/api/notes/1/extra', { user: 1 }), 404);
  assertOurError(await call('/api/nothing-here'), 404);
});

test('a note that does not exist returns 404', async () => {
  assertOurError(await call('/api/notes/999999', { user: 1 }), 404);
  assertOurError(await call('/api/notes/999999', { user: 1, method: 'PATCH', body: { title: 'x' } }), 404);
});
