import { test, after, mock } from 'node:test';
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

test('an unexpected error returns a general 500 and leaks nothing', async () => {
  // pretend the database blew up with a message that must never reach the client
  const secret = 'invalid input syntax for type integer: "abc" (password=hunter2)';
  const dbError = Object.assign(new Error(secret), { code: '22P02', stack: 'at secretFile.js:42' });
  mock.method(pool, 'query', async () => {
    throw dbError;
  });
  const logged = mock.method(console, 'error', () => {});

  try {
    const res = await call('/api/health');

    assertOurError(res, 500);
    assert.equal(res.body.code, 'SERVER_ERROR');

    const text = JSON.stringify(res.body);
    assert.doesNotMatch(text, /invalid input syntax|hunter2|22P02|secretFile|stack/);

    // the real error is logged on the server instead
    assert.equal(logged.mock.callCount(), 1);
    assert.equal(logged.mock.calls[0].arguments[0], dbError);
  } finally {
    mock.restoreAll();
  }

  // and the app works again afterwards
  assert.equal((await call('/api/health')).status, 200);
});
